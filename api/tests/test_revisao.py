"""Testes do SM-2 (funções puras: sem banco)."""

from datetime import date

from api.revisao import BOM, DIFICIL, ERREI, FACIL, FACILIDADE_MINIMA, agendar, prever

HOJE = date(2027, 1, 10)


def responder(notas: list[int]) -> dict:
    """Começa numa palavra nova e aplica as respostas em sequência."""
    estado = {"repeticoes": 0, "intervalo": 0, "facilidade": 2.5}
    for nota in notas:
        estado = agendar(estado["repeticoes"], estado["intervalo"], estado["facilidade"], nota, HOJE)
    return estado


def test_acertando_sempre_o_intervalo_cresce_1_6_15():
    assert [responder([BOM] * n)["intervalo"] for n in (1, 2, 3, 4)] == [1, 6, 15, 38]
    assert responder([BOM])["proxima_revisao"] == date(2027, 1, 11)  # amanhã


def test_bom_nao_muda_a_facilidade():
    assert responder([BOM] * 5)["facilidade"] == 2.5


def test_errar_recomeca_e_volta_amanha():
    estado = responder([BOM, BOM, BOM, ERREI])
    assert (estado["repeticoes"], estado["intervalo"]) == (0, 1)
    assert estado["facilidade"] == 2.18  # 2,5 - 0,32
    # Depois do erro, acertar de novo recomeça a escada: 1 dia, 6 dias...
    assert responder([BOM, BOM, BOM, ERREI, BOM, BOM])["intervalo"] == 6


def test_facilidade_nunca_fica_abaixo_do_minimo():
    assert responder([ERREI] * 20)["facilidade"] == FACILIDADE_MINIMA


def test_facil_alonga_e_dificil_encurta():
    assert responder([FACIL])["intervalo"] == 2  # palavra nova: 1 dia + 1
    assert responder([BOM, FACIL])["intervalo"] == 8  # 6 x 1,3
    assert responder([BOM, DIFICIL])["intervalo"] == 5  # 6 x 0,8
    assert responder([FACIL])["facilidade"] == 2.6
    assert responder([DIFICIL])["facilidade"] == 2.36


def test_prever_mostra_o_efeito_de_cada_botao():
    assert prever(0, 0, 2.5) == {ERREI: 1, DIFICIL: 1, BOM: 1, FACIL: 2}
    assert prever(2, 6, 2.5) == {ERREI: 1, DIFICIL: 12, BOM: 15, FACIL: 20}
