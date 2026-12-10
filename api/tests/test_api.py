import os
from datetime import date, timedelta

import psycopg
import pytest
from fastapi.testclient import TestClient

from api.main import criar_app

HOJE = date.today().isoformat()
ONTEM = (date.today() - timedelta(days=1)).isoformat()
AMANHA = (date.today() + timedelta(days=1)).isoformat()

# Banco só para testes (criado pelo db/init.sql). Precisa do Postgres rodando: docker compose up -d db
URL_TESTE = os.environ.get("DATABASE_URL_TESTE", "postgresql://linguas:linguas@localhost:5433/linguas_teste")


@pytest.fixture
def cliente():
    """Cada teste começa com as tabelas apagadas e recriadas (banco vazio)."""
    try:
        with psycopg.connect(URL_TESTE, autocommit=True, connect_timeout=3) as conn:
            conn.execute("DROP TABLE IF EXISTS registro, idioma, atividade CASCADE")
    except psycopg.OperationalError:
        pytest.skip("Postgres de teste fora do ar. Rode: docker compose up -d db")
    with TestClient(criar_app(URL_TESTE)) as c:
        yield c


def criar_ingles(cliente):
    return cliente.post("/api/idiomas", json={"nome": "Inglês", "cor": "#1d4ed8"}).json()


def test_atividades_padrao(cliente):
    atividades = cliente.get("/api/atividades").json()
    assert [a["nome"] for a in atividades][0] == "Vocabulário"
    assert len(atividades) == 5


def test_idioma_repetido_da_409(cliente):
    criar_ingles(cliente)
    resposta = cliente.post("/api/idiomas", json={"nome": "  inglês "})
    assert resposta.status_code == 409


def test_cor_invalida_da_422(cliente):
    assert cliente.post("/api/idiomas", json={"nome": "Espanhol", "cor": "azul"}).status_code == 422


def test_arquivar_idioma(cliente):
    idioma = criar_ingles(cliente)
    resposta = cliente.patch(f"/api/idiomas/{idioma['id']}", json={"ativo": False})
    assert resposta.json()["ativo"] is False


def test_marcar_e_desmarcar_muda_o_streak(cliente):
    idioma = criar_ingles(cliente)
    registro = cliente.post("/api/registros", json={"data": HOJE, "idioma_id": idioma["id"], "atividade_id": 1}).json()
    streak = cliente.get("/api/streak").json()
    assert streak["atual"] == 1 and streak["estudou_hoje"] is True

    assert cliente.delete(f"/api/registros/{registro['id']}").status_code == 204
    assert cliente.get("/api/streak").json()["atual"] == 0


def test_mesma_atividade_no_mesmo_dia_da_409(cliente):
    idioma = criar_ingles(cliente)
    corpo = {"data": HOJE, "idioma_id": idioma["id"], "atividade_id": 1}
    cliente.post("/api/registros", json=corpo)
    assert cliente.post("/api/registros", json=corpo).status_code == 409


def test_dia_futuro_da_400(cliente):
    idioma = criar_ingles(cliente)
    resposta = cliente.post("/api/registros", json={"data": AMANHA, "idioma_id": idioma["id"], "atividade_id": 1})
    assert resposta.status_code == 400


def test_idioma_inexistente_da_400(cliente):
    resposta = cliente.post("/api/registros", json={"data": HOJE, "idioma_id": 999, "atividade_id": 1})
    assert resposta.status_code == 400


def test_minutos(cliente):
    idioma = criar_ingles(cliente)
    registro = cliente.post("/api/registros", json={"data": HOJE, "idioma_id": idioma["id"], "atividade_id": 2}).json()
    alterado = cliente.patch(f"/api/registros/{registro['id']}", json={"minutos": 15}).json()
    assert alterado["minutos"] == 15


def test_importar_backup_do_site_antigo(cliente):
    """Formato exportado pelo site da fase 1 (localStorage): ids em texto."""
    backup = {
        "versao": 1,
        "idiomas": [{"id": "lx9k2", "nome": "Inglês", "cor": "#1d4ed8", "ativo": True}],
        "atividades": [{"id": "a1", "nome": "Vocabulário", "ordem": 1}, {"id": "a2", "nome": "Ouvir", "ordem": 2}],
        "registros": [
            {"id": "r1", "data": ONTEM, "idioma_id": "lx9k2", "atividade_id": "a1", "minutos": None, "nota": ""},
            {"id": "r2", "data": HOJE, "idioma_id": "lx9k2", "atividade_id": "a2", "minutos": 10, "nota": ""},
            {"id": "r3", "data": HOJE, "idioma_id": "sumiu", "atividade_id": "a1", "minutos": None, "nota": ""},
        ],
    }
    resultado = cliente.post("/api/importar", json=backup).json()
    assert resultado == {"idiomas": 1, "registros": 2, "ignorados": 1}
    assert cliente.get("/api/streak").json()["atual"] == 2


def test_exportar_e_importar_volta_igual(cliente):
    idioma = criar_ingles(cliente)
    cliente.post("/api/registros", json={"data": HOJE, "idioma_id": idioma["id"], "atividade_id": 1})
    exportado = cliente.get("/api/exportar").json()
    cliente.post("/api/importar", json=exportado)
    assert len(cliente.get("/api/registros").json()) == 1
    assert cliente.get("/api/idiomas").json()[0]["nome"] == "Inglês"


def test_site_e_servido_na_raiz(cliente):
    resposta = cliente.get("/")
    assert resposta.status_code == 200
    assert "LINGUAS" in resposta.text
