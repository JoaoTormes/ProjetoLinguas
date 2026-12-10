"""Regras do streak (mesmas do web/streak.js e do docs/escopo.md).

Funções puras: recebem datas e devolvem números, sem banco e sem web.
O tipo date guarda só ano, mês e dia (sem hora nem fuso), então não existe
a armadilha do UTC que o JavaScript tinha.
"""

from datetime import date, timedelta

UM_DIA = timedelta(days=1)


def calcular_streak(dias: set[date], hoje: date) -> dict:
    """Devolve {"atual", "recorde", "total"} a partir dos dias estudados."""
    # Regra 4: dias depois de hoje não contam.
    passados = {d for d in dias if d <= hoje}

    # Regras 2 e 3: conta para trás a partir de hoje.
    # Se hoje ainda está vazio, começa por ontem (o streak não zera antes da meia-noite).
    atual = 0
    dia = hoje if hoje in passados else hoje - UM_DIA
    while dia in passados:
        atual += 1
        dia -= UM_DIA

    # Recorde: maior sequência de dias seguidos no histórico.
    recorde = 0
    sequencia = 0
    anterior = None
    for d in sorted(passados):
        if anterior is not None and d - anterior == UM_DIA:
            sequencia += 1
        else:
            sequencia = 1
        recorde = max(recorde, sequencia)
        anterior = d

    return {"atual": atual, "recorde": recorde, "total": len(passados)}
