"""Testes do recorte de traços (api/hanzi.py) e da rota /api/tracos."""

import json
import re

from api import hanzi

# Um caminho SVG só com comandos de desenho e números: nada que o navegador possa executar.
CAMINHO = re.compile(r"^[MLQCZ0-9 .\-]+$")


def test_todo_caractere_do_hsk_tem_tracos():
    dados = hanzi.ler()
    assert list(dados) == hanzi.caracteres_do_hsk()
    assert len(dados) == 346  # 178 do HSK 1 + 168 novos do HSK 2


def test_formato_dos_tracos():
    for c, d in hanzi.ler().items():
        assert len(d["tracos"]) == len(d["medianas"]) > 0, c
        assert all(CAMINHO.match(t) for t in d["tracos"]), c
        assert all(len(ponto) == 2 for m in d["medianas"] for ponto in m), c


def test_conhecidos():
    dados = hanzi.ler()
    assert len(dados["一"]["tracos"]) == 1
    assert len(dados["人"]["tracos"]) == 2
    assert len(dados["爱"]["tracos"]) == 10


def test_json_tem_o_aviso_que_a_licenca_pede():
    bruto = json.loads(hanzi.SAIDA.read_text(encoding="utf-8"))
    assert "Arphic Public License" in bruto["aviso"] and "modificado" in bruto["aviso"]
    assert (hanzi.SAIDA.parent / "ARPHICPL.TXT").exists()
