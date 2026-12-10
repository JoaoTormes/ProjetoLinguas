"""Dicionário russo-inglês do OpenRussian.org no PostgreSQL, ordenado por frequência de uso.

- Extract: baixa para dados/openrussian/ (fora do Git: ~22 MB) os 4 arquivos do OpenRussian
  (substantivos, verbos, adjetivos e outros) e uma lista de frequência feita de legendas de filmes.
- Transform: cada linha vira palavra, palavra com acento tônico ("челове'к" -> "челове́к"), classe,
  detalhe (gênero, aspecto), significados em inglês e forma de busca. A frequência vem das FORMAS
  flexionadas ("знаю", "знал"...), somadas na palavra base ("знать"), e vira a posição no ranking.
- Load: COPY, como no CC-CEDICT.

Rodar uma vez (e de novo quando quiser atualizar), com o banco do Docker de pé:
    python -m api.openrussian

Licenças: OpenRussian.org, CC BY-SA 4.0 (https://github.com/Badestrand/russian-dictionary);
lista de frequência: FrequencyWords (OpenSubtitles 2018), CC BY-SA 4.0 (https://github.com/hermitdave/FrequencyWords).
"""

import csv
import json
import os
import time
import urllib.request
from collections import defaultdict
from pathlib import Path

import psycopg

BASE = "https://raw.githubusercontent.com/Badestrand/russian-dictionary/master/"
URL_FREQUENCIA = "https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/ru/ru_50k.txt"
PASTA = Path(__file__).resolve().parent.parent / "dados" / "openrussian"
ARQUIVO_TOP = Path(__file__).resolve().parent.parent / "dados" / "russo" / "top1000.json"  # este vai para o Git

ACENTO = "́"  # o traço de acento "combinante": vai DEPOIS da vogal e se desenha em cima dela

# Arquivo -> (classe em português, colunas com as formas flexionadas).
# Nos adjetivos as colunas são muitas (decl_m_nom, decl_f_gen, short_m...): pegamos pelo começo do nome.
CLASSES = {
    "nouns": ("substantivo", ["sg_nom", "sg_gen", "sg_dat", "sg_acc", "sg_inst", "sg_prep",
                              "pl_nom", "pl_gen", "pl_dat", "pl_acc", "pl_inst", "pl_prep"]),
    "verbs": ("verbo", ["imperative_sg", "imperative_pl", "past_m", "past_f", "past_n", "past_pl",
                        "presfut_sg1", "presfut_sg2", "presfut_sg3", "presfut_pl1", "presfut_pl2", "presfut_pl3"]),
    "adjectives": ("adjetivo", None),
    "others": ("outro", []),
}
# Desempate de frequência: num empate (ex.: тут = "aqui" e "amoreira"), palavras funcionais e verbos
# vêm antes; quase sempre são elas a leitura comum.
PRIORIDADE = {"outro": 0, "verbo": 1, "adjetivo": 2, "substantivo": 3}
GENERO = {"m": "masculino", "f": "feminino", "n": "neutro", "pl": "só plural"}
ASPECTO = {"perfective": "perfectivo", "imperfective": "imperfectivo", "both": "dos dois aspectos"}


def com_acento(texto: str) -> str:
    """'челове'к' -> 'челове́к': no OpenRussian o apóstrofo vem logo depois da vogal tônica."""
    return texto.replace("'", ACENTO)


def de_busca(texto: str) -> str:
    """Forma para comparar buscas: minúsculas, sem acento tônico, e ё vira е (quase ninguém digita o ё)."""
    return texto.replace("'", "").replace(ACENTO, "").strip().lower().replace("ё", "е")


def detalhe(classe: str, linha: dict) -> str:
    """O que ajuda a usar a palavra: gênero do substantivo, aspecto e par do verbo."""
    if classe == "substantivo":
        return GENERO.get(linha.get("gender", ""), "")
    if classe == "verbo":
        partes = [ASPECTO.get(linha.get("aspect", ""), "")]
        par = (linha.get("partner") or "").split(",")[0].strip()
        if par and par != "-":  # a fonte usa "-" para "não tem par"
            partes.append(f"par: {par}")
        return ", ".join(p for p in partes if p)
    return ""


def ler_arquivos(pasta: Path) -> tuple[list[dict], dict[str, set[int]]]:
    """Lê os 4 CSVs. Devolve os verbetes e o índice reverso forma -> verbetes (pela posição na lista).

    Homônimos de classes diferentes ficam separados: знать verbo ("saber") e знать substantivo
    ("nobreza") são dois verbetes, e as formas de cada um ("знаю" só existe no verbo) apontam
    para o certo.
    """
    verbetes: list[dict] = []
    formas: dict[str, set[int]] = defaultdict(set)
    vistos: set[tuple[str, str]] = set()
    for arquivo, (classe, colunas) in CLASSES.items():
        with open(pasta / f"{arquivo}.csv", encoding="utf-8", newline="") as f:
            for linha in csv.DictReader(f, delimiter="\t"):
                palavra = (linha.get("bare") or "").strip()
                significados = (linha.get("translations_en") or "").strip()
                if not palavra or not significados or (palavra.lower(), classe) in vistos:
                    continue  # sem tradução não serve para o site; repetida na mesma classe, fica a primeira
                vistos.add((palavra.lower(), classe))
                indice = len(verbetes)
                verbetes.append({
                    "palavra": palavra,
                    "acentuada": com_acento(linha.get("accented") or palavra),
                    "classe": classe,
                    "detalhe": detalhe(classe, linha),
                    "significados": significados,
                    "busca": de_busca(palavra),
                })
                formas[de_busca(palavra)].add(indice)
                if colunas is None:  # adjetivos: todas as colunas de declinação, forma curta e comparativos
                    colunas_da_linha = [c for c in linha if c.startswith(("decl_", "short_", "comparative", "superlative"))]
                else:
                    colunas_da_linha = colunas
                for coluna in colunas_da_linha:
                    for forma in (linha.get(coluna) or "").split(","):  # algumas células têm duas formas
                        if forma.strip():
                            formas[de_busca(forma)].add(indice)
    return verbetes, formas


def calcular_posicoes(verbetes: list[dict], formas: dict[str, set[int]], linhas_frequencia) -> None:
    """Preenche verbete["posicao"] (1 = a mais usada) a partir da lista "forma contagem".

    Regra 1: se a forma é a PALAVRA BASE de algum verbete, a contagem é só dele. "уже" ("já") é
    também uma forma flexionada de "уж" ("cobra"), mas quem fala "уже" quase sempre quer dizer "já".
    Regra 2: se ainda sobra mais de um dono (ex.: "знать" é "saber" e "nobreza"), a contagem é
    dividida por igual: não dá para saber qual dos dois apareceu no filme.
    """
    pontos: dict[int, float] = defaultdict(float)
    for linha in linhas_frequencia:
        partes = linha.split()
        if len(partes) != 2 or not partes[1].isdigit():
            continue
        forma = de_busca(partes[0])
        donos = formas.get(forma)
        if not donos:
            continue
        donos = {i for i in donos if verbetes[i]["busca"] == forma} or donos  # regra 1
        for indice in donos:
            pontos[indice] += int(partes[1]) / len(donos)
    ordem = sorted(pontos, key=lambda i: (-pontos[i], PRIORIDADE[verbetes[i]["classe"]], i))
    for posicao, indice in enumerate(ordem, start=1):
        verbetes[indice]["posicao"] = posicao


def resumir(significados: str, sentidos: int = 2) -> str:
    """Os primeiros sentidos: "be able, can; manage" -> "be able, can; manage" (corta nos ';')."""
    return "; ".join(significados.split("; ")[:sentidos])


def top_palavras(verbetes: list[dict], n: int = 1000) -> list[dict]:
    """As n palavras mais usadas, para o catálogo. Homógrafos viram UMA entrada com os dois sentidos.

    Ex.: есть = "eat" (verbo) e "there is" (outro): no catálogo, "eat / there is, there are".
    A posição é a do sentido mais usado; os sentidos vêm do mais usado para o menos usado.
    """
    grupos: dict[str, list[dict]] = defaultdict(list)
    for v in sorted((v for v in verbetes if v.get("posicao")), key=lambda v: v["posicao"]):
        grupos[v["busca"]].append(v)
    lista = []
    for posicao, sentidos in enumerate(list(grupos.values())[:n], start=1):
        primeiro = sentidos[0]
        traducao = " / ".join(resumir(s["significados"]) for s in sentidos)
        if len(traducao) > 200:  # o campo tradução da palavra aceita até 200 caracteres
            traducao = traducao[:197].rsplit(" ", 1)[0] + "..."
        lista.append({
            "posicao": posicao,
            "palavra": primeiro["palavra"],
            "acentuada": primeiro["acentuada"],
            "classe": " / ".join(dict.fromkeys(s["classe"] for s in sentidos)),  # sem repetir
            "traducao": traducao,
        })
    return lista


def gravar_top(verbetes: list[dict], arquivo: Path = ARQUIVO_TOP) -> int:
    """Gera dados/russo/top1000.json (pequeno: vai para o Git e é carregado quando a API sobe)."""
    lista = top_palavras(verbetes)
    arquivo.parent.mkdir(parents=True, exist_ok=True)
    arquivo.write_text(json.dumps(lista, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return len(lista)


def baixar(pasta: Path = PASTA) -> None:
    pasta.mkdir(parents=True, exist_ok=True)
    destinos = {f"{nome}.csv": BASE + f"{nome}.csv" for nome in CLASSES} | {"frequencia.txt": URL_FREQUENCIA}
    for arquivo, url in destinos.items():
        if (pasta / arquivo).exists():
            continue
        print(f"Baixando {url} ...")
        pedido = urllib.request.Request(url, headers={"User-Agent": "LINGUAS (projeto de estudo)"})
        with urllib.request.urlopen(pedido, timeout=120) as resposta:
            (pasta / arquivo).write_bytes(resposta.read())


def ler(pasta: Path = PASTA) -> list[dict]:
    """Extract + Transform: os verbetes prontos, com a posição de frequência (None se nunca apareceu)."""
    verbetes, formas = ler_arquivos(pasta)
    with open(pasta / "frequencia.txt", encoding="utf-8") as f:
        calcular_posicoes(verbetes, formas, f)
    return verbetes


def carregar(conn: psycopg.Connection, verbetes: list[dict]) -> int:
    """Troca o conteúdo da tabela pelo dos verbetes. Tudo ou nada: se falhar, o dicionário antigo fica."""
    colunas = ("palavra", "acentuada", "classe", "detalhe", "significados", "busca", "posicao")
    with conn.transaction():
        with conn.cursor() as cur:
            cur.execute("TRUNCATE dicionario_ru RESTART IDENTITY")
            with cur.copy(f"COPY dicionario_ru ({', '.join(colunas)}) FROM STDIN") as copia:
                for v in verbetes:
                    copia.write_row(tuple(v.get(c) for c in colunas))
    return len(verbetes)


if __name__ == "__main__":
    from api.db import conectar, criar_tabelas
    from api.main import URL_PADRAO

    url = os.environ.get("DATABASE_URL", URL_PADRAO)
    baixar()
    inicio = time.perf_counter()
    verbetes = ler()
    com_posicao = sum(1 for v in verbetes if v.get("posicao"))
    print(f"Lidos {len(verbetes)} verbetes ({com_posicao} com frequência) em {time.perf_counter() - inicio:.1f}s")

    criar_tabelas(url)
    inicio = time.perf_counter()
    with conectar(url) as conn:
        carregar(conn, verbetes)
    print(f"Gravados no banco em {time.perf_counter() - inicio:.1f}s")
    print(f"Catálogo: {gravar_top(verbetes)} palavras em {ARQUIVO_TOP}")
