from datetime import date

from api.metas import progresso, semana_de


def test_semana_de_uma_quinta():
    assert semana_de(date(2026, 12, 10)) == (date(2026, 12, 7), date(2026, 12, 13))


def test_segunda_e_domingo_ficam_na_propria_semana():
    assert semana_de(date(2026, 12, 7))[0] == date(2026, 12, 7)
    assert semana_de(date(2026, 12, 13))[0] == date(2026, 12, 7)


def test_semana_que_atravessa_o_ano():
    assert semana_de(date(2027, 1, 1)) == (date(2026, 12, 28), date(2027, 1, 3))


def test_progresso():
    assert progresso(5, 20) == 25
    assert progresso(30, 20) == 100  # passou da meta: barra cheia
    assert progresso(3, 0) == 0      # sem meta
