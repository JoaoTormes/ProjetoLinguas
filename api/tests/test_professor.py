"""Testes do professor com IA (api/professor.py) sem depender do Ollama de verdade.

Um "Ollama falso": um servidor HTTP mínimo, numa thread, que responde o que o teste mandar.
Assim testamos o caminho todo (montar o pedido, ler a resposta, tratar erros) em milissegundos.
"""

import json
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest

from api import professor


@pytest.fixture
def ollama_falso():
    """Sobe o servidor falso e devolve (url, controle). controle["resposta"] diz o que ele responde."""
    controle = {"status": 200, "resposta": {}, "pedidos": []}

    class Atendente(BaseHTTPRequestHandler):
        def do_POST(self):
            tamanho = int(self.headers["Content-Length"])
            controle["pedidos"].append(json.loads(self.rfile.read(tamanho)))
            self._responder()

        def do_GET(self):
            self._responder()

        def _responder(self):
            status = controle["status"]
            if isinstance(status, list):  # uma lista: um status por pedido (ex.: [500, 200])
                status = status.pop(0)
            corpo = json.dumps(controle["resposta"] if status == 200 else controle.get("erro", {})).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            self.wfile.write(corpo)

        def log_message(self, *args):  # sem poluir a saída do pytest
            pass

    servidor = HTTPServer(("127.0.0.1", 0), Atendente)  # porta 0: o sistema escolhe uma livre
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{servidor.server_port}", controle
    servidor.shutdown()


def resposta_do_modelo(**correcao):
    """O formato do /api/chat do Ollama, com o JSON da correção dentro de message.content."""
    return {"message": {"role": "assistant", "content": json.dumps(correcao)}}


def test_corrige_e_manda_o_pedido_certo(ollama_falso):
    url, controle = ollama_falso
    controle["resposta"] = resposta_do_modelo(
        correta=False,
        corrigida="Я хочу́ во́ду.",
        erros=[{"trecho_original": "вода", "correcao": "воду", "explicacao": "Objeto direto: acusativo."}],
        dica="",
    )
    r = professor.corrigir("Russo", "Я хочу вода.", url=url, modelo="teste")
    assert r["correta"] is False and r["corrigida"] == "Я хочу́ во́ду." and r["modelo"] == "teste"
    assert [e["correcao"] for e in r["erros"]] == ["воду"]
    pedido = controle["pedidos"][0]
    assert pedido["model"] == "teste" and pedido["stream"] is False
    assert pedido["format"]["type"] == "object"  # o JSON Schema que obriga o formato da resposta
    assert "Я есть" not in pedido["messages"][1]["content"]  # a frase do aluno vai como veio
    assert "acusativo" in pedido["messages"][0]["content"]  # as armadilhas do russo vão nas instruções


def test_descarta_erro_inventado(ollama_falso):
    """O modelo fala de uma preposição que não está na frase: o filtro tira esse "erro"."""
    url, controle = ollama_falso
    controle["resposta"] = resposta_do_modelo(
        correta=False,
        corrigida="Я хочу воду.",
        erros=[
            {"trecho_original": "вода", "correcao": "воду", "explicacao": "acusativo"},
            {"trecho_original": "в", "correcao": "", "explicacao": "não use a preposição в"},
            {"trecho_original": "на столе", "correcao": "", "explicacao": "inventado"},
        ],
        dica="",
    )
    r = professor.corrigir("Russo", "Я хочу вода.", url=url)
    # Fica só o erro cujo trecho é uma palavra da frase. "в" é só um pedaço de "вода", então sai.
    assert [e["trecho_original"] for e in r["erros"]] == ["вода"]
    assert r["descartados"] == 2


def test_filtro_no_chines_compara_por_trecho():
    """Chinês não tem espaço entre palavras: o trecho só precisa estar dentro da frase."""
    correcao = professor.Correcao(
        correta=False,
        corrigida="我很高兴。",
        erros=[professor.Erro(trecho_original="是很", correcao="很", explicacao="是 não vai antes de adjetivo")],
        dica="",
    )
    r = professor.filtrar("我是很高兴。", correcao)
    assert r["correta"] is False and len(r["erros"]) == 1 and r["descartados"] == 0


def test_frase_certa_sem_erros(ollama_falso):
    url, controle = ollama_falso
    controle["resposta"] = resposta_do_modelo(correta=True, corrigida="", erros=[], dica="Muito bem!")
    r = professor.corrigir("Francês", "Je m'appelle Ana.", url=url)
    assert r == {"correta": True, "corrigida": "Je m'appelle Ana.", "erros": [], "dica": "Muito bem!", "descartados": 0, "modelo": professor.MODELO_PADRAO}


def test_ollama_desligado():
    with pytest.raises(professor.ProfessorIndisponivel, match="não está rodando"):
        professor.corrigir("Russo", "Привет", url="http://127.0.0.1:9")  # porta 9: ninguém escuta


def test_modelo_nao_baixado(ollama_falso):
    url, controle = ollama_falso
    controle["status"], controle["erro"] = 404, {"error": "model 'qwen3:8b' not found"}
    with pytest.raises(professor.ProfessorIndisponivel, match="ollama pull"):
        professor.corrigir("Russo", "Привет", url=url)


def test_tenta_de_novo_depois_de_erro_da_placa(ollama_falso):
    url, controle = ollama_falso
    controle["status"], controle["erro"] = [500, 200], {"error": "CUDA error: an illegal memory access"}
    controle["resposta"] = resposta_do_modelo(correta=True, corrigida="", erros=[], dica="")
    assert professor.corrigir("Russo", "Привет", url=url)["correta"] is True
    assert len(controle["pedidos"]) == 2


def test_resposta_fora_do_formato(ollama_falso):
    url, controle = ollama_falso
    controle["resposta"] = {"message": {"content": "isto não é JSON"}}
    with pytest.raises(professor.ProfessorIndisponivel, match="formato"):
        professor.corrigir("Russo", "Привет", url=url)


def test_situacao(ollama_falso):
    url, controle = ollama_falso
    controle["resposta"] = {"models": [{"name": "qwen3:8b"}]}
    assert professor.situacao(url=url, modelo="qwen3:8b")["disponivel"] is True
    falta = professor.situacao(url=url, modelo="outro:1b")
    assert falta["disponivel"] is False and "ollama pull outro:1b" in falta["motivo"]
    assert professor.situacao(url="http://127.0.0.1:9")["disponivel"] is False


def test_armadilhas_por_idioma():
    assert "avoir" in professor.instrucoes("Francês")
    assert "是" in professor.instrucoes("Mandarim")
    assert "Erros comuns" not in professor.instrucoes("Inglês")  # sem lista: só as regras gerais
