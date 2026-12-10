"""API do LINGUAS.

Rodar (na pasta ProjetoLinguas, com a venv ligada):
    python -m uvicorn api.main:app --reload
Depois abrir http://localhost:8000 (site) ou http://localhost:8000/docs (documentação da API).
"""

import os
import sqlite3
from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

from api.db import conectar, criar_tabelas
from api.streak import calcular_streak

RAIZ = Path(__file__).resolve().parent.parent
DB_PADRAO = RAIZ / "api" / "linguas.db"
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


# Backup: aceita o JSON exportado pelo site antigo (ids em texto) e pela API (ids numéricos).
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
    conn = conectar(request.app.state.caminho_db)
    try:
        yield conn
    finally:
        conn.close()


def idioma_dict(linha: sqlite3.Row) -> dict:
    return {"id": linha["id"], "nome": linha["nome"], "cor": linha["cor"], "ativo": bool(linha["ativo"])}


def buscar_idioma(db: sqlite3.Connection, idioma_id: int) -> dict:
    linha = db.execute("SELECT * FROM idioma WHERE id = ?", (idioma_id,)).fetchone()
    if linha is None:
        raise HTTPException(404, "Idioma não encontrado.")
    return idioma_dict(linha)


def buscar_registro(db: sqlite3.Connection, registro_id: int) -> dict:
    linha = db.execute("SELECT * FROM registro WHERE id = ?", (registro_id,)).fetchone()
    if linha is None:
        raise HTTPException(404, "Registro não encontrado.")
    return dict(linha)


# ---------- Rotas ----------

rotas = APIRouter(prefix="/api")


@rotas.get("/idiomas")
def listar_idiomas(db: sqlite3.Connection = Depends(obter_db)):
    return [idioma_dict(l) for l in db.execute("SELECT * FROM idioma ORDER BY id")]


@rotas.post("/idiomas", status_code=201)
def criar_idioma(novo: IdiomaNovo, db: sqlite3.Connection = Depends(obter_db)):
    try:
        with db:  # "with db" faz commit no fim, ou rollback se der erro
            cursor = db.execute("INSERT INTO idioma (nome, cor) VALUES (?, ?)", (novo.nome, novo.cor))
    except sqlite3.IntegrityError:
        raise HTTPException(409, "Esse idioma já existe.")
    return buscar_idioma(db, cursor.lastrowid)


@rotas.patch("/idiomas/{idioma_id}")
def alterar_idioma(idioma_id: int, alteracao: IdiomaAlteracao, db: sqlite3.Connection = Depends(obter_db)):
    buscar_idioma(db, idioma_id)  # 404 se não existir
    campos = {k: v for k, v in alteracao.model_dump(exclude_unset=True).items() if v is not None}
    if campos:
        # Os nomes das colunas vêm do modelo (nome, cor, ativo), nunca do usuário; os valores vão como "?".
        trechos = ", ".join(f"{coluna} = ?" for coluna in campos)
        try:
            with db:
                db.execute(f"UPDATE idioma SET {trechos} WHERE id = ?", (*campos.values(), idioma_id))
        except sqlite3.IntegrityError:
            raise HTTPException(409, "Esse idioma já existe.")
    return buscar_idioma(db, idioma_id)


@rotas.get("/atividades")
def listar_atividades(db: sqlite3.Connection = Depends(obter_db)):
    return [dict(l) for l in db.execute("SELECT * FROM atividade ORDER BY ordem")]


@rotas.get("/registros")
def listar_registros(inicio: date | None = None, fim: date | None = None,
                     db: sqlite3.Connection = Depends(obter_db)):
    sql = "SELECT * FROM registro WHERE 1 = 1"
    parametros = []
    if inicio:
        sql += " AND data >= ?"
        parametros.append(inicio.isoformat())
    if fim:
        sql += " AND data <= ?"
        parametros.append(fim.isoformat())
    return [dict(l) for l in db.execute(sql + " ORDER BY data, id", parametros)]


@rotas.post("/registros", status_code=201)
def criar_registro(novo: RegistroNovo, db: sqlite3.Connection = Depends(obter_db)):
    if novo.data > date.today():
        raise HTTPException(400, "Não dá para marcar um dia futuro.")
    try:
        with db:
            cursor = db.execute(
                "INSERT INTO registro (data, idioma_id, atividade_id, minutos) VALUES (?, ?, ?, ?)",
                (novo.data.isoformat(), novo.idioma_id, novo.atividade_id, novo.minutos),
            )
    except sqlite3.IntegrityError as erro:
        if "UNIQUE" in str(erro):
            raise HTTPException(409, "Essa atividade já está marcada nesse dia.")
        raise HTTPException(400, "Idioma ou atividade não existe.")
    return buscar_registro(db, cursor.lastrowid)


@rotas.patch("/registros/{registro_id}")
def alterar_registro(registro_id: int, alteracao: RegistroAlteracao, db: sqlite3.Connection = Depends(obter_db)):
    buscar_registro(db, registro_id)
    with db:
        db.execute("UPDATE registro SET minutos = ? WHERE id = ?", (alteracao.minutos, registro_id))
    return buscar_registro(db, registro_id)


@rotas.delete("/registros/{registro_id}", status_code=204)
def apagar_registro(registro_id: int, db: sqlite3.Connection = Depends(obter_db)):
    buscar_registro(db, registro_id)
    with db:
        db.execute("DELETE FROM registro WHERE id = ?", (registro_id,))
    return Response(status_code=204)


@rotas.get("/streak")
def ver_streak(db: sqlite3.Connection = Depends(obter_db)):
    dias = {date.fromisoformat(l["data"]) for l in db.execute("SELECT DISTINCT data FROM registro")}
    hoje = date.today()
    resultado = calcular_streak(dias, hoje)
    resultado["hoje"] = hoje.isoformat()
    resultado["estudou_hoje"] = hoje in dias
    return resultado


@rotas.get("/exportar")
def exportar(db: sqlite3.Connection = Depends(obter_db)):
    return {
        "versao": 2,
        "idiomas": listar_idiomas(db),
        "atividades": listar_atividades(db),
        "registros": listar_registros(None, None, db),
    }


@rotas.post("/importar")
def importar(backup: Backup, db: sqlite3.Connection = Depends(obter_db)):
    """Substitui TODOS os dados pelos do backup. Os ids antigos são trocados pelos novos do banco."""
    ignorados = 0
    try:
        with db:  # tudo ou nada: se algo falhar, nada é apagado
            db.execute("DELETE FROM registro")
            db.execute("DELETE FROM idioma")
            db.execute("DELETE FROM atividade")
            novo_idioma = {}
            for i in backup.idiomas:
                cursor = db.execute("INSERT INTO idioma (nome, cor, ativo) VALUES (?, ?, ?)", (i.nome, i.cor, i.ativo))
                novo_idioma[str(i.id)] = cursor.lastrowid
            nova_atividade = {}
            for a in backup.atividades:
                cursor = db.execute("INSERT INTO atividade (nome, ordem) VALUES (?, ?)", (a.nome, a.ordem))
                nova_atividade[str(a.id)] = cursor.lastrowid
            for r in backup.registros:
                idioma_id = novo_idioma.get(str(r.idioma_id))
                atividade_id = nova_atividade.get(str(r.atividade_id))
                if idioma_id is None or atividade_id is None:
                    ignorados += 1
                    continue
                db.execute(
                    "INSERT OR IGNORE INTO registro (data, idioma_id, atividade_id, minutos, nota) VALUES (?, ?, ?, ?, ?)",
                    (r.data.isoformat(), idioma_id, atividade_id, r.minutos, r.nota),
                )
    except sqlite3.IntegrityError as erro:
        raise HTTPException(400, f"Backup com dados repetidos ou inválidos ({erro}).")
    total = db.execute("SELECT COUNT(*) FROM registro").fetchone()[0]
    return {"idiomas": len(backup.idiomas), "registros": total, "ignorados": ignorados}


# ---------- Aplicação ----------

@asynccontextmanager
async def ciclo_de_vida(app: FastAPI):
    criar_tabelas(app.state.caminho_db)  # roda uma vez, quando o servidor sobe
    yield


def criar_app(caminho_db: str | Path | None = None) -> FastAPI:
    app = FastAPI(title="LINGUAS API", lifespan=ciclo_de_vida)
    app.state.caminho_db = caminho_db or os.environ.get("LINGUAS_DB", DB_PADRAO)
    app.include_router(rotas)
    # O site (pasta web/) é servido na raiz: http://localhost:8000
    app.mount("/", StaticFiles(directory=RAIZ / "web", html=True), name="web")
    return app


app = criar_app()
