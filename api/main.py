"""API do LINGUAS.

Com Docker (recomendado), na pasta ProjetoLinguas:
    docker compose up --build
Sem Docker para a API (só o banco no Docker):
    docker compose up -d db
    python -m uvicorn api.main:app --reload
Depois abrir http://localhost:8000 (site) ou http://localhost:8000/docs (documentação da API).
"""

import os
from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path

import psycopg
from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request, Response
from pydantic import BaseModel, ConfigDict, Field
from fastapi.staticfiles import StaticFiles

from api.db import conectar, criar_tabelas
from api.streak import calcular_streak

RAIZ = Path(__file__).resolve().parent.parent
# Endereço do banco. No Docker vem da variável DATABASE_URL (definida no docker-compose.yml);
# rodando a API fora do Docker, usa o Postgres do compose exposto na porta 5433 do seu PC.
URL_PADRAO = "postgresql://linguas:linguas@localhost:5433/linguas"
COR = r"^#[0-9a-fA-F]{6}$"


# ---------- Formatos de entrada (o FastAPI valida e responde 422 se vier errado) ----------

class Entrada(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)  # tira espaços das pontas dos textos


class IdiomaNovo(Entrada):
    nome: str = Field(min_length=1, max_length=30)
    cor: str = Field("#263B5B", pattern=COR)


class IdiomaAlteracao(Entrada):
    nome: str | None = Field(None, min_length=1, max_length=30)
    cor: str | None = Field(None, pattern=COR)
    ativo: bool | None = None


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


class Backup(Entrada):
    idiomas: list[IdiomaBackup]
    atividades: list[AtividadeBackup] = Field(min_length=1)
    registros: list[RegistroBackup]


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
            "INSERT INTO idioma (nome, cor) VALUES (%s, %s) RETURNING *", (novo.nome, novo.cor)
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


@rotas.get("/exportar")
def exportar(db: psycopg.Connection = Depends(obter_db)):
    return {
        "versao": 2,
        "idiomas": listar_idiomas(db),
        "atividades": listar_atividades(db),
        "registros": listar_registros(None, None, db),
    }


@rotas.post("/importar")
def importar(backup: Backup, db: psycopg.Connection = Depends(obter_db)):
    """Substitui TODOS os dados pelos do backup. Os ids antigos são trocados pelos novos do banco."""
    ignorados = 0
    try:
        with db.transaction():  # tudo ou nada: se algo falhar, nada é apagado
            db.execute("DELETE FROM registro")
            db.execute("DELETE FROM idioma")
            db.execute("DELETE FROM atividade")
            novo_idioma = {}
            for i in backup.idiomas:
                linha = db.execute(
                    "INSERT INTO idioma (nome, cor, ativo) VALUES (%s, %s, %s) RETURNING id", (i.nome, i.cor, i.ativo)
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
    except psycopg.IntegrityError as erro:
        raise HTTPException(400, f"Backup com dados repetidos ou inválidos ({erro.diag.message_primary}).")
    total = db.execute("SELECT COUNT(*) AS n FROM registro").fetchone()["n"]
    return {"idiomas": len(backup.idiomas), "registros": total, "ignorados": ignorados}


# ---------- Aplicação ----------

@asynccontextmanager
async def ciclo_de_vida(app: FastAPI):
    criar_tabelas(app.state.url_db)  # roda uma vez, quando o servidor sobe
    yield


def criar_app(url_db: str | None = None) -> FastAPI:
    app = FastAPI(title="LINGUAS API", lifespan=ciclo_de_vida)
    app.state.url_db = url_db or os.environ.get("DATABASE_URL", URL_PADRAO)
    app.include_router(rotas)
    # O site (pasta web/) é servido na raiz: http://localhost:8000
    app.mount("/", StaticFiles(directory=RAIZ / "web", html=True), name="web")
    return app


app = criar_app()
