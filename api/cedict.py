"""Dicionário chinês-inglês CC-CEDICT no PostgreSQL: um ETL de ~125 mil linhas.

- Extract: baixa o arquivo oficial do MDBG para dados/cedict/ (fica fora do Git: é grande).
- Transform: cada linha "傳統 传统 [chuan2 tong3] /tradition/" vira tradicional, simplificado,
  pinyin com acentos ("chuántǒng"), pinyin de busca ("chuantong") e significados.
- Load: COPY, o comando de carga em lote do PostgreSQL (bem mais rápido que um INSERT por linha).

Rodar uma vez (e de novo quando quiser atualizar), com o banco do Docker de pé:
    python -m api.cedict

Licença do dicionário: CC BY-SA 4.0 (https://cc-cedict.org/), MDBG.
"""

import gzip
import os
import re
import time
import unicodedata
import urllib.request
from pathlib import Path

import psycopg

URL = "https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz"
ARQUIVO = Path(__file__).resolve().parent.parent / "dados" / "cedict" / "cedict.txt.gz"

# Formato de cada linha: TRADICIONAL SIMPLIFICADO [pin1 yin1] /sentido 1/sentido 2/
LINHA = re.compile(r"^(\S+) (\S+) \[([^\]]*)\] /(.*)/$")

# ---------- Pinyin: de "ni3 hao3" para "nǐhǎo" ----------

ACENTOS = {
    "a": "āáǎà", "e": "ēéěè", "i": "īíǐì", "o": "ōóǒò", "u": "ūúǔù", "ü": "ǖǘǚǜ",
}
SILABA = re.compile(r"^([A-Za-zü:]+)([1-5])$")


def acentuar(silaba: str) -> str:
    """Uma sílaba com número de tom ("hao3") vira sílaba com acento ("hǎo").

    Regra do pinyin: o acento vai no "a" ou no "e" se houver; no "ou", vai no "o";
    senão, na última vogal. Tom 5 = neutro, sem acento.
    """
    casou = SILABA.match(silaba)
    if not casou:
        return silaba  # pontuação, letras soltas etc.: fica como está
    letras = casou.group(1).replace("u:", "ü").replace("U:", "Ü").replace("v", "ü")
    tom = int(casou.group(2))
    if tom == 5:
        return letras
    minusc = letras.lower()
    if "a" in minusc:
        pos = minusc.index("a")
    elif "e" in minusc:
        pos = minusc.index("e")
    elif "ou" in minusc:
        pos = minusc.index("o")
    else:
        vogais = [i for i, c in enumerate(minusc) if c in "aeiouü"]
        if not vogais:
            return letras  # sílabas sem vogal (ex.: "m2", interjeição): sem acento
        pos = vogais[-1]
    marcada = ACENTOS[minusc[pos]][tom - 1]
    if letras[pos].isupper():
        marcada = marcada.upper()
    return letras[:pos] + marcada + letras[pos + 1:]


def pinyin_com_acentos(numerico: str) -> str:
    """'Bei3 jing1' -> 'Běijīng' (sílabas da mesma palavra juntas, como no catálogo do HSK).

    Regra do apóstrofo: sílaba que começa com a, e ou o, colada a outra, ganha um "'" na frente,
    senão a leitura fica ambígua: 西安 é "Xī'ān", não "Xīān" (que pareceria "xiān").
    """
    partes = []
    for silaba in (acentuar(s) for s in numerico.split()):
        base = unicodedata.normalize("NFD", silaba[:1]).lower()[:1]
        if partes and base in ("a", "e", "o"):
            partes.append("'")
        partes.append(silaba)
    return "".join(partes)


def pinyin_de_busca(texto: str) -> str:
    """Forma simplificada para comparar buscas: só letras, minúsculas, sem tom nem espaço.

    'Běi jīng', 'bei3 jing1' e 'beijing' viram todos 'beijing'. O ü vira 'v' (padrão dos teclados).
    """
    texto = texto.replace("u:", "ü").replace("U:", "Ü").replace("ü", "v").replace("Ü", "v")
    sem_acento = "".join(c for c in unicodedata.normalize("NFD", texto) if not unicodedata.combining(c))
    return re.sub(r"[^a-z]", "", sem_acento.lower())


# ---------- Leitura do arquivo ----------

def ler_linhas(linhas) -> list[tuple]:
    """Transforma as linhas do arquivo em tuplas prontas para o COPY. Comentários (#) são ignorados."""
    verbetes = []
    for linha in linhas:
        linha = linha.strip()
        if not linha or linha.startswith("#"):
            continue
        casou = LINHA.match(linha)
        if not casou:
            continue  # o arquivo oficial não tem linhas assim, mas uma linha estranha não derruba a carga
        tradicional, simplificado, numerico, sentidos = casou.groups()
        significados = "; ".join(s for s in sentidos.split("/") if s)
        verbetes.append(
            (tradicional, simplificado, pinyin_com_acentos(numerico), pinyin_de_busca(numerico), significados)
        )
    return verbetes


def baixar() -> None:
    ARQUIVO.parent.mkdir(parents=True, exist_ok=True)
    print(f"Baixando {URL} ...")
    pedido = urllib.request.Request(URL, headers={"User-Agent": "LINGUAS (projeto de estudo)"})
    with urllib.request.urlopen(pedido, timeout=60) as resposta:
        ARQUIVO.write_bytes(resposta.read())


def carregar(conn: psycopg.Connection, verbetes: list[tuple]) -> int:
    """Troca o conteúdo da tabela pelo dos verbetes. Tudo ou nada: se falhar, o dicionário antigo fica."""
    with conn.transaction():
        with conn.cursor() as cur:
            cur.execute("TRUNCATE dicionario_zh RESTART IDENTITY")
            # COPY ... FROM STDIN: o psycopg manda as linhas em lote, num fluxo só.
            with cur.copy(
                "COPY dicionario_zh (tradicional, simplificado, pinyin, pinyin_busca, significados) FROM STDIN"
            ) as copia:
                for verbete in verbetes:
                    copia.write_row(verbete)
    return len(verbetes)


if __name__ == "__main__":
    from api.db import conectar, criar_tabelas
    from api.main import URL_PADRAO

    url = os.environ.get("DATABASE_URL", URL_PADRAO)
    if not ARQUIVO.exists():
        baixar()
    inicio = time.perf_counter()
    with gzip.open(ARQUIVO, "rt", encoding="utf-8") as arquivo:
        verbetes = ler_linhas(arquivo)
    print(f"Lidos {len(verbetes)} verbetes em {time.perf_counter() - inicio:.1f}s")

    criar_tabelas(url)  # garante que a tabela existe, mesmo se a API ainda não subiu com a versão nova
    inicio = time.perf_counter()
    with conectar(url) as conn:
        carregar(conn, verbetes)
    print(f"Gravados no banco em {time.perf_counter() - inicio:.1f}s")
