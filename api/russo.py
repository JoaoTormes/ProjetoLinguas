"""Catálogo das 1000 palavras mais usadas do russo: carregado quando a API sobe.

O arquivo dados/russo/top1000.json é GERADO pelo `python -m api.openrussian` (dicionário + frequência)
e vai para o Git: assim o catálogo funciona sem a carga manual do dicionário.
Para ver a lista sem gravar nada:  python -m api.russo
"""

import json
from pathlib import Path

import psycopg

ARQUIVO = Path(__file__).resolve().parent.parent / "dados" / "russo" / "top1000.json"
CAMPOS = ("posicao", "palavra", "acentuada", "classe", "traducao")


def ler() -> list[dict]:
    palavras = json.loads(ARQUIVO.read_text(encoding="utf-8"))
    for p in palavras:
        if any(not p.get(c) for c in CAMPOS) or len(p["traducao"]) > 200:
            raise ValueError(f"Palavra incompleta (ou tradução longa demais) em {ARQUIVO.name}: {p}")
    return palavras


def carregar(conn: psycopg.Connection) -> int:
    """Troca a lista inteira (são só 1000 linhas). Tudo ou nada, e rodar de novo não duplica."""
    palavras = ler()
    with conn.transaction():
        with conn.cursor() as cur:
            cur.execute("DELETE FROM lista_russo")
            cur.executemany(
                "INSERT INTO lista_russo (posicao, palavra, acentuada, classe, traducao)"
                " VALUES (%(posicao)s, %(palavra)s, %(acentuada)s, %(classe)s, %(traducao)s)",
                palavras,
            )
    return len(palavras)


if __name__ == "__main__":
    for p in ler():
        print(f"{p['posicao']:4} {p['acentuada']:16} {p['classe']:24} {p['traducao']}")
