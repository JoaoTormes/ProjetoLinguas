"""Testes do ETL do Curso A1 (Markdown -> JSON). Não precisam do banco."""

import json

import pytest

from api import curso


def test_celulas_e_separador():
    assert curso.celulas("| a | **b** |  c |") == ["a", "**b**", "c"]
    assert curso.eh_separador("|---|---|")
    assert not curso.eh_separador("| 1 | Vogais |")


def test_blocos_separa_paragrafo_lista_e_tabela():
    linhas = ["Primeira linha", "continua aqui.", "", "- um", "- dois", "", "| A | B |", "|---|---|", "| 1 | 2 |", "---"]
    assert curso.blocos(linhas) == [
        {"tipo": "texto", "texto": "Primeira linha continua aqui."},
        {"tipo": "lista", "itens": ["um", "dois"]},
        {"tipo": "tabela", "colunas": ["A", "B"], "linhas": [["1", "2"]]},
    ]


def test_dialogo_com_som_e_traducao():
    corpo = [
        "> **А́нна:** Приве́т!",
        '> "pri-VIÉT!"',
        "> *Oi!*",
        ">",
        "> **Вы:** Приве́т!",
        "> *Oi!*",
        "",
        "Nota depois do diálogo.",
    ]
    d = curso.ler_dialogo("Diálogo 9: teste (semana 2)", corpo)
    assert (d["numero"], d["titulo"], d["semana"], d["nota"]) == (9, "teste", 2, "Nota depois do diálogo.")
    assert d["falas"][0] == {"quem": "А́нна", "voce": False, "texto": "Приве́т!", "som": "pri-VIÉT!", "traducao": "Oi!"}
    assert d["falas"][1]["voce"] is True and d["falas"][1]["som"] == ""


def test_fala_em_frances_com_espaco_antes_dos_dois_pontos():
    d = curso.ler_dialogo("Diálogo 1: oi (semana 1)", ["> **Vous (à la gare) :** Bonjour.", "> *Olá.*", ">", "> **Léa :** Salut.", "> *Oi.*"])
    assert d["falas"][0]["quem"] == "Vous (à la gare)" and d["falas"][0]["voce"] is True
    assert d["falas"][1]["quem"] == "Léa"


def test_titulo_de_dialogo_fora_do_padrao_avisa():
    with pytest.raises(ValueError):
        curso.ler_dialogo("Conversa no café", ["> **A:** oi", "> *oi*"])


def test_palavra_russa_tira_acento_e_guarda_genero_na_nota():
    p = curso.palavra("**ма́ма, мать** (f)", "a mãe", "", "russo")
    assert p == {"termo": "мама, мать", "exibir": "ма́ма, мать", "traducao": "a mãe", "nota": "ма́ма, мать · feminino"}
    com_som = curso.palavra("**приве́т**", "oi", "pri-VIÉT", "russo")
    assert com_som["nota"] == 'приве́т · "pri-VIÉT"'


def test_palavra_francesa_mantem_o_artigo():
    assert curso.palavra("l'enfant (m/f)", "a criança", "", "frances") == {
        "termo": "l'enfant", "exibir": "", "traducao": "a criança", "nota": "masculino ou feminino"}
    # "(e)" é a terminação do feminino, não marca de gênero
    assert curso.palavra("désolé(e)", "sinto muito", "", "frances")["termo"] == "désolé(e)"


def test_vocabulario_em_duas_colunas_e_sem_repetir():
    linhas = [
        "### Tema A", "| Francês | Português | Francês | Português |", "|---|---|---|---|",
        "| oui | sim | non | não |", "| merci | obrigado | | |",
        "### Tema B", "| Francês | Português | Francês | Português |", "|---|---|---|---|", "| Oui | sim | bon | bom |",
    ]
    temas = curso.ler_vocabulario(linhas, "frances")
    assert [p["termo"] for p in temas[0]["palavras"]] == ["oui", "non", "merci"]
    assert [p["termo"] for p in temas[1]["palavras"]] == ["bon"]  # "Oui" já estava no tema A


@pytest.mark.parametrize("lingua", ["frances", "russo"])
def test_plano_completo(lingua):
    c = curso.montar(lingua)  # montar já valida tudo com o pydantic (tamanhos, dias de 1 a 28...)
    dias = [d["dia"] for s in c["roteiro"]["semanas"] for d in s["dias"]]
    assert dias == list(range(1, 29))
    assert [d["numero"] for d in c["dialogos"]] == [1, 2, 3, 4]
    assert all(f["traducao"] for d in c["dialogos"] for f in d["falas"])
    assert [e["dia"] for e in c["exercicios"]] == list(range(1, 29))  # um bloco por dia do roteiro
    assert all(len(e["questoes"]) == 15 for e in c["exercicios"])
    assert len(c["vocabulario"]) == 10
    termos = [p["termo"].lower() for t in c["vocabulario"] for p in t["palavras"]]
    assert len(termos) == len(set(termos)) > 250
    assert (c["pronuncia"] is not None) == (lingua == "frances")


@pytest.mark.parametrize("lingua", ["frances", "russo"])
def test_json_do_git_esta_atualizado(lingua):
    """Mudou o Markdown e esqueceu de rodar `python -m api.curso`? Este teste avisa."""
    gravado = json.loads(curso.SAIDA[lingua].read_text(encoding="utf-8"))
    assert gravado == curso.montar(lingua), "Rode: python -m api.curso"
