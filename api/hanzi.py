"""Ordem dos traços dos hanzi do HSK 1, a partir do projeto Make Me a Hanzi.

- Extract: baixa o graphics.txt (~30 MB, ~9.500 caracteres) para dados/hanzi-bruto/ (fora do Git: é grande).
- Transform: fica só com os caracteres que aparecem nas palavras do HSK 1 e 2 (dados/hsk/hsk20-nivel*.json).
- Load: grava dados/hanzi/tracos-hsk.json (pequeno, vai para o Git). A API só lê esse JSON.

Rodar uma vez (e de novo se a lista do HSK mudar):
    python -m api.hanzi

Cada caractere tem, na ordem de escrita:
- tracos: o contorno de cada traço (caminho SVG, numa caixa de 1024 x 1024 com o eixo y invertido);
- medianas: a linha do meio de cada traço (lista de pontos), por onde a animação "passa a caneta".

Licença dos dados: Arphic Public License (dados/hanzi/ARPHICPL.TXT). Ela exige que a versão modificada
diga como e quando foi alterada: isso vai no campo "aviso" do JSON.
"""

import functools
import json
import shutil
import urllib.request
from datetime import date
from pathlib import Path

URL = "https://raw.githubusercontent.com/skishore/makemeahanzi/master/graphics.txt"
RAIZ = Path(__file__).resolve().parent.parent / "dados"
BRUTO = RAIZ / "hanzi-bruto" / "graphics.txt"
HSK = [RAIZ / "hsk" / "hsk20-nivel1.json", RAIZ / "hsk" / "hsk20-nivel2.json"]
SAIDA = RAIZ / "hanzi" / "tracos-hsk.json"


def caracteres_do_hsk() -> list[str]:
    """Os caracteres distintos das palavras do HSK 1 e depois do HSK 2, na ordem em que aparecem (爱, 八, 爸...)."""
    palavras = [p for arquivo in HSK for p in json.loads(arquivo.read_text(encoding="utf-8"))]
    vistos: dict[str, None] = {}  # dict guarda a ordem de inserção e não repete
    for p in palavras:
        for c in p["simplified"]:
            vistos[c] = None
    return list(vistos)


def baixar() -> None:
    if BRUTO.exists():
        return
    BRUTO.parent.mkdir(parents=True, exist_ok=True)
    print(f"Baixando {URL} ...")
    with urllib.request.urlopen(URL, timeout=120) as resposta, open(BRUTO, "wb") as arquivo:
        shutil.copyfileobj(resposta, arquivo)


def extrair(caminho: Path, queremos: list[str]) -> dict[str, dict]:
    """Lê o graphics.txt (um JSON por linha) e guarda só os caracteres pedidos."""
    alvo = set(queremos)
    achados: dict[str, dict] = {}
    with open(caminho, encoding="utf-8") as arquivo:
        for linha in arquivo:
            dado = json.loads(linha)
            c = dado["character"]
            if c in alvo:
                achados[c] = {"tracos": dado["strokes"], "medianas": dado["medians"]}
    # Na ordem do HSK (o arquivo de origem segue a ordem do Unicode).
    return {c: achados[c] for c in queremos if c in achados}


def gerar() -> dict:
    baixar()
    queremos = caracteres_do_hsk()
    caracteres = extrair(BRUTO, queremos)
    return {
        "aviso": (
            f"Recorte modificado do graphics.txt do Make Me a Hanzi (https://github.com/skishore/makemeahanzi), "
            f"gerado em {date.today().isoformat()} por api/hanzi.py: só os caracteres do HSK 1 e 2, com as chaves "
            "renomeadas (strokes -> tracos, medians -> medianas). Licença: Arphic Public License (ARPHICPL.TXT)."
        ),
        "caracteres": caracteres,
    }


@functools.cache
def ler() -> dict[str, dict]:
    """Os traços de cada caractere (lido do JSON do Git uma vez e guardado na memória)."""
    return json.loads(SAIDA.read_text(encoding="utf-8"))["caracteres"]


if __name__ == "__main__":
    dados = gerar()
    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    faltam = [c for c in caracteres_do_hsk() if c not in dados["caracteres"]]
    print(f"{len(dados['caracteres'])} caracteres gravados em {SAIDA} ({SAIDA.stat().st_size // 1024} KB)")
    if faltam:
        print("Sem dados de traços:", "".join(faltam))
