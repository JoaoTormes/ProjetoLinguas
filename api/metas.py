"""Regras da meta semanal de palavras (funções puras, sem banco e sem web)."""

from datetime import date, timedelta


def semana_de(dia: date) -> tuple[date, date]:
    """Devolve (segunda, domingo) da semana que contém o dia."""
    segunda = dia - timedelta(days=dia.weekday())  # weekday(): segunda = 0 ... domingo = 6
    return segunda, segunda + timedelta(days=6)


def progresso(feitas: int, meta: int) -> int:
    """Porcentagem da meta (0 a 100). Sem meta (0), devolve 0."""
    if meta <= 0:
        return 0
    return min(100, round(feitas * 100 / meta))
