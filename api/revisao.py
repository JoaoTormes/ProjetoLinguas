"""Revisão espaçada: o algoritmo SM-2 (o mesmo que deu origem ao Anki), em funções puras.

Cada palavra guarda três números:
- repeticoes: quantas vezes SEGUIDAS você acertou;
- intervalo: daqui a quantos dias ela volta;
- facilidade: o quanto ela é fácil PARA VOCÊ (começa em 2,5; nunca fica abaixo de 1,3).

Depois de cada revisão você dá uma nota, e:
- errou: repeticoes volta a 0 e a palavra volta amanhã;
- acertou: o intervalo cresce 1 dia -> 6 dias -> 6 x facilidade (~15) -> ~38 -> ...
- a facilidade sobe um pouco se foi fácil e desce se foi difícil.

Uma diferença do SM-2 original (veja agendar): "Difícil" e "Fácil" também mexem no intervalo na hora.
"""

from datetime import date, timedelta

# Os 4 botões do site -> a nota "q" do SM-2 original (escala de 0 a 5; abaixo de 3 é erro).
ERREI, DIFICIL, BOM, FACIL = 0, 1, 2, 3
QUALIDADE = {ERREI: 2, DIFICIL: 3, BOM: 4, FACIL: 5}
FACILIDADE_INICIAL = 2.5
FACILIDADE_MINIMA = 1.3


def agendar(repeticoes: int, intervalo: int, facilidade: float, nota: int, hoje: date) -> dict:
    """Aplica uma resposta e devolve o novo estado da palavra, com a data da próxima revisão."""
    q = QUALIDADE[nota]
    if q < 3:  # errou: recomeça do zero
        repeticoes, intervalo = 0, 1
    else:
        repeticoes += 1
        if repeticoes == 1:
            intervalo = 1
        elif repeticoes == 2:
            intervalo = 6
        else:
            intervalo = round(intervalo * facilidade)
        # Ajuste do Anki: no SM-2 puro, numa palavra nova os 4 botões dariam "amanhã".
        # Aqui "Difícil" encurta 20% e "Fácil" alonga 30% (pelo menos 1 dia a mais).
        if nota == DIFICIL:
            intervalo = max(1, round(intervalo * 0.8))
        elif nota == FACIL:
            intervalo = max(intervalo + 1, round(intervalo * 1.3))
    # Fórmula do SM-2: q = 5 soma 0,1; q = 4 não muda; q = 3 tira 0,14; q = 2 tira 0,32.
    facilidade = max(FACILIDADE_MINIMA, facilidade + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    return {
        "repeticoes": repeticoes,
        "intervalo": intervalo,
        "facilidade": round(facilidade, 2),
        "proxima_revisao": hoje + timedelta(days=intervalo),
    }


def prever(repeticoes: int, intervalo: int, facilidade: float) -> dict[int, int]:
    """Para os botões mostrarem o efeito: nota -> daqui a quantos dias a palavra volta."""
    hoje = date.today()
    return {nota: agendar(repeticoes, intervalo, facilidade, nota, hoje)["intervalo"] for nota in QUALIDADE}
