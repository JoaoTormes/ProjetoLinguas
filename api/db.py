"""Conexão com o PostgreSQL (biblioteca psycopg, versão 3)."""

from pathlib import Path

import psycopg
from psycopg.rows import dict_row

SCHEMA = Path(__file__).parent / "schema.sql"


def conectar(url: str) -> psycopg.Connection:
    # dict_row: cada linha vem como dicionário, ex.: {"id": 1, "nome": "Inglês", ...}
    # autocommit=True: cada comando vale na hora; quando precisamos de "tudo ou nada"
    # usamos "with conn.transaction():" explicitamente.
    return psycopg.connect(url, row_factory=dict_row, autocommit=True)


def criar_tabelas(url: str) -> None:
    with conectar(url) as conn:  # no psycopg, "with" fecha a conexão no fim
        conn.execute(SCHEMA.read_text(encoding="utf-8"))
