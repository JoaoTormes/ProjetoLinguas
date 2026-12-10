"""Conexão com o SQLite."""

import sqlite3
from contextlib import closing
from pathlib import Path

SCHEMA = Path(__file__).parent / "schema.sql"


def conectar(caminho: str | Path) -> sqlite3.Connection:
    # check_same_thread=False: o FastAPI pode abrir a conexão numa thread e usar em outra.
    # É seguro aqui porque cada requisição tem a sua própria conexão.
    conn = sqlite3.connect(caminho, check_same_thread=False)
    conn.row_factory = sqlite3.Row             # linhas acessíveis por nome: linha["nome"]
    conn.execute("PRAGMA foreign_keys = ON")   # o SQLite só confere chaves estrangeiras se pedir
    return conn


def criar_tabelas(caminho: str | Path) -> None:
    with closing(conectar(caminho)) as conn:
        conn.executescript(SCHEMA.read_text(encoding="utf-8"))
        conn.commit()
