"""Catálogo do HSK: um pequeno ETL (Extract, Transform, Load).

- Extract: lê o arquivo bruto em dados/hsk/ (formato do projeto complete-hsk-vocabulary).
- Transform: para cada palavra, escolhe UMA leitura (pinyin) e UMA tradução curta.
- Load: grava na tabela hsk. Pode rodar quantas vezes quiser sem duplicar (idempotente).

Para revisar o resultado sem gravar nada:  python -m api.hsk
"""

import json
import re
from pathlib import Path

import psycopg

PASTA = Path(__file__).resolve().parent.parent / "dados" / "hsk"
ARQUIVOS = {1: "hsk20-nivel1.json", 2: "hsk20-nivel2.json"}  # nível -> arquivo (os próximos níveis entram aqui)

# Significados que quase nunca são o uso do HSK (sobrenome, variante antiga, abreviação...).
SIGNIFICADO_RUIM = re.compile(r"^(surname|variant of|old variant|used in|see |\(archaic|\(old\)|abbr\. for)", re.I)

# Correções manuais: a regra automática pegou a leitura ou o sentido errado nestes casos
# (revisados um a um contra o uso no HSK 1 e no HSK 2; os dois níveis não repetem palavra). Pode trocar só o pinyin, só a tradução ou os dois.
CORRECOES = {
    # leitura errada (a fonte lista várias e a regra escolheu a rara)
    "了": {"pinyin": "le", "traducao": "(particle: completed action or change of state)"},
    "吗": {"pinyin": "ma", "traducao": "(question particle for yes/no questions)"},
    "没": {"pinyin": "méi", "traducao": "not; to not have"},
    # sentido errado (o primeiro significado do dicionário não é o do HSK 1)
    "年": {"traducao": "year"},
    "里": {"traducao": "inside; in"},
    "回": {"traducao": "to return; to go back"},
    "本": {"traducao": "(classifier for books)"},
    "点": {"traducao": "o'clock; a little; point"},
    "多少": {"traducao": "how many; how much"},
    "和": {"traducao": "and; with"},
    "几": {"traducao": "how many; a few"},
    "家": {"traducao": "home; family"},
    "叫": {"traducao": "to be called; to call"},
    "块": {"traducao": "(classifier for money: yuan); piece"},
    "热": {"traducao": "hot"},
    "钱": {"traducao": "money"},
    "请": {"traducao": "please; to invite"},
    "日": {"traducao": "day; date"},
    "月": {"traducao": "month; moon"},
    "太": {"traducao": "too (much); very"},
    "同学": {"traducao": "classmate"},
    "先生": {"traducao": "Mr.; sir; husband"},
    "字": {"traducao": "character; word"},
    "在": {"traducao": "at; in; to be (located)"},
    "呢": {"traducao": "(particle: and you?; ongoing action)"},
    "怎么样": {"traducao": "how about it?; how is it?"},
    "哪": {"traducao": "which"},
    "他": {"traducao": "he; him"},
    "些": {"traducao": "some; a few"},
    "喂": {"traducao": "hello (on the phone); hey"},
    "前面": {"traducao": "in front; ahead"},
    "个": {"traducao": "(general classifier)"},
    "是": {"traducao": "to be"},
    "想": {"traducao": "to think; to want"},
    "认识": {"traducao": "to know (someone); to meet"},
    # ---------- HSK 2 ----------
    # leitura errada
    "得": {"pinyin": "de", "traducao": "(particle linking a verb to its complement: 跑得快 = runs fast)"},
    "长": {"pinyin": "cháng", "traducao": "long"},
    "着": {"pinyin": "zhe", "traducao": "(particle: ongoing state)"},
    "为": {"pinyin": "wèi", "traducao": "for; because of"},
    "告诉": {"pinyin": "gàosu", "traducao": "to tell"},
    "妻子": {"pinyin": "qīzi", "traducao": "wife"},
    # sentido errado
    "别": {"traducao": "don't; other"},
    "次": {"traducao": "(classifier for times: 一次 = once)"},
    "给": {"traducao": "to give; for"},
    "还": {"traducao": "still; also"},
    "号": {"traducao": "day of the month; number"},
    "件": {"traducao": "(classifier for clothes and matters)"},
    "进": {"traducao": "to enter; to come in"},
    "就": {"traducao": "right away; just; then"},
    "可能": {"traducao": "maybe; possible"},
    "课": {"traducao": "class; lesson"},
    "快": {"traducao": "fast; quick"},
    "离": {"traducao": "away from (distance)"},
    "旅游": {"traducao": "to travel; tourism"},
    "门": {"traducao": "door; gate"},
    "男人": {"traducao": "man"},
    "晴": {"traducao": "sunny; clear (weather)"},
    "让": {"traducao": "to let; to ask (someone to do)"},
    "身体": {"traducao": "body; health"},
    "题": {"traducao": "question (in an exam); problem"},
    "一起": {"traducao": "together"},
    "意思": {"traducao": "meaning"},
    "运动": {"traducao": "sports; to exercise"},
    "张": {"traducao": "(classifier for flat things: paper, tables)"},
    "准备": {"traducao": "to prepare; to plan"},
    "正在": {"traducao": "(in the middle of doing); right now"},
    "比": {"traducao": "than (comparison); to compare"},
    "帮助": {"traducao": "to help; help"},
    "错": {"traducao": "wrong; mistake"},
    "高": {"traducao": "tall; high"},
    "送": {"traducao": "to give (as a present); to deliver; to see off"},
    "牛奶": {"traducao": "milk"},
    "鸡蛋": {"traducao": "egg"},
    "咖啡": {"traducao": "coffee"},
    "两": {"traducao": "two (before a classifier: 两个)"},
    "考试": {"traducao": "exam; to take an exam"},
    "也": {"traducao": "also; too"},
    "休息": {"traducao": "to rest"},
    "姓": {"traducao": "surname; to be surnamed"},
    "事情": {"traducao": "thing; matter"},
    "阴": {"traducao": "cloudy; overcast"},
}


def _nota_da_leitura(forma: dict) -> tuple:
    """Quanto maior, mais provável ser a leitura comum. Comparada como tupla, da esquerda para a direita."""
    pinyin = forma["transcriptions"]["pinyin"]
    bons = [m for m in forma["meanings"] if not SIGNIFICADO_RUIM.match(m)]
    nome_proprio = pinyin[:1].isupper()  # "Dū" com maiúscula = nome de lugar ou sobrenome
    return (not nome_proprio, len(bons), len(forma["meanings"]))


def transformar(bruto: list[dict], nivel: int) -> list[dict]:
    palavras = []
    for item in bruto:
        hanzi = item["simplified"]
        forma = max(item["forms"], key=_nota_da_leitura)
        bons = [m for m in forma["meanings"] if not SIGNIFICADO_RUIM.match(m)] or forma["meanings"]
        correcao = CORRECOES.get(hanzi, {})
        # A fonte separa as sílabas ("bà ba"); a escrita padrão junta as da mesma palavra ("bàba").
        pinyin = correcao.get("pinyin", forma["transcriptions"]["pinyin"]).replace(" ", "")
        traducao = correcao.get("traducao", bons[0])
        palavras.append({"hanzi": hanzi, "pinyin": pinyin, "traducao": traducao[:200], "nivel": nivel})
    return palavras


def ler_nivel(nivel: int) -> list[dict]:
    bruto = json.loads((PASTA / ARQUIVOS[nivel]).read_text(encoding="utf-8"))
    return transformar(bruto, nivel)


def carregar(conn: psycopg.Connection) -> int:
    """Grava todos os níveis disponíveis. ON CONFLICT: se a palavra já existe, só atualiza."""
    palavras = [p for nivel in ARQUIVOS for p in ler_nivel(nivel)]
    with conn.transaction():  # tudo ou nada
        with conn.cursor() as cur:
            cur.executemany(
                """INSERT INTO hsk (hanzi, pinyin, traducao, nivel)
                   VALUES (%(hanzi)s, %(pinyin)s, %(traducao)s, %(nivel)s)
                   ON CONFLICT (hanzi, nivel) DO UPDATE
                   SET pinyin = EXCLUDED.pinyin, traducao = EXCLUDED.traducao""",
                palavras,
            )
    return len(palavras)


if __name__ == "__main__":
    # Só mostra o resultado da transformação, para revisão (não toca no banco).
    for i, p in enumerate([p for nivel in ARQUIVOS for p in ler_nivel(nivel)], 1):
        marca = "*" if p["hanzi"] in CORRECOES else " "
        print(f"{i:3} {marca} HSK{p['nivel']} {p['hanzi']:4} {p['pinyin']:12} {p['traducao']}")
