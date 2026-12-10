"""Lista de francês A1: ETL bem mais simples que o do HSK.

O arquivo já vem limpo (foi escrito para o LINGUAS), então o Transform só confere os campos.
Para ver o resultado sem gravar nada:  python -m api.frances
"""

import json
from pathlib import Path

import psycopg

PASTA = Path(__file__).resolve().parent.parent / "dados" / "frances"
ARQUIVOS = {"A1": "a1.json"}  # nível -> arquivo


def ler_nivel(nivel: str) -> list[dict]:
    bruto = json.loads((PASTA / ARQUIVOS[nivel]).read_text(encoding="utf-8"))
    palavras = []
    for item in bruto:
        termo, traducao, tema = item["termo"].strip(), item["traducao"].strip(), item["tema"].strip()
        if not (termo and traducao and tema):
            raise ValueError(f"Palavra incompleta no arquivo {ARQUIVOS[nivel]}: {item}")
        palavras.append({"termo": termo, "traducao": traducao, "tema": tema, "nivel": nivel})
    return palavras


def carregar(conn: psycopg.Connection) -> int:
    """Grava todos os níveis. ON CONFLICT: se a palavra já existe, só atualiza (idempotente)."""
    palavras = [p for nivel in ARQUIVOS for p in ler_nivel(nivel)]
    with conn.transaction():
        with conn.cursor() as cur:
            cur.executemany(
                """INSERT INTO lista_frances (termo, traducao, tema, nivel)
                   VALUES (%(termo)s, %(traducao)s, %(tema)s, %(nivel)s)
                   ON CONFLICT (termo, nivel) DO UPDATE
                   SET traducao = EXCLUDED.traducao, tema = EXCLUDED.tema""",
                palavras,
            )
    return len(palavras)


if __name__ == "__main__":
    for i, p in enumerate(ler_nivel("A1"), 1):
        print(f"{i:3} {p['tema']:18} {p['termo']:20} {p['traducao']}")
