"""Curso A1 (francês e russo): os planos de estudo em Markdown viram JSON para o site.

- Extract: lê docs/planos/plano-frances-a1.md, plano-russo-a1.md e pronuncia-francesa.md
  (escritos à mão, para estudar no Claude Projects).
- Transform: cada parte do Markdown (tabela do roteiro, diálogos em citação ">", tabelas de
  vocabulário, exercícios com <details>) vira uma estrutura com campos fixos. O texto de cada
  campo continua com a marcação simples do Markdown (*itálico*, **negrito**): o site a desenha.
- Load: grava dados/frances/curso-a1.json e dados/russo/curso-a1.json (vão para o Git).
  Diferente dos catálogos, o curso não vai para uma tabela: é texto fixo, a API só lê o JSON.

Editou um plano? Rode de novo, com a pasta ProjetoLinguas aberta no terminal:
    python -m api.curso
"""

import json
import re
from functools import cache
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field

RAIZ = Path(__file__).resolve().parent.parent
PLANOS = RAIZ / "docs" / "planos"
ACENTO = "\u0301"  # o traço do acento tônico do russo (combinante: vai depois da vogal)

Lingua = Literal["frances", "russo"]
FONTES = {
    "frances": {"plano": "plano-frances-a1.md", "pronuncia": "pronuncia-francesa.md"},
    "russo": {"plano": "plano-russo-a1.md", "pronuncia": None},
}
SAIDA = {"frances": RAIZ / "dados" / "frances" / "curso-a1.json", "russo": RAIZ / "dados" / "russo" / "curso-a1.json"}
# Quem fala no diálogo e é "você" (o aluno): ganha outra cor no site.
VOCE = ("Vous", "Вы")
GENERO = {"m": "masculino", "f": "feminino", "n": "neutro", "pl": "só plural", "m/f": "masculino ou feminino"}


# ---------- Formato do JSON (o pydantic confere tudo ao ler) ----------

class Dia(BaseModel):
    dia: int = Field(ge=1, le=28)
    conteudo: str
    pratica: str


class Semana(BaseModel):
    numero: int = Field(ge=1, le=4)
    titulo: str
    dias: list[Dia]


class DiaCurto(BaseModel):
    dia: int
    foco: str


class Roteiro(BaseModel):
    intro: str
    semanas: list[Semana] = Field(min_length=4, max_length=4)
    curto_intro: str
    curto: list[DiaCurto]


class Fala(BaseModel):
    quem: str
    voce: bool
    texto: str
    som: str = ""
    traducao: str


class Dialogo(BaseModel):
    numero: int
    titulo: str
    semana: int
    falas: list[Fala] = Field(min_length=2)
    nota: str = ""


class Frase(BaseModel):
    texto: str
    som: str = ""
    traducao: str


class Socorro(BaseModel):
    frases: list[Frase] = Field(min_length=1)
    nota: str = ""


class PalavraCurso(BaseModel):
    termo: str = Field(min_length=1, max_length=80)  # como vai para o vocabulário (russo: sem acento)
    exibir: str = ""  # russo: com o acento tônico (здра́вствуйте); vazio = igual ao termo
    traducao: str = Field(min_length=1, max_length=200)
    nota: str = Field("", max_length=500)  # vai para o campo "pronúncia ou nota"


class Tema(BaseModel):
    tema: str
    nota: str = ""
    palavras: list[PalavraCurso] = Field(min_length=1)


class FalsoAmigo(BaseModel):
    termo: str
    parece: str
    significa: str
    certa: str


class FalsosAmigos(BaseModel):
    itens: list[FalsoAmigo] = Field(min_length=1)
    nota: str = ""


class Questao(BaseModel):
    numero: int
    pergunta: str
    resposta: str


class Exercicios(BaseModel):
    dia: int = Field(ge=1, le=28)  # um bloco de questões por dia do roteiro
    questoes: list[Questao] = Field(min_length=1)


class Bloco(BaseModel):
    tipo: Literal["texto", "lista", "tabela"]
    texto: str = ""
    itens: list[str] = []
    colunas: list[str] = []
    linhas: list[list[str]] = []


class Subsecao(BaseModel):
    titulo: str
    blocos: list[Bloco]


class Secao(BaseModel):
    titulo: str
    blocos: list[Bloco] = []  # o que vem antes da primeira subseção
    subsecoes: list[Subsecao] = []


class Pronuncia(BaseModel):
    titulo: str
    intro: list[Bloco]
    secoes: list[Secao]


class Curso(BaseModel):
    lingua: Lingua
    titulo: str
    roteiro: Roteiro
    dialogos: list[Dialogo] = Field(min_length=1)
    socorro: Socorro
    vocabulario: list[Tema] = Field(min_length=1)
    falsos_amigos: FalsosAmigos
    exercicios: list[Exercicios] = Field(min_length=1)
    pronuncia: Pronuncia | None = None


# ---------- Peças do Markdown ----------

def secoes(linhas: list[str], nivel: int) -> list[tuple[str, list[str]]]:
    """Corta nos títulos de um nível ("## " = 2). O que vem antes do primeiro título fica com título ""."""
    marca = "#" * nivel + " "
    partes: list[tuple[str, list[str]]] = [("", [])]
    for linha in linhas:
        if linha.startswith(marca):
            partes.append((linha[len(marca):].strip(), []))
        else:
            partes[-1][1].append(linha)
    return partes


def achar(partes: list[tuple[str, list[str]]], comeco: str) -> list[str]:
    """As linhas da seção cujo título (sem o número "4. ") começa com o texto pedido."""
    for titulo, linhas in partes:
        if re.sub(r"^\d+\.\s*", "", titulo).startswith(comeco):
            return linhas
    raise ValueError(f"Seção '{comeco}' não encontrada no plano.")


def celulas(linha: str) -> list[str]:
    """'| a | b |' -> ['a', 'b']"""
    return [c.strip() for c in linha.strip().strip("|").split("|")]


def eh_separador(linha: str) -> bool:
    return bool(re.fullmatch(r"\|?(\s*:?-{3,}:?\s*\|)+\s*:?-*:?\s*\|?", linha.strip()))


def blocos(linhas: list[str]) -> list[dict]:
    """Texto genérico -> blocos: parágrafo, lista ("- " ou "1. ") ou tabela. Ignora "---" e citações."""
    resultado: list[dict] = []
    i = 0
    while i < len(linhas):
        linha = linhas[i].rstrip()
        if not linha.strip() or linha.strip() == "---" or linha.startswith(">") or linha.startswith("<"):
            i += 1
        elif linha.startswith("|"):
            tabela = []
            while i < len(linhas) and linhas[i].startswith("|"):
                tabela.append(linhas[i])
                i += 1
            linhas_tabela = [celulas(t) for t in tabela if not eh_separador(t)]
            resultado.append({"tipo": "tabela", "colunas": linhas_tabela[0], "linhas": linhas_tabela[1:]})
        elif re.match(r"^(- |\d+\. )", linha):
            itens = []
            while i < len(linhas) and re.match(r"^(- |\d+\. )", linhas[i]):
                itens.append(re.sub(r"^(- |\d+\. )", "", linhas[i]).strip())
                i += 1
            resultado.append({"tipo": "lista", "itens": itens})
        else:
            paragrafo = []
            while i < len(linhas) and linhas[i].strip() and not re.match(r"^(\||- |\d+\. |>|<|---)", linhas[i]):
                paragrafo.append(linhas[i].strip())
                i += 1
            resultado.append({"tipo": "texto", "texto": " ".join(paragrafo)})
    return resultado


def textos(linhas: list[str]) -> str:
    """Só os parágrafos (sem tabelas, listas e citações), juntos: vira a "nota" de uma parte."""
    return " ".join(b["texto"] for b in blocos(linhas) if b["tipo"] == "texto")


def primeira_tabela(linhas: list[str]) -> tuple[list[str], list[list[str]]]:
    for b in blocos(linhas):
        if b["tipo"] == "tabela":
            return b["colunas"], b["linhas"]
    raise ValueError("Tabela não encontrada.")


def sem_negrito(texto: str) -> str:
    return texto.replace("**", "").strip()


def sem_aspas(texto: str) -> str:
    return texto.strip().strip('"').strip()


def sem_acento(texto: str) -> str:
    return texto.replace(ACENTO, "")


# ---------- Cada parte do plano ----------

def ler_roteiro(linhas: list[str]) -> dict:
    partes = secoes(linhas, 3)
    semanas = []
    for titulo, corpo in partes:
        achado = re.match(r"Semana (\d+): (.+)", titulo)
        if achado:
            _, tabela = primeira_tabela(corpo)
            dias = [{"dia": int(d), "conteudo": c, "pratica": p} for d, c, p in tabela]
            semanas.append({"numero": int(achado[1]), "titulo": achado[2], "dias": dias})
    curto = achar(partes, "Se você só tem")
    _, tabela = primeira_tabela(curto)
    return {
        "intro": textos(partes[0][1]),
        "semanas": semanas,
        "curto_intro": textos(curto),
        "curto": [{"dia": int(d), "foco": f} for d, f in tabela],
    }


def ler_dialogo(titulo: str, corpo: list[str]) -> dict:
    achado = re.match(r"Diálogo (\d+): (.+?) \(semana (\d+)\)", titulo)
    if not achado:
        raise ValueError(f"Título de diálogo fora do padrão: {titulo}")
    # A citação: "> **Quem :** fala", depois o som entre aspas (opcional) e a *tradução*.
    # Uma linha ">" vazia separa uma fala da outra.
    grupos: list[list[str]] = [[]]
    for linha in corpo:
        if not linha.startswith(">"):
            continue
        conteudo = linha[1:].strip()
        if conteudo:
            grupos[-1].append(conteudo)
        elif grupos[-1]:
            grupos.append([])
    falas = []
    for grupo in (g for g in grupos if g):
        cabeca = re.match(r"\*\*(.+?)\s*:\*\*\s*(.+)", grupo[0])
        if not cabeca:
            raise ValueError(f"Fala sem '**Quem:**' no diálogo {achado[1]}: {grupo[0]}")
        fala = {"quem": cabeca[1].strip(), "voce": cabeca[1].startswith(VOCE), "texto": cabeca[2].strip(),
                "som": "", "traducao": ""}
        for extra in grupo[1:]:
            if extra.startswith('"'):
                fala["som"] = sem_aspas(extra)
            elif extra.startswith("*"):
                fala["traducao"] = extra.strip("*").strip()
        falas.append(fala)
    return {"numero": int(achado[1]), "titulo": achado[2], "semana": int(achado[3]), "falas": falas,
            "nota": textos([l for l in corpo if not l.startswith(">")])}


def ler_socorro(corpo: list[str]) -> dict:
    colunas, tabela = primeira_tabela(corpo)
    tem_som = len(colunas) == 3  # russo: | Russo | Som | Português |
    frases = [{"texto": sem_negrito(l[0]), "som": sem_aspas(l[1]) if tem_som else "", "traducao": l[-1]} for l in tabela]
    return {"frases": frases, "nota": textos(corpo)}


def palavra(celula: str, traducao: str, som: str, lingua: str) -> dict:
    """'**ма́ма, мать** (f)' -> termo 'мама, мать', exibir 'ма́ма, мать', nota 'ма́ма, мать · feminino'."""
    texto = sem_negrito(celula)
    generos = re.findall(r"\((m/f|m|f|n|pl)\)", texto)
    texto = re.sub(r"\s*\((m/f|m|f|n|pl)\)", "", texto).strip()
    genero = GENERO[generos[0]] if generos else ""
    if lingua == "russo":
        partes = [texto, f'"{som}"' if som else "", genero]
        return {"termo": sem_acento(texto), "exibir": texto, "traducao": traducao,
                "nota": " · ".join(p for p in partes if p)}
    return {"termo": texto, "exibir": "", "traducao": traducao, "nota": genero}


def ler_vocabulario(linhas: list[str], lingua: str) -> list[dict]:
    temas = []
    vistos: set[str] = set()  # a mesma palavra em dois temas fica só no primeiro
    for titulo, corpo in secoes(linhas, 3)[1:]:
        colunas, tabela = primeira_tabela(corpo)
        pares = []
        for linha in tabela:
            if len(colunas) == 3:  # | Russo | Som | Português |
                pares.append((linha[0], linha[2], sem_aspas(linha[1])))
            else:  # | Francês | Português | Francês | Português |: duas palavras por linha
                pares += [(linha[c], linha[c + 1], "") for c in range(0, len(linha) - 1, 2) if linha[c]]
        palavras = []
        for celula, traducao, som in pares:
            p = palavra(celula, traducao, som, lingua)
            if p["termo"].lower() not in vistos:
                vistos.add(p["termo"].lower())
                palavras.append(p)
        temas.append({"tema": titulo, "nota": textos(corpo), "palavras": palavras})
    return temas


def ler_falsos_amigos(linhas: list[str]) -> dict:
    _, tabela = primeira_tabela(linhas)
    itens = [{"termo": sem_negrito(t), "parece": p, "significa": s, "certa": c} for t, p, s, c in tabela]
    return {"itens": itens, "nota": textos(linhas)}


def ler_exercicios(linhas: list[str]) -> list[dict]:
    """Cada "### Dia N" tem a lista de perguntas e, dentro do <details>, a lista de respostas na mesma ordem."""
    dias = []
    for titulo, corpo in secoes(linhas, 3)[1:]:
        corte = next(i for i, l in enumerate(corpo) if l.startswith("<details"))
        perguntas = next(b["itens"] for b in blocos(corpo[:corte]) if b["tipo"] == "lista")
        respostas = next(b["itens"] for b in blocos(corpo[corte:]) if b["tipo"] == "lista")
        if len(perguntas) != len(respostas):
            raise ValueError(f"{titulo}: {len(perguntas)} perguntas e {len(respostas)} respostas.")
        dias.append({
            "dia": int(re.search(r"\d+", titulo)[0]),
            "questoes": [{"numero": n, "pergunta": p, "resposta": r}
                         for n, (p, r) in enumerate(zip(perguntas, respostas), start=1)],
        })
    return dias


def ler_pronuncia(texto: str) -> dict:
    linhas = texto.splitlines()
    titulo = linhas[0].lstrip("# ").strip()
    partes = secoes(linhas[1:], 2)
    resultado = []
    for nome, corpo in partes[1:]:
        sub = secoes(corpo, 3)
        resultado.append({
            "titulo": re.sub(r"^\d+\.\s*", "", nome),
            "blocos": blocos(sub[0][1]),
            "subsecoes": [{"titulo": t, "blocos": blocos(c)} for t, c in sub[1:]],
        })
    return {"titulo": titulo, "intro": blocos(partes[0][1]), "secoes": resultado}


def montar(lingua: Lingua) -> dict:
    """Extract + Transform de uma língua: o curso inteiro, já validado."""
    fontes = FONTES[lingua]
    texto = (PLANOS / fontes["plano"]).read_text(encoding="utf-8")
    linhas = texto.splitlines()
    partes = secoes(linhas, 2)
    dialogos_md = secoes(achar(partes, "Diálogos"), 3)
    curso = {
        "lingua": lingua,
        "titulo": linhas[0].lstrip("# ").strip(),
        "roteiro": ler_roteiro(achar(partes, "Roteiro")),
        "dialogos": [ler_dialogo(t, c) for t, c in dialogos_md if t.startswith("Diálogo")],
        "socorro": ler_socorro(achar(dialogos_md, "Frases de socorro")),
        "vocabulario": ler_vocabulario(achar(partes, "Vocabulário"), lingua),
        "falsos_amigos": ler_falsos_amigos(achar(partes, "Falsos amigos")),
        "exercicios": ler_exercicios(achar(partes, "Exercícios")),
        "pronuncia": None,
    }
    if fontes["pronuncia"]:
        curso["pronuncia"] = ler_pronuncia((PLANOS / fontes["pronuncia"]).read_text(encoding="utf-8"))
    return Curso.model_validate(curso).model_dump()


def gravar(lingua: Lingua) -> dict:
    curso = montar(lingua)
    SAIDA[lingua].parent.mkdir(parents=True, exist_ok=True)
    SAIDA[lingua].write_text(json.dumps(curso, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return curso


@cache  # o arquivo não muda com a API no ar: lê uma vez só
def ler(lingua: Lingua) -> dict:
    """O que a API devolve: o JSON gravado, conferido de novo pelo pydantic."""
    return Curso.model_validate_json(SAIDA[lingua].read_text(encoding="utf-8")).model_dump()


if __name__ == "__main__":
    for lingua in FONTES:
        c = gravar(lingua)
        palavras = sum(len(t["palavras"]) for t in c["vocabulario"])
        questoes = sum(len(e["questoes"]) for e in c["exercicios"])
        dias = sum(len(s["dias"]) for s in c["roteiro"]["semanas"])
        print(f"{lingua}: {dias} dias, {len(c['dialogos'])} diálogos, {len(c['socorro']['frases'])} frases de socorro, "
              f"{palavras} palavras em {len(c['vocabulario'])} temas, {len(c['falsos_amigos']['itens'])} falsos amigos, "
              f"{questoes} exercícios" + (", guia de pronúncia" if c["pronuncia"] else ""))
        print(f"  -> {SAIDA[lingua].relative_to(RAIZ)}")
