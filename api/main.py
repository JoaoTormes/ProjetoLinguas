"""API do LINGUAS.

Com Docker (recomendado), na pasta ProjetoLinguas:
    docker compose up --build
Sem Docker para a API (só o banco no Docker):
    docker compose up -d db
    python -m uvicorn api.main:app --reload
Depois abrir http://localhost:8000 (site) ou http://localhost:8000/docs (documentação da API).
"""

import os
import re
from contextlib import asynccontextmanager
from datetime import date, timedelta
from pathlib import Path

import psycopg
from fastapi import APIRouter, Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi import Path as FastApiPath  # "Path" já é o caminho de arquivo (pathlib)
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field
from starlette.exceptions import HTTPException as StarletteHTTPException

from api import curso, frances, hanzi, hsk, professor, revisao, russo
from api.cedict import pinyin_de_busca
from api.openrussian import de_busca as busca_russo
from api.db import conectar, criar_tabelas
from api.metas import progresso, semana_de
from api.streak import calcular_streak

RAIZ = Path(__file__).resolve().parent.parent
# Endereço do banco. No Docker vem da variável DATABASE_URL (definida no docker-compose.yml);
# rodando a API fora do Docker, usa o Postgres do compose exposto na porta 5433 do seu PC.
URL_PADRAO = "postgresql://linguas:linguas@127.0.0.1:5433/linguas"
COR = r"^#[0-9a-fA-F]{6}$"


# ---------- Formatos de entrada (o FastAPI valida e responde 422 se vier errado) ----------

class Entrada(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)  # tira espaços das pontas dos textos


class IdiomaNovo(Entrada):
    nome: str = Field(min_length=1, max_length=30)
    cor: str = Field("#263B5B", pattern=COR)
    simbolo: str = Field("", max_length=3)  # vazio = iniciais do nome no carimbo


class IdiomaAlteracao(Entrada):
    nome: str | None = Field(None, min_length=1, max_length=30)
    cor: str | None = Field(None, pattern=COR)
    ativo: bool | None = None
    meta_semanal: int | None = Field(None, ge=0, le=500)
    simbolo: str | None = Field(None, max_length=3)  # "" apaga o símbolo


class PalavraNova(Entrada):
    idioma_id: int
    termo: str = Field(min_length=1, max_length=80)
    traducao: str = Field("", max_length=200)
    nota: str = Field("", max_length=500)
    exemplo: str = Field("", max_length=300)  # a frase onde a palavra apareceu (Leitura)
    criada_em: date | None = None  # vazio = hoje


class PalavraAlteracao(Entrada):
    termo: str | None = Field(None, min_length=1, max_length=80)
    traducao: str | None = Field(None, max_length=200)
    nota: str | None = Field(None, max_length=500)
    exemplo: str | None = Field(None, max_length=300)


class RegistroNovo(Entrada):
    data: date
    idioma_id: int
    atividade_id: int
    minutos: int | None = Field(None, ge=0, le=600)


class RegistroAlteracao(Entrada):
    minutos: int | None = Field(None, ge=0, le=600)


# Backup: aceita o JSON do site da fase 1 (ids em texto) e o exportado pela API (ids numéricos).
class IdiomaBackup(Entrada):
    id: str | int
    nome: str = Field(min_length=1, max_length=30)
    cor: str = Field("#263B5B", pattern=COR)
    ativo: bool = True
    meta_semanal: int = Field(0, ge=0, le=500)  # backups antigos não têm: vale 0
    simbolo: str = Field("", max_length=3)  # backups antes da fase 7 não têm: vale ""


class AtividadeBackup(Entrada):
    id: str | int
    nome: str = Field(min_length=1)
    ordem: int


class RegistroBackup(Entrada):
    data: date
    idioma_id: str | int
    atividade_id: str | int
    minutos: int | None = Field(None, ge=0, le=600)
    nota: str = ""


class PalavraBackup(Entrada):
    id: str | int | None = None  # para ligar o histórico de revisões à palavra (backups antigos não têm)
    idioma_id: str | int
    termo: str = Field(min_length=1, max_length=80)
    traducao: str = Field("", max_length=200)
    nota: str = ""
    exemplo: str = Field("", max_length=300)  # backups antigos não têm
    criada_em: date
    # Estado da revisão espaçada; backups antigos não têm: a palavra volta como "nova".
    repeticoes: int = Field(0, ge=0)
    intervalo: int = Field(0, ge=0)
    facilidade: float = Field(revisao.FACILIDADE_INICIAL, ge=revisao.FACILIDADE_MINIMA)
    proxima_revisao: date | None = None


class RevisaoBackup(Entrada):
    palavra_id: str | int
    feita_em: date
    nota: int = Field(ge=0, le=3)
    modo: str = Field(pattern="^(cartao|escolha|digitar|ouvir)$")


class RespostaRevisao(Entrada):
    nota: int = Field(ge=0, le=3)  # 0 errei, 1 difícil, 2 bom, 3 fácil
    modo: str = Field("cartao", pattern="^(cartao|escolha|digitar|ouvir)$")


# Qual atividade do checklist cada modo de treino marca. Os de palavras contam como "Vocabulário".
ATIVIDADE_DO_TREINO = {
    "cartao": "Vocabulário", "escolha": "Vocabulário", "digitar": "Vocabulário", "ouvir": "Vocabulário",
    "falar": "Falar em voz alta", "ditado": "Escrever frases",
    "genero": "Vocabulário", "verbos": "Escrever frases", "leitura": "Ler um texto curto",
    "escuta": "Ouvir áudio ou podcast", "casos": "Escrever frases",
}


class TreinoConcluido(Entrada):
    idioma_id: int
    modo: str = Field(pattern="^(" + "|".join(ATIVIDADE_DO_TREINO) + ")$")


class CursoDiaBackup(Entrada):
    idioma_id: str | int
    dia: int = Field(ge=1, le=28)
    concluido_em: date


class QuestaoBackup(Entrada):
    idioma_id: str | int
    dia: int = Field(ge=1, le=28)
    numero: int = Field(ge=1, le=30)
    certa: bool
    respondida_em: date


class RespostaQuestao(Entrada):
    certa: bool  # o que você marcou: Acertei (true) ou Errei (false)


class PedidoCorrecao(Entrada):
    idioma_id: int
    frase: str = Field(min_length=1, max_length=300)


class Backup(Entrada):
    idiomas: list[IdiomaBackup]
    atividades: list[AtividadeBackup] = Field(min_length=1)
    registros: list[RegistroBackup]
    palavras: list[PalavraBackup] = []  # backups das fases 1 a 3 não têm palavras
    curso: list[CursoDiaBackup] = []  # backups antes do Curso A1 não têm
    revisoes: list[RevisaoBackup] = []  # backups antes da revisão espaçada não têm
    questoes: list[QuestaoBackup] = []  # backups antes do caderno de erros não têm


# ---------- Ajudantes ----------

def obter_db(request: Request):
    """Abre uma conexão por requisição e fecha no fim (dependência do FastAPI)."""
    conn = conectar(request.app.state.url_db)
    try:
        yield conn
    finally:
        conn.close()


def buscar_idioma(db: psycopg.Connection, idioma_id: int) -> dict:
    linha = db.execute("SELECT * FROM idioma WHERE id = %s", (idioma_id,)).fetchone()
    if linha is None:
        raise HTTPException(404, "Idioma não encontrado.")
    return linha


def buscar_registro(db: psycopg.Connection, registro_id: int) -> dict:
    linha = db.execute("SELECT * FROM registro WHERE id = %s", (registro_id,)).fetchone()
    if linha is None:
        raise HTTPException(404, "Registro não encontrado.")
    return linha


def buscar_palavra(db: psycopg.Connection, palavra_id: int) -> dict:
    linha = db.execute("SELECT * FROM palavra WHERE id = %s", (palavra_id,)).fetchone()
    if linha is None:
        raise HTTPException(404, "Palavra não encontrada.")
    return linha


# ---------- Rotas ----------

rotas = APIRouter(prefix="/api")


@rotas.get("/idiomas")
def listar_idiomas(db: psycopg.Connection = Depends(obter_db)):
    return db.execute("SELECT * FROM idioma ORDER BY id").fetchall()


@rotas.post("/idiomas", status_code=201)
def criar_idioma(novo: IdiomaNovo, db: psycopg.Connection = Depends(obter_db)):
    try:
        # RETURNING devolve a linha criada, já com o id gerado pelo banco.
        return db.execute(
            "INSERT INTO idioma (nome, cor, simbolo) VALUES (%s, %s, %s) RETURNING *",
            (novo.nome, novo.cor, novo.simbolo),
        ).fetchone()
    except psycopg.errors.UniqueViolation:
        raise HTTPException(409, "Esse idioma já existe.")


@rotas.patch("/idiomas/{idioma_id}")
def alterar_idioma(idioma_id: int, alteracao: IdiomaAlteracao, db: psycopg.Connection = Depends(obter_db)):
    buscar_idioma(db, idioma_id)  # 404 se não existir
    campos = {k: v for k, v in alteracao.model_dump(exclude_unset=True).items() if v is not None}
    if campos:
        # Os nomes das colunas vêm do modelo (nome, cor, ativo), nunca do usuário; os valores vão como %s.
        trechos = ", ".join(f"{coluna} = %s" for coluna in campos)
        try:
            db.execute(f"UPDATE idioma SET {trechos} WHERE id = %s", (*campos.values(), idioma_id))
        except psycopg.errors.UniqueViolation:
            raise HTTPException(409, "Esse idioma já existe.")
    return buscar_idioma(db, idioma_id)


@rotas.get("/atividades")
def listar_atividades(db: psycopg.Connection = Depends(obter_db)):
    return db.execute("SELECT * FROM atividade ORDER BY ordem").fetchall()


@rotas.get("/registros")
def listar_registros(inicio: date | None = None, fim: date | None = None,
                     db: psycopg.Connection = Depends(obter_db)):
    sql = "SELECT * FROM registro WHERE TRUE"
    parametros = []
    if inicio:
        sql += " AND data >= %s"
        parametros.append(inicio)
    if fim:
        sql += " AND data <= %s"
        parametros.append(fim)
    return db.execute(sql + " ORDER BY data, id", parametros).fetchall()


@rotas.post("/registros", status_code=201)
def criar_registro(novo: RegistroNovo, db: psycopg.Connection = Depends(obter_db)):
    if novo.data > date.today():
        raise HTTPException(400, "Não dá para marcar um dia futuro.")
    try:
        return db.execute(
            "INSERT INTO registro (data, idioma_id, atividade_id, minutos) VALUES (%s, %s, %s, %s) RETURNING *",
            (novo.data, novo.idioma_id, novo.atividade_id, novo.minutos),
        ).fetchone()
    except psycopg.errors.UniqueViolation:
        raise HTTPException(409, "Essa atividade já está marcada nesse dia.")
    except psycopg.errors.ForeignKeyViolation:
        raise HTTPException(400, "Idioma ou atividade não existe.")


@rotas.patch("/registros/{registro_id}")
def alterar_registro(registro_id: int, alteracao: RegistroAlteracao, db: psycopg.Connection = Depends(obter_db)):
    buscar_registro(db, registro_id)
    return db.execute(
        "UPDATE registro SET minutos = %s WHERE id = %s RETURNING *", (alteracao.minutos, registro_id)
    ).fetchone()


@rotas.delete("/registros/{registro_id}", status_code=204)
def apagar_registro(registro_id: int, db: psycopg.Connection = Depends(obter_db)):
    buscar_registro(db, registro_id)
    db.execute("DELETE FROM registro WHERE id = %s", (registro_id,))
    return Response(status_code=204)


@rotas.get("/streak")
def ver_streak(db: psycopg.Connection = Depends(obter_db)):
    dias = {l["data"] for l in db.execute("SELECT DISTINCT data FROM registro")}  # já vêm como date
    hoje = date.today()
    resultado = calcular_streak(dias, hoje)
    resultado["hoje"] = hoje.isoformat()
    resultado["estudou_hoje"] = hoje in dias
    return resultado


@rotas.get("/hsk")
def listar_hsk(nivel: int = Query(1, ge=1, le=6), db: psycopg.Connection = Depends(obter_db)):
    """Catálogo do HSK (dado de referência). Não conta para a meta: isso é só a tabela palavra."""
    return db.execute(
        "SELECT hanzi, pinyin, traducao, nivel FROM hsk WHERE nivel = %s ORDER BY pinyin, hanzi", [nivel]
    ).fetchall()


@rotas.get("/frances")
def listar_frances(nivel: str = Query("A1", pattern="^(A1|A2|B1|B2|C1|C2)$"),
                   db: psycopg.Connection = Depends(obter_db)):
    """Lista de francês do nível pedido (referência; não conta para a meta)."""
    return db.execute(
        "SELECT termo, traducao, tema, nivel FROM lista_frances WHERE nivel = %s ORDER BY id", [nivel]
    ).fetchall()


HANZI = re.compile(r"[\u3400-\u9fff]")  # faixa Unicode dos caracteres chineses
CIRILICO = re.compile(r"[\u0400-\u04ff]")  # faixa Unicode do alfabeto cirílico


def escapar_like(texto: str) -> str:
    """No LIKE, % e _ são curingas e a barra invertida é o escape: com uma barra na frente, viram texto comum."""
    return re.sub(r"([\\%_])", r"\\\1", texto)


@rotas.get("/dicionario")
def buscar_dicionario(q: str = Query(min_length=1, max_length=40), limite: int = Query(20, ge=1, le=50),
                      db: psycopg.Connection = Depends(obter_db)):
    """Busca no CC-CEDICT. Com hanzi: pelo caractere. Só letras: pelo pinyin sem tom ou pelo inglês."""
    q = q.strip()
    campos = "SELECT tradicional, simplificado, pinyin, significados FROM dicionario_zh d"
    # Desempate: palavras do HSK primeiro (são as mais úteis para quem está começando), depois as mais curtas.
    no_hsk = "EXISTS (SELECT 1 FROM hsk h WHERE h.hanzi = d.simplificado) DESC"
    if HANZI.search(q):
        sql = campos + """
            WHERE simplificado LIKE %(comeco)s OR tradicional LIKE %(comeco)s
            ORDER BY (simplificado = %(q)s OR tradicional = %(q)s) DESC, """ + no_hsk + """, char_length(simplificado), id
            LIMIT %(limite)s"""
        return db.execute(sql, {"q": q, "comeco": escapar_like(q) + "%", "limite": limite}).fetchall()

    busca = pinyin_de_busca(q)  # "nǐ hǎo", "ni3hao3" e "nihao" viram todos "nihao"
    # Ordem: pinyin exato, pinyin que começa assim, inglês que começa assim, inglês no meio.
    sql = campos + """
        WHERE (%(busca)s <> '' AND pinyin_busca LIKE %(busca_comeco)s) OR significados ILIKE %(trecho)s
        ORDER BY CASE WHEN pinyin_busca = %(busca)s THEN 0
                      WHEN %(busca)s <> '' AND pinyin_busca LIKE %(busca_comeco)s THEN 1
                      WHEN significados ILIKE %(ingles_comeco)s THEN 2
                      ELSE 3 END,
                 """ + no_hsk + """, char_length(simplificado), id
        LIMIT %(limite)s"""
    termo = escapar_like(q)
    return db.execute(sql, {
        "busca": busca, "busca_comeco": busca + "%", "trecho": f"%{termo}%",
        "ingles_comeco": termo + "%", "limite": limite,
    }).fetchall()


@rotas.get("/russo")
def listar_russo(db: psycopg.Connection = Depends(obter_db)):
    """As 1000 palavras mais usadas do russo, da mais usada para a menos usada."""
    return db.execute("SELECT posicao, palavra, acentuada, classe, traducao FROM lista_russo ORDER BY posicao").fetchall()


@rotas.get("/dicionario/ru")
def buscar_dicionario_russo(q: str = Query(min_length=1, max_length=40), limite: int = Query(20, ge=1, le=50),
                            db: psycopg.Connection = Depends(obter_db)):
    """Busca no OpenRussian. Em cirílico: palavras que começam assim. Em letras latinas: pelo inglês.

    Desempate pela frequência (posicao): entre "дом" e "домино", a mais usada vem antes.
    """
    q = q.strip()
    campos = "SELECT palavra, acentuada, classe, detalhe, significados, posicao FROM dicionario_ru"
    if CIRILICO.search(q):
        busca = busca_russo(q)  # "Ёж" e "еж" viram "еж"
        sql = campos + """
            WHERE busca LIKE %(comeco)s
            ORDER BY (busca = %(busca)s) DESC, posicao NULLS LAST, char_length(busca), id
            LIMIT %(limite)s"""
        return db.execute(sql, {"busca": busca, "comeco": escapar_like(busca) + "%", "limite": limite}).fetchall()

    termo = escapar_like(q)
    # Ordem: significado que começa com o termo ("house" acha "house; home" antes de "greenhouse"), depois frequência.
    sql = campos + """
        WHERE significados ILIKE %(trecho)s
        ORDER BY (significados ILIKE %(comeco)s) DESC, posicao NULLS LAST, char_length(busca), id
        LIMIT %(limite)s"""
    return db.execute(sql, {"trecho": f"%{termo}%", "comeco": termo + "%", "limite": limite}).fetchall()


@rotas.get("/tracos/{caractere}")
def ver_tracos(caractere: str = FastApiPath(min_length=1, max_length=1)):
    """Ordem dos traços de um hanzi do HSK 1 ou 2 (dados/hanzi/tracos-hsk.json, Make Me a Hanzi)."""
    dados = hanzi.ler().get(caractere)
    if dados is None:
        raise HTTPException(404, "Sem dados de traços para esse caractere (só os do HSK 1).")
    return {"caractere": caractere, **dados}


@rotas.get("/curso/{lingua}")
def ver_curso(lingua: curso.Lingua):
    """Curso A1 (roteiro, diálogos, vocabulário por tema, falsos amigos, exercícios e, no francês, pronúncia).

    Vem do dados/<lingua>/curso-a1.json, gerado pelo `python -m api.curso` a partir de docs/planos/.
    """
    return curso.ler(lingua)


@rotas.get("/curso-progresso")
def listar_dias_concluidos(idioma_id: int, db: psycopg.Connection = Depends(obter_db)):
    """Os dias do roteiro que você já marcou como concluídos nesse idioma."""
    return db.execute(
        "SELECT dia, concluido_em FROM curso_dia WHERE idioma_id = %s ORDER BY dia", (idioma_id,)
    ).fetchall()


@rotas.put("/curso-progresso/{idioma_id}/{dia}", status_code=204)
def concluir_dia(idioma_id: int, dia: int = FastApiPath(ge=1, le=28), db: psycopg.Connection = Depends(obter_db)):
    """Marca o dia como concluído. PUT é idempotente: marcar de novo não muda nada (nem a data)."""
    buscar_idioma(db, idioma_id)
    db.execute(
        "INSERT INTO curso_dia (idioma_id, dia, concluido_em) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING",
        (idioma_id, dia, date.today()),
    )
    return Response(status_code=204)


@rotas.delete("/curso-progresso/{idioma_id}/{dia}", status_code=204)
def desmarcar_dia(idioma_id: int, dia: int = FastApiPath(ge=1, le=28), db: psycopg.Connection = Depends(obter_db)):
    db.execute("DELETE FROM curso_dia WHERE idioma_id = %s AND dia = %s", (idioma_id, dia))
    return Response(status_code=204)


# ---------- Professor com IA local (Ollama), em api/professor.py ----------

@rotas.get("/professor")
def situacao_professor():
    """O Ollama está rodando e o modelo está baixado? (rápido: não roda o modelo)"""
    return professor.situacao()


@rotas.post("/professor/corrigir")
def corrigir_frase(pedido: PedidoCorrecao, db: psycopg.Connection = Depends(obter_db)):
    """Manda a frase para o modelo local e devolve a correção. Nada é guardado no banco."""
    idioma = buscar_idioma(db, pedido.idioma_id)
    frase = pedido.frase.strip()
    if not frase:
        raise HTTPException(422, "Escreva uma frase.")
    try:
        return professor.corrigir(idioma["nome"], frase)
    except professor.ProfessorIndisponivel as erro:
        # 503 = "serviço indisponível": a API está bem, quem não respondeu foi o Ollama.
        raise HTTPException(503, str(erro))


# ---------- Curso A1: questões dos exercícios (nota do dia e caderno de erros) ----------

@rotas.get("/curso-questoes")
def listar_questoes(idioma_id: int, db: psycopg.Connection = Depends(obter_db)):
    """O último resultado de cada questão que você já marcou nesse idioma (o site monta as notas e o caderno)."""
    return db.execute(
        "SELECT dia, numero, certa, respondida_em FROM curso_questao WHERE idioma_id = %s ORDER BY dia, numero",
        (idioma_id,),
    ).fetchall()


@rotas.put("/curso-questoes/{idioma_id}/{dia}/{numero}", status_code=204)
def responder_questao(
    resposta: RespostaQuestao,
    idioma_id: int,
    dia: int = FastApiPath(ge=1, le=28),
    numero: int = FastApiPath(ge=1, le=30),
    db: psycopg.Connection = Depends(obter_db),
):
    """Guarda o Acertei/Errei. Responder de novo SUBSTITUI o resultado anterior (e a data)."""
    buscar_idioma(db, idioma_id)
    # ON CONFLICT ... DO UPDATE: "insira; se a questão já existe, atualize" (o famoso upsert).
    # EXCLUDED é a linha que tentamos inserir.
    db.execute(
        "INSERT INTO curso_questao (idioma_id, dia, numero, certa, respondida_em) VALUES (%s, %s, %s, %s, %s)"
        " ON CONFLICT (idioma_id, dia, numero) DO UPDATE SET certa = EXCLUDED.certa, respondida_em = EXCLUDED.respondida_em",
        (idioma_id, dia, numero, resposta.certa, date.today()),
    )
    return Response(status_code=204)


@rotas.delete("/curso-questoes/{idioma_id}/{dia}", status_code=204)
def recomecar_dia(idioma_id: int, dia: int = FastApiPath(ge=1, le=28), db: psycopg.Connection = Depends(obter_db)):
    """Botão "Recomeçar": apaga os resultados do dia (e as erradas dele saem do caderno)."""
    db.execute("DELETE FROM curso_questao WHERE idioma_id = %s AND dia = %s", (idioma_id, dia))
    return Response(status_code=204)


@rotas.get("/palavras")
def listar_palavras(idioma_id: int | None = None, busca: str | None = None,
                    db: psycopg.Connection = Depends(obter_db)):
    sql = "SELECT * FROM palavra WHERE TRUE"
    parametros = []
    if idioma_id is not None:
        sql += " AND idioma_id = %s"
        parametros.append(idioma_id)
    if busca:
        # ILIKE: como LIKE, mas sem diferenciar maiúsculas. % = "qualquer coisa antes/depois".
        sql += " AND (termo ILIKE %s OR traducao ILIKE %s)"
        parametros += [f"%{busca}%", f"%{busca}%"]
    return db.execute(sql + " ORDER BY criada_em DESC, id DESC", parametros).fetchall()


@rotas.post("/palavras", status_code=201)
def criar_palavra(nova: PalavraNova, db: psycopg.Connection = Depends(obter_db)):
    criada_em = nova.criada_em or date.today()
    if criada_em > date.today():
        raise HTTPException(400, "Não dá para adicionar palavra num dia futuro.")
    try:
        return db.execute(
            "INSERT INTO palavra (idioma_id, termo, traducao, nota, exemplo, criada_em) VALUES (%s, %s, %s, %s, %s, %s) RETURNING *",
            (nova.idioma_id, nova.termo, nova.traducao, nova.nota, nova.exemplo, criada_em),
        ).fetchone()
    except psycopg.errors.UniqueViolation:
        raise HTTPException(409, "Essa palavra já está na lista desse idioma.")
    except psycopg.errors.ForeignKeyViolation:
        raise HTTPException(400, "Idioma não existe.")


@rotas.patch("/palavras/{palavra_id}")
def alterar_palavra(palavra_id: int, alteracao: PalavraAlteracao, db: psycopg.Connection = Depends(obter_db)):
    buscar_palavra(db, palavra_id)
    campos = {k: v for k, v in alteracao.model_dump(exclude_unset=True).items() if v is not None}
    if campos:
        trechos = ", ".join(f"{coluna} = %s" for coluna in campos)  # colunas vêm do modelo, não do usuário
        try:
            db.execute(f"UPDATE palavra SET {trechos} WHERE id = %s", (*campos.values(), palavra_id))
        except psycopg.errors.UniqueViolation:
            raise HTTPException(409, "Essa palavra já está na lista desse idioma.")
    return buscar_palavra(db, palavra_id)


@rotas.delete("/palavras/{palavra_id}", status_code=204)
def apagar_palavra(palavra_id: int, db: psycopg.Connection = Depends(obter_db)):
    buscar_palavra(db, palavra_id)
    db.execute("DELETE FROM palavra WHERE id = %s", (palavra_id,))
    return Response(status_code=204)


NOVAS_POR_DIA = 10  # palavras nunca revisadas que entram na fila por dia (para não afogar)


@rotas.get("/revisao")
def fila_de_revisao(idioma_id: int, novas: int = Query(NOVAS_POR_DIA, ge=0, le=100),
                    db: psycopg.Connection = Depends(obter_db)):
    """A fila de hoje: primeiro as atrasadas (a mais antiga antes), depois algumas palavras novas.

    "novas" é o limite do DIA: as que você já começou hoje contam. Assim, recarregar a página
    não traz mais 10 novas.
    """
    hoje = date.today()
    devidas = db.execute(
        """SELECT * FROM palavra
           WHERE idioma_id = %s AND proxima_revisao <= %s
           ORDER BY proxima_revisao, id""",
        (idioma_id, hoje),
    ).fetchall()
    # Palavras cuja PRIMEIRA revisão foi hoje: já gastaram a cota de novas do dia.
    comecadas_hoje = db.execute(
        """SELECT COUNT(*) AS n FROM palavra p
           WHERE p.idioma_id = %s AND (SELECT MIN(feita_em) FROM revisao r WHERE r.palavra_id = p.id) = %s""",
        (idioma_id, hoje),
    ).fetchone()["n"]
    cota = max(0, novas - comecadas_hoje)
    novas_hoje = db.execute(
        "SELECT * FROM palavra WHERE idioma_id = %s AND proxima_revisao IS NULL ORDER BY criada_em, id LIMIT %s",
        (idioma_id, cota),
    ).fetchall()
    # FILTER: conta só as linhas que passam na condição, na mesma consulta do total.
    contagem = db.execute(
        "SELECT COUNT(*) AS total, COUNT(*) FILTER (WHERE proxima_revisao IS NULL) AS novas"
        " FROM palavra WHERE idioma_id = %s", (idioma_id,)
    ).fetchone()
    itens = [{**p, "previsto": revisao.prever(p["repeticoes"], p["intervalo"], p["facilidade"])}
             for p in devidas + novas_hoje]
    return {"total": contagem["total"], "devidas": len(devidas), "novas": len(novas_hoje),
            "novas_esperando": contagem["novas"] - len(novas_hoje), "itens": itens}


@rotas.post("/palavras/{palavra_id}/revisao")
def responder_revisao(palavra_id: int, resposta: RespostaRevisao, db: psycopg.Connection = Depends(obter_db)):
    """Guarda a resposta no histórico e reagenda a palavra pelo SM-2. Tudo ou nada."""
    p = buscar_palavra(db, palavra_id)
    hoje = date.today()
    novo = revisao.agendar(p["repeticoes"], p["intervalo"], p["facilidade"], resposta.nota, hoje)
    with db.transaction():
        db.execute("INSERT INTO revisao (palavra_id, feita_em, nota, modo) VALUES (%s, %s, %s, %s)",
                   (palavra_id, hoje, resposta.nota, resposta.modo))
        db.execute(
            """UPDATE palavra SET repeticoes = %(repeticoes)s, intervalo = %(intervalo)s,
                   facilidade = %(facilidade)s, proxima_revisao = %(proxima_revisao)s
               WHERE id = %(id)s""",
            {**novo, "id": palavra_id},
        )
    return buscar_palavra(db, palavra_id)


MADURA_A_PARTIR_DE = 21  # dias de intervalo: a partir daqui a palavra conta como "madura" (critério do Anki)


@rotas.get("/revisao/estatisticas")
def estatisticas_da_revisao(dias: int = Query(14, ge=1, le=90), db: psycopg.Connection = Depends(obter_db)):
    """Números da revisão espaçada, por idioma (o site filtra):
    - por_dia: revisões e acertos (nota > 0) nos últimos "dias" dias;
    - previsao: quantas palavras vencem em cada um dos próximos "dias" dias (as atrasadas contam em hoje);
    - estados: novas (nunca revisadas), aprendendo (intervalo curto) e maduras.
    """
    hoje = date.today()
    por_dia = db.execute(
        """SELECT r.feita_em AS data, p.idioma_id, COUNT(*) AS revisoes, COUNT(*) FILTER (WHERE r.nota > 0) AS acertos
           FROM revisao r JOIN palavra p ON p.id = r.palavra_id
           WHERE r.feita_em > %s
           GROUP BY r.feita_em, p.idioma_id ORDER BY r.feita_em, p.idioma_id""",
        (hoje - timedelta(days=dias),),
    ).fetchall()
    # GREATEST: uma palavra atrasada (data no passado) aparece como "para hoje".
    previsao = db.execute(
        """SELECT GREATEST(proxima_revisao, %(hoje)s) AS data, idioma_id, COUNT(*) AS n
           FROM palavra
           WHERE proxima_revisao IS NOT NULL AND proxima_revisao < %(fim)s
           GROUP BY 1, idioma_id ORDER BY 1, idioma_id""",
        {"hoje": hoje, "fim": hoje + timedelta(days=dias)},
    ).fetchall()
    estados = db.execute(
        """SELECT idioma_id,
                  COUNT(*) FILTER (WHERE proxima_revisao IS NULL) AS novas,
                  COUNT(*) FILTER (WHERE proxima_revisao IS NOT NULL AND intervalo < %(madura)s) AS aprendendo,
                  COUNT(*) FILTER (WHERE intervalo >= %(madura)s) AS maduras
           FROM palavra GROUP BY idioma_id ORDER BY idioma_id""",
        {"madura": MADURA_A_PARTIR_DE},
    ).fetchall()
    return {"por_dia": por_dia, "previsao": previsao, "estados": estados}


@rotas.post("/treino")
def concluir_treino(treino: TreinoConcluido, db: psycopg.Connection = Depends(obter_db)):
    """Terminou uma rodada: marca a atividade do dia no checklist (e assim conta para o streak).

    ON CONFLICT DO NOTHING: se já estava marcada hoje, não faz nada (nem dá erro).
    Se você renomeou ou apagou a atividade nos Ajustes, não há o que marcar: devolve atividade None.
    """
    buscar_idioma(db, treino.idioma_id)
    nome = ATIVIDADE_DO_TREINO[treino.modo]
    atividade = db.execute("SELECT id FROM atividade WHERE nome = %s", (nome,)).fetchone()
    if atividade is None:
        return {"atividade": None, "marcou_agora": False}
    novo = db.execute(
        "INSERT INTO registro (data, idioma_id, atividade_id) VALUES (%s, %s, %s)"
        " ON CONFLICT DO NOTHING RETURNING id",
        (date.today(), treino.idioma_id, atividade["id"]),
    ).fetchone()
    return {"atividade": nome, "marcou_agora": novo is not None}


@rotas.get("/metas")
def ver_metas(db: psycopg.Connection = Depends(obter_db)):
    """Para cada idioma ativo: meta da semana, quantas palavras novas já entraram e a porcentagem."""
    inicio, fim = semana_de(date.today())
    # LEFT JOIN: idiomas sem nenhuma palavra na semana também aparecem (com 0).
    linhas = db.execute(
        """
        SELECT i.id AS idioma_id, i.meta_semanal, COUNT(p.id) AS feitas
        FROM idioma i
        LEFT JOIN palavra p ON p.idioma_id = i.id AND p.criada_em BETWEEN %s AND %s
        WHERE i.ativo
        GROUP BY i.id
        ORDER BY i.id
        """,
        (inicio, fim),
    ).fetchall()
    for l in linhas:
        l["progresso"] = progresso(l["feitas"], l["meta_semanal"])
    return {"inicio": inicio, "fim": fim, "idiomas": linhas}


@rotas.get("/exportar")
def exportar(db: psycopg.Connection = Depends(obter_db)):
    return {
        "versao": 7,  # 7: questões do curso (caderno de erros)
        "idiomas": listar_idiomas(db),
        "atividades": listar_atividades(db),
        "registros": listar_registros(None, None, db),
        "palavras": listar_palavras(None, None, db),
        "curso": db.execute("SELECT idioma_id, dia, concluido_em FROM curso_dia ORDER BY idioma_id, dia").fetchall(),
        "revisoes": db.execute("SELECT palavra_id, feita_em, nota, modo FROM revisao ORDER BY id").fetchall(),
        "questoes": db.execute(
            "SELECT idioma_id, dia, numero, certa, respondida_em FROM curso_questao ORDER BY idioma_id, dia, numero"
        ).fetchall(),
    }


@rotas.post("/importar")
def importar(backup: Backup, db: psycopg.Connection = Depends(obter_db)):
    """Substitui TODOS os dados pelos do backup. Os ids antigos são trocados pelos novos do banco."""
    ignorados = 0
    try:
        with db.transaction():  # tudo ou nada: se algo falhar, nada é apagado
            db.execute("DELETE FROM registro")
            db.execute("DELETE FROM palavra")
            db.execute("DELETE FROM curso_dia")  # antes do idioma: a chave estrangeira aponta para ele
            db.execute("DELETE FROM curso_questao")
            db.execute("DELETE FROM idioma")
            db.execute("DELETE FROM atividade")
            novo_idioma = {}
            for i in backup.idiomas:
                linha = db.execute(
                    "INSERT INTO idioma (nome, cor, ativo, meta_semanal, simbolo) VALUES (%s, %s, %s, %s, %s) RETURNING id",
                    (i.nome, i.cor, i.ativo, i.meta_semanal, i.simbolo),
                ).fetchone()
                novo_idioma[str(i.id)] = linha["id"]
            nova_atividade = {}
            for a in backup.atividades:
                linha = db.execute(
                    "INSERT INTO atividade (nome, ordem) VALUES (%s, %s) RETURNING id", (a.nome, a.ordem)
                ).fetchone()
                nova_atividade[str(a.id)] = linha["id"]
            for r in backup.registros:
                idioma_id = novo_idioma.get(str(r.idioma_id))
                atividade_id = nova_atividade.get(str(r.atividade_id))
                if idioma_id is None or atividade_id is None:
                    ignorados += 1
                    continue
                db.execute(
                    "INSERT INTO registro (data, idioma_id, atividade_id, minutos, nota) VALUES (%s, %s, %s, %s, %s)"
                    " ON CONFLICT DO NOTHING",
                    (r.data, idioma_id, atividade_id, r.minutos, r.nota),
                )
            nova_palavra = {}
            for p in backup.palavras:
                idioma_id = novo_idioma.get(str(p.idioma_id))
                if idioma_id is None:
                    ignorados += 1
                    continue
                linha = db.execute(
                    "INSERT INTO palavra (idioma_id, termo, traducao, nota, exemplo, criada_em,"
                    " repeticoes, intervalo, facilidade, proxima_revisao)"
                    " VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s) ON CONFLICT DO NOTHING RETURNING id",
                    (idioma_id, p.termo, p.traducao, p.nota, p.exemplo, p.criada_em,
                     p.repeticoes, p.intervalo, p.facilidade, p.proxima_revisao),
                ).fetchone()
                if linha and p.id is not None:  # None: palavra repetida no backup (ficou a primeira)
                    nova_palavra[str(p.id)] = linha["id"]
            for r in backup.revisoes:
                palavra_id = nova_palavra.get(str(r.palavra_id))
                if palavra_id is None:
                    ignorados += 1
                    continue
                db.execute(
                    "INSERT INTO revisao (palavra_id, feita_em, nota, modo) VALUES (%s, %s, %s, %s)",
                    (palavra_id, r.feita_em, r.nota, r.modo),
                )
            for d in backup.curso:
                idioma_id = novo_idioma.get(str(d.idioma_id))
                if idioma_id is None:
                    ignorados += 1
                    continue
                db.execute(
                    "INSERT INTO curso_dia (idioma_id, dia, concluido_em) VALUES (%s, %s, %s) ON CONFLICT DO NOTHING",
                    (idioma_id, d.dia, d.concluido_em),
                )
            for q in backup.questoes:
                idioma_id = novo_idioma.get(str(q.idioma_id))
                if idioma_id is None:
                    ignorados += 1
                    continue
                db.execute(
                    "INSERT INTO curso_questao (idioma_id, dia, numero, certa, respondida_em) VALUES (%s, %s, %s, %s, %s)"
                    " ON CONFLICT DO NOTHING",
                    (idioma_id, q.dia, q.numero, q.certa, q.respondida_em),
                )
    except psycopg.IntegrityError as erro:
        raise HTTPException(400, f"Backup com dados repetidos ou inválidos ({erro.diag.message_primary}).")
    total = db.execute("SELECT COUNT(*) AS n FROM registro").fetchone()["n"]
    palavras = db.execute("SELECT COUNT(*) AS n FROM palavra").fetchone()["n"]
    return {"idiomas": len(backup.idiomas), "registros": total, "palavras": palavras, "ignorados": ignorados}


# ---------- Aplicação ----------

@asynccontextmanager
async def ciclo_de_vida(app: FastAPI):
    criar_tabelas(app.state.url_db)  # roda uma vez, quando o servidor sobe
    with conectar(app.state.url_db) as conn:
        hsk.carregar(conn)  # catálogos (HSK, francês e russo): idempotentes, podem rodar a cada subida
        frances.carregar(conn)
        russo.carregar(conn)
    yield


class SiteReact(StaticFiles):
    """Serve os arquivos do site e, para rotas do React (ex.: /calendario), devolve o index.html.

    No React, /calendario não é um arquivo: quem decide o que desenhar é o React Router,
    que roda no navegador. Sem isso, apertar F5 em /calendario daria 404.
    """

    async def get_response(self, path: str, scope):
        try:
            return await super().get_response(path, scope)
        except StarletteHTTPException as erro:
            ultimo_trecho = path.rsplit("/", 1)[-1]
            eh_rota_do_site = not path.startswith("api") and "." not in ultimo_trecho
            if erro.status_code == 404 and eh_rota_do_site:
                return await super().get_response("index.html", scope)
            raise  # /api/... inexistente ou arquivo que não existe (ex.: /assets/x.js): 404 de verdade


def pasta_do_site() -> Path | None:
    """O React compilado (frontend/dist), se já foi gerado com `npm run build`; senão None."""
    dist = RAIZ / "frontend" / "dist"
    return dist if (dist / "index.html").exists() else None


def criar_app(url_db: str | None = None, pasta_site: Path | None = None) -> FastAPI:
    app = FastAPI(title="LINGUAS API", lifespan=ciclo_de_vida)
    app.state.url_db = url_db or os.environ.get("DATABASE_URL", URL_PADRAO)
    # "Porteiro": só responde se o pedido chegou pelo nome localhost ou 127.0.0.1 (a porta não importa).
    # Protege contra "DNS rebinding": um site malicioso apontar o domínio dele para o seu PC
    # e, como o navegador acha que é o mesmo site, ler ou apagar seus dados. Outro nome -> 400.
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])
    app.include_router(rotas)
    # O site é servido na raiz: http://localhost:8000 (a API fica em /api, registrada antes).
    # Sem o React compilado, a API funciona sozinha e a raiz devolve 404.
    pasta = pasta_site or pasta_do_site()
    if pasta:
        app.mount("/", SiteReact(directory=pasta, html=True), name="site")
    return app


app = criar_app()
