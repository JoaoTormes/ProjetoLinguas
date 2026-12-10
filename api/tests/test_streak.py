from datetime import date, timedelta

from api.streak import calcular_streak

HOJE = date(2026, 12, 10)  # data fixa: o teste dá o mesmo resultado em qualquer dia


def dias_do_padrao(padrao: str) -> set[date]:
    """Converte "X . X" em datas. O último símbolo é HOJE, os anteriores vêm antes."""
    marcas = padrao.split()
    return {
        HOJE - timedelta(days=len(marcas) - 1 - i)
        for i, marca in enumerate(marcas)
        if marca == "X"
    }


# Os 4 exemplos do docs/escopo.md
def test_dia_vazio_no_meio_quebra_o_streak():
    assert calcular_streak(dias_do_padrao("X . X"), HOJE)["atual"] == 1


def test_tres_dias_seguidos_ate_hoje():
    assert calcular_streak(dias_do_padrao("X X X"), HOJE)["atual"] == 3


def test_hoje_vazio_nao_zera():
    assert calcular_streak(dias_do_padrao("X X ."), HOJE)["atual"] == 2


def test_ontem_e_hoje_vazios_zeram():
    assert calcular_streak(dias_do_padrao("X . ."), HOJE)["atual"] == 0


def test_sem_nenhum_dia():
    assert calcular_streak(set(), HOJE) == {"atual": 0, "recorde": 0, "total": 0}


def test_recorde_maior_que_o_atual():
    resultado = calcular_streak(dias_do_padrao("X X X X . X"), HOJE)
    assert resultado == {"atual": 1, "recorde": 4, "total": 5}


def test_dias_futuros_sao_ignorados():
    dias = dias_do_padrao("X X") | {HOJE + timedelta(days=1)}
    assert calcular_streak(dias, HOJE) == {"atual": 2, "recorde": 2, "total": 2}


def test_streak_atravessa_a_virada_do_ano():
    ano_novo = date(2027, 1, 1)
    dias = {date(2026, 12, 30), date(2026, 12, 31), ano_novo}
    assert calcular_streak(dias, ano_novo)["atual"] == 3
