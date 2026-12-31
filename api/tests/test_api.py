import os
from datetime import date, timedelta
from pathlib import Path

import psycopg
import pytest
from fastapi.testclient import TestClient

from api.main import criar_app

HOJE = date.today().isoformat()
ONTEM = (date.today() - timedelta(days=1)).isoformat()
AMANHA = (date.today() + timedelta(days=1)).isoformat()

# Banco só para testes (criado pelo db/init.sql). Precisa do Postgres rodando: docker compose up -d db
URL_TESTE = os.environ.get("DATABASE_URL_TESTE", "postgresql://linguas:linguas@127.0.0.1:5433/linguas_teste")


@pytest.fixture
def cliente(tmp_path):
    """Cada teste começa com as tabelas apagadas e recriadas (banco vazio).

    tmp_path é uma pasta temporária do pytest: nela vai um index.html mínimo, no lugar do
    React compilado, para os testes do site não dependerem de `npm run build`.
    """
    (tmp_path / "index.html").write_text("<!DOCTYPE html><title>LINGUAS</title>", encoding="utf-8")
    try:
        with psycopg.connect(URL_TESTE, autocommit=True, connect_timeout=3) as conn:
            conn.execute("DROP TABLE IF EXISTS registro, revisao, palavra, curso_dia, curso_questao, idioma, atividade, hsk, lista_frances, lista_russo, dicionario_zh, dicionario_ru CASCADE")
    except psycopg.OperationalError:
        if os.environ.get("CI"):  # o GitHub Actions define CI=true: lá, banco fora do ar é erro
            pytest.fail("Postgres de teste fora do ar no CI.")
        pytest.skip("Postgres de teste fora do ar. Rode: docker compose up -d db")
    # base_url: o TestClient manda Host "testserver" por padrão; o app só aceita localhost.
    with TestClient(criar_app(URL_TESTE, pasta_site=tmp_path), base_url="http://localhost") as c:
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
    assert resultado == {"idiomas": 1, "registros": 2, "palavras": 0, "ignorados": 1}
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


def test_rotas_do_site_devolvem_o_index(cliente):
    # /calendario não é arquivo: o servidor entrega o index.html e o React Router desenha a tela.
    resposta = cliente.get("/calendario")
    assert resposta.status_code == 200
    assert "LINGUAS" in resposta.text


def test_api_e_arquivos_inexistentes_continuam_404(cliente):
    assert cliente.get("/api/nao-existe").status_code == 404
    assert cliente.get("/assets/nao-existe.js").status_code == 404


# ---------- Fase 8: catálogo do HSK ----------

def test_catalogo_hsk1_tem_150_palavras(cliente):
    palavras = cliente.get("/api/hsk", params={"nivel": 1}).json()
    assert len(palavras) == 150
    assert len({p["hanzi"] for p in palavras}) == 150  # nenhuma repetida
    assert all(p["pinyin"] and p["traducao"] for p in palavras)


def test_correcoes_manuais_do_hsk(cliente):
    por_hanzi = {p["hanzi"]: p for p in cliente.get("/api/hsk").json()}
    assert por_hanzi["了"]["pinyin"] == "le"
    assert por_hanzi["都"]["pinyin"] == "dōu"  # a regra automática fugiu do sobrenome "Dū"
    assert por_hanzi["钱"]["traducao"] == "money"
    assert por_hanzi["爸爸"]["pinyin"] == "bàba"  # sílabas juntas


def test_catalogo_hsk2(cliente):
    palavras = cliente.get("/api/hsk", params={"nivel": 2}).json()
    assert len(palavras) == 147
    assert all(p["nivel"] == 2 and p["pinyin"] and p["traducao"] for p in palavras)
    nivel1 = {p["hanzi"] for p in cliente.get("/api/hsk", params={"nivel": 1}).json()}
    assert not nivel1 & {p["hanzi"] for p in palavras}  # os níveis não repetem palavra
    por_hanzi = {p["hanzi"]: p for p in palavras}
    assert por_hanzi["告诉"]["traducao"] == "to tell"  # a regra automática tinha pegado "prestar queixa"
    assert por_hanzi["长"]["pinyin"] == "cháng"


def test_carregar_hsk_de_novo_nao_duplica(cliente):
    from api import hsk
    from api.db import conectar
    with conectar(URL_TESTE) as conn:
        hsk.carregar(conn)  # a API já carregou ao subir; esta é a segunda vez
    assert len(cliente.get("/api/hsk").json()) == 150


def test_catalogo_nao_conta_para_a_meta(cliente):
    cliente.post("/api/idiomas", json={"nome": "Mandarim"})
    metas = cliente.get("/api/metas").json()
    assert metas["idiomas"][0]["feitas"] == 0
    assert cliente.get("/api/palavras").json() == []


def test_nivel_do_hsk_invalido(cliente):
    assert cliente.get("/api/hsk", params={"nivel": 9}).status_code == 422


def test_lista_frances_a1(cliente):
    palavras = cliente.get("/api/frances", params={"nivel": "A1"}).json()
    assert len(palavras) == 160
    assert len({p["termo"].lower() for p in palavras}) == 160  # nenhuma repetida
    assert all(p["traducao"] and p["tema"] for p in palavras)
    assert {"termo": "le livre", "traducao": "o livro", "tema": "casa e objetos", "nivel": "A1"} in palavras


def test_carregar_frances_de_novo_nao_duplica(cliente):
    from api import frances
    from api.db import conectar
    with conectar(URL_TESTE) as conn:
        frances.carregar(conn)
    assert len(cliente.get("/api/frances").json()) == 160


def test_nivel_do_frances_invalido(cliente):
    assert cliente.get("/api/frances", params={"nivel": "Z9"}).status_code == 422


# ---------- Dicionário CC-CEDICT ----------

AMOSTRA_CEDICT = os.path.join(os.path.dirname(__file__), "dados", "cedict_amostra.txt")


def carregar_amostra():
    from api import cedict
    from api.db import conectar
    with open(AMOSTRA_CEDICT, encoding="utf-8") as arquivo, conectar(URL_TESTE) as conn:
        return cedict.carregar(conn, cedict.ler_linhas(arquivo))


def test_pinyin_numerico_vira_acentos():
    from api.cedict import pinyin_com_acentos, pinyin_de_busca
    assert pinyin_com_acentos("ni3 hao3") == "nǐhǎo"
    assert pinyin_com_acentos("lu:4") == "lǜ"
    assert pinyin_com_acentos("xiu1 xi5") == "xiūxi"  # tom 5 = neutro, sem acento
    assert pinyin_com_acentos("Xi1 an1") == "Xī'ān"  # apóstrofo antes de sílaba com vogal
    assert pinyin_de_busca("Nǐ hǎo") == pinyin_de_busca("ni3 hao3") == "nihao"


def test_amostra_ignora_comentario_e_linha_quebrada(cliente):
    assert carregar_amostra() == 7


def test_dicionario_vazio_devolve_lista_vazia(cliente):
    assert cliente.get("/api/dicionario", params={"q": "你"}).json() == []


def test_busca_por_hanzi_poe_o_exato_primeiro(cliente):
    carregar_amostra()
    achados = [v["simplificado"] for v in cliente.get("/api/dicionario", params={"q": "你"}).json()]
    assert achados[0] == "你"
    assert set(achados) == {"你", "你好", "你们"}


def test_palavras_do_hsk_sobem_na_busca(cliente):
    carregar_amostra()
    # Na amostra, 你们 vem antes de 你好 no arquivo; mas 你好 está no HSK 1 e o desempate o favorece.
    achados = [v["simplificado"] for v in cliente.get("/api/dicionario", params={"q": "你"}).json()]
    assert achados == ["你", "你好", "你们"]


def test_busca_pelo_tradicional(cliente):
    carregar_amostra()
    achados = cliente.get("/api/dicionario", params={"q": "你們"}).json()
    assert achados[0]["simplificado"] == "你们"


def test_busca_por_pinyin_com_ou_sem_tom(cliente):
    carregar_amostra()
    for q in ["nihao", "nǐ hǎo", "ni3hao3"]:
        achados = cliente.get("/api/dicionario", params={"q": q}).json()
        assert achados[0]["simplificado"] == "你好", q
        assert achados[0]["pinyin"] == "nǐhǎo"


def test_busca_pelo_ingles(cliente):
    carregar_amostra()
    achados = [v["simplificado"] for v in cliente.get("/api/dicionario", params={"q": "hello"}).json()]
    assert "你好" in achados and "喂" in achados
    achados = [v["simplificado"] for v in cliente.get("/api/dicionario", params={"q": "daughter"}).json()]
    assert achados == ["女儿"]


def test_busca_com_curinga_do_like_nao_vira_coringa(cliente):
    carregar_amostra()
    # Sem o escape, "%" casaria com tudo; aqui ele é só um caractere comum.
    assert cliente.get("/api/dicionario", params={"q": "%"}).json() == []


def test_host_desconhecido_e_recusado(cliente):
    # DNS rebinding: o pedido chega ao seu PC, mas com o nome do site do atacante.
    assert cliente.get("/api/exportar", headers={"host": "ataque.example"}).status_code == 400
    assert cliente.get("/api/idiomas", headers={"host": "ataque.example:8000"}).status_code == 400
    # Os nomes legítimos continuam funcionando (o proxy do Vite manda "localhost:5173").
    for host in ["localhost:8000", "127.0.0.1:8000", "localhost:5173"]:
        assert cliente.get("/api/idiomas", headers={"host": host}).status_code == 200


def test_escapar_like():
    from api.main import escapar_like
    # Cada curinga do LIKE (% e _) e a própria barra ganham uma barra na frente.
    assert escapar_like("50%") == r"50\%"
    assert escapar_like("a_b") == r"a\_b"
    assert escapar_like("hello") == "hello"


def test_carregar_de_novo_substitui(cliente):
    carregar_amostra()
    carregar_amostra()
    assert len(cliente.get("/api/dicionario", params={"q": "你"}).json()) == 3


# ---------- Fase 4: vocabulário e metas ----------

SEMANA_PASSADA = (date.today() - timedelta(days=7)).isoformat()


def nova_palavra(cliente, idioma_id, termo, **extra):
    return cliente.post("/api/palavras", json={"idioma_id": idioma_id, "termo": termo, **extra})


def test_adicionar_palavra_usa_hoje(cliente):
    idioma = criar_ingles(cliente)
    palavra = nova_palavra(cliente, idioma["id"], "hello", traducao="olá").json()
    assert palavra["criada_em"] == HOJE
    assert palavra["traducao"] == "olá"


def test_palavra_repetida_no_mesmo_idioma_da_409(cliente):
    idioma = criar_ingles(cliente)
    nova_palavra(cliente, idioma["id"], "Hello")
    assert nova_palavra(cliente, idioma["id"], " hello ").status_code == 409


def test_mesma_palavra_em_idiomas_diferentes_pode(cliente):
    ingles = criar_ingles(cliente)
    espanhol = cliente.post("/api/idiomas", json={"nome": "Espanhol"}).json()
    nova_palavra(cliente, ingles["id"], "no")
    assert nova_palavra(cliente, espanhol["id"], "no").status_code == 201


def test_palavra_em_dia_futuro_da_400(cliente):
    idioma = criar_ingles(cliente)
    assert nova_palavra(cliente, idioma["id"], "tomorrow", criada_em=AMANHA).status_code == 400


def test_buscar_editar_e_apagar_palavra(cliente):
    idioma = criar_ingles(cliente)
    palavra = nova_palavra(cliente, idioma["id"], "apple", traducao="maçã").json()
    nova_palavra(cliente, idioma["id"], "house", traducao="casa")

    achadas = cliente.get("/api/palavras", params={"busca": "MAÇ"}).json()
    assert [p["termo"] for p in achadas] == ["apple"]

    editada = cliente.patch(f"/api/palavras/{palavra['id']}", json={"nota": "fruta"}).json()
    assert editada["nota"] == "fruta" and editada["termo"] == "apple"

    assert cliente.delete(f"/api/palavras/{palavra['id']}").status_code == 204
    assert len(cliente.get("/api/palavras").json()) == 1


def test_meta_conta_so_palavras_desta_semana(cliente):
    idioma = criar_ingles(cliente)
    cliente.patch(f"/api/idiomas/{idioma['id']}", json={"meta_semanal": 4})
    nova_palavra(cliente, idioma["id"], "one")
    nova_palavra(cliente, idioma["id"], "two")
    nova_palavra(cliente, idioma["id"], "old", criada_em=SEMANA_PASSADA)  # não conta

    meta = cliente.get("/api/metas").json()["idiomas"][0]
    assert meta == {"idioma_id": idioma["id"], "meta_semanal": 4, "feitas": 2, "progresso": 50}


def test_meta_negativa_da_422(cliente):
    idioma = criar_ingles(cliente)
    assert cliente.patch(f"/api/idiomas/{idioma['id']}", json={"meta_semanal": -1}).status_code == 422


def test_backup_leva_palavras_e_meta(cliente):
    idioma = criar_ingles(cliente)
    cliente.patch(f"/api/idiomas/{idioma['id']}", json={"meta_semanal": 10})
    nova_palavra(cliente, idioma["id"], "book", traducao="livro")
    exportado = cliente.get("/api/exportar").json()

    resultado = cliente.post("/api/importar", json=exportado).json()
    assert resultado["palavras"] == 1
    assert cliente.get("/api/idiomas").json()[0]["meta_semanal"] == 10
    assert cliente.get("/api/palavras").json()[0]["traducao"] == "livro"


def test_palavra_guarda_a_frase_de_exemplo(cliente):
    idioma = criar_ingles(cliente)
    criada = cliente.post("/api/palavras", json={"idioma_id": idioma["id"], "termo": "book", "exemplo": "I read a book."}).json()
    assert criada["exemplo"] == "I read a book."
    sem = nova_palavra(cliente, idioma["id"], "cat").json()
    assert sem["exemplo"] == ""  # sem exemplo: texto vazio
    alterada = cliente.patch(f"/api/palavras/{sem['id']}", json={"exemplo": "The cat sleeps."}).json()
    assert alterada["exemplo"] == "The cat sleeps."
    # vai e volta no backup
    cliente.post("/api/importar", json=cliente.get("/api/exportar").json())
    assert {p["termo"]: p["exemplo"] for p in cliente.get("/api/palavras").json()} == {"book": "I read a book.", "cat": "The cat sleeps."}
    assert cliente.post("/api/palavras", json={"idioma_id": idioma["id"], "termo": "x", "exemplo": "a" * 301}).status_code == 422


# ---------- Fase 7: símbolo do carimbo ----------

def test_simbolo_do_carimbo(cliente):
    idioma = cliente.post("/api/idiomas", json={"nome": "Mandarim", "simbolo": "中"}).json()
    assert idioma["simbolo"] == "中"
    # sem símbolo, vale texto vazio (o site usa as iniciais)
    assert cliente.post("/api/idiomas", json={"nome": "Inglês"}).json()["simbolo"] == ""
    alterado = cliente.patch(f"/api/idiomas/{idioma['id']}", json={"simbolo": "汉语"}).json()
    assert alterado["simbolo"] == "汉语"
    assert cliente.patch(f"/api/idiomas/{idioma['id']}", json={"simbolo": ""}).json()["simbolo"] == ""


def test_simbolo_tem_no_maximo_3_caracteres(cliente):
    assert cliente.post("/api/idiomas", json={"nome": "Francês", "simbolo": "FRAN"}).status_code == 422


def test_simbolo_sobrevive_ao_backup(cliente):
    cliente.post("/api/idiomas", json={"nome": "Mandarim", "simbolo": "中"})
    exportado = cliente.get("/api/exportar").json()
    cliente.post("/api/importar", json=exportado)
    assert cliente.get("/api/idiomas").json()[0]["simbolo"] == "中"


# ---------- Dicionário russo (OpenRussian) ----------

AMOSTRA_RUSSO = Path(__file__).parent / "dados" / "openrussian"


def carregar_amostra_russa():
    from api import openrussian
    from api.db import conectar
    with conectar(URL_TESTE) as conn:
        return openrussian.carregar(conn, openrussian.ler(AMOSTRA_RUSSO))


def buscar_russo(cliente, q):
    return cliente.get("/api/dicionario/ru", params={"q": q}).json()


def test_acento_e_forma_de_busca_do_russo():
    from api.openrussian import com_acento, de_busca
    assert com_acento("челове'к") == "челове́к"  # o traço vem depois da vogal tônica
    assert de_busca("Ёж") == "еж"
    assert de_busca("челове́к") == "человек"


def test_detalhe_do_verbo_ignora_par_vazio():
    from api.openrussian import detalhe
    assert detalhe("verbo", {"aspect": "perfective", "partner": "говорить, сказывать"}) == "perfectivo, par: говорить"
    assert detalhe("verbo", {"aspect": "imperfective", "partner": "-"}) == "imperfectivo"


def test_frequencia_soma_as_formas_e_separa_homonimos():
    from api.openrussian import ler
    posicoes = {(v["palavra"], v["classe"]): v.get("posicao") for v in ler(AMOSTRA_RUSSO)}
    assert posicoes[("и", "outro")] == 1
    # знать verbo: "знаю" (500) + metade de "знать" (200 / 2), que também é o substantivo "nobreza".
    assert posicoes[("знать", "verbo")] == 2
    assert posicoes[("знать", "substantivo")] == 5  # empatou com "дома" (outro), que tem prioridade
    # "дома" é a palavra base do advérbio ("em casa") e também forma de "дом": a contagem fica com o advérbio.
    assert posicoes[("дома", "outro")] == 4
    assert posicoes[("дом", "substantivo")] == 3
    assert posicoes[("ёж", "substantivo")] is None  # não aparece na lista de frequência
    assert ("пустой", "substantivo") not in posicoes  # sem tradução, fica de fora


def test_russo_vazio_devolve_lista_vazia(cliente):
    assert buscar_russo(cliente, "дом") == []


def test_busca_russa_exato_primeiro_e_depois_frequencia(cliente):
    assert carregar_amostra_russa() == 8
    assert [v["palavra"] for v in buscar_russo(cliente, "дом")] == ["дом", "дома", "домино"]


def test_busca_russa_traz_acento_e_detalhe(cliente):
    carregar_amostra_russa()
    primeiro, segundo = buscar_russo(cliente, "знать")
    assert (primeiro["acentuada"], primeiro["classe"], primeiro["detalhe"]) == ("зна́ть", "verbo", "imperfectivo")
    assert (segundo["classe"], segundo["detalhe"]) == ("substantivo", "feminino")


def test_busca_russa_com_ou_sem_e_com_trema(cliente):
    carregar_amostra_russa()
    assert [v["palavra"] for v in buscar_russo(cliente, "еж")] == ["ёж"]
    assert [v["palavra"] for v in buscar_russo(cliente, "Ёж")] == ["ёж"]


def test_busca_russa_pelo_ingles(cliente):
    carregar_amostra_russa()
    assert buscar_russo(cliente, "know")[0]["palavra"] == "знать"
    assert [v["palavra"] for v in buscar_russo(cliente, "home")] == ["дом", "дома"]
    assert buscar_russo(cliente, "%") == []


# ---------- Catálogo Top 1000 do russo ----------

def test_top_palavras_junta_homografos():
    from api.openrussian import ler, top_palavras
    lista = top_palavras(ler(AMOSTRA_RUSSO))
    assert [p["palavra"] for p in lista] == ["и", "знать", "дом", "дома", "большой", "домино"]
    assert [p["posicao"] for p in lista] == [1, 2, 3, 4, 5, 6]  # sem buracos depois de juntar
    знать = lista[1]
    assert знать["classe"] == "verbo / substantivo"
    assert знать["traducao"] == "know / nobility"  # o sentido mais usado primeiro


def test_catalogo_russo_carrega_quando_a_api_sobe(cliente):
    lista = cliente.get("/api/russo").json()
    assert len(lista) == 1000
    assert [p["posicao"] for p in lista] == list(range(1, 1001))
    assert lista[0]["palavra"] == "я"
    assert all(len(p["traducao"]) <= 200 for p in lista)  # cabe no campo tradução da palavra


def test_carregar_russo_de_novo_nao_duplica(cliente):
    from api import russo
    from api.db import conectar
    with conectar(URL_TESTE) as conn:
        russo.carregar(conn)
    assert len(cliente.get("/api/russo").json()) == 1000


# ---------- Curso A1 ----------

def test_curso_devolve_o_plano_da_lingua(cliente):
    frances = cliente.get("/api/curso/frances").json()
    assert frances["lingua"] == "frances" and len(frances["dialogos"]) == 4
    assert frances["pronuncia"]["secoes"]
    assert cliente.get("/api/curso/russo").json()["pronuncia"] is None
    assert cliente.get("/api/curso/alemao").status_code == 422  # só existem os dois cursos


def test_marcar_e_desmarcar_dia_do_curso(cliente):
    idioma = criar_ingles(cliente)
    url = f"/api/curso-progresso/{idioma['id']}"
    assert cliente.put(f"{url}/3").status_code == 204
    assert cliente.put(f"{url}/3").status_code == 204  # de novo: idempotente, não duplica
    assert cliente.put(f"{url}/1").status_code == 204
    dias = cliente.get(f"/api/curso-progresso?idioma_id={idioma['id']}").json()
    assert dias == [{"dia": 1, "concluido_em": HOJE}, {"dia": 3, "concluido_em": HOJE}]

    assert cliente.delete(f"{url}/3").status_code == 204
    assert [d["dia"] for d in cliente.get(f"/api/curso-progresso?idioma_id={idioma['id']}").json()] == [1]


def test_dia_do_curso_invalido(cliente):
    idioma = criar_ingles(cliente)
    assert cliente.put(f"/api/curso-progresso/{idioma['id']}/29").status_code == 422
    assert cliente.put(f"/api/curso-progresso/{idioma['id']}/0").status_code == 422
    assert cliente.put("/api/curso-progresso/999/1").status_code == 404  # idioma que não existe


def test_backup_leva_o_progresso_do_curso(cliente):
    idioma = criar_ingles(cliente)
    cliente.put(f"/api/curso-progresso/{idioma['id']}/5")
    exportado = cliente.get("/api/exportar").json()
    assert exportado["curso"] == [{"idioma_id": idioma["id"], "dia": 5, "concluido_em": HOJE}]

    cliente.post("/api/importar", json=exportado)  # apaga tudo e recria (o idioma ganha id novo)
    novo_id = cliente.get("/api/idiomas").json()[0]["id"]
    assert [d["dia"] for d in cliente.get(f"/api/curso-progresso?idioma_id={novo_id}").json()] == [5]


def test_questoes_do_curso_guardam_o_ultimo_resultado(cliente):
    idioma = criar_ingles(cliente)
    url = f"/api/curso-questoes/{idioma['id']}"
    assert cliente.put(f"{url}/2/5", json={"certa": False}).status_code == 204
    assert cliente.put(f"{url}/2/1", json={"certa": True}).status_code == 204
    assert cliente.put(f"{url}/2/5", json={"certa": True}).status_code == 204  # acertou depois: substitui
    assert cliente.put(f"{url}/3/1", json={"certa": False}).status_code == 204
    questoes = cliente.get(f"/api/curso-questoes?idioma_id={idioma['id']}").json()
    assert questoes == [
        {"dia": 2, "numero": 1, "certa": True, "respondida_em": HOJE},
        {"dia": 2, "numero": 5, "certa": True, "respondida_em": HOJE},
        {"dia": 3, "numero": 1, "certa": False, "respondida_em": HOJE},
    ]
    assert cliente.delete(f"{url}/2").status_code == 204  # Recomeçar o dia 2
    assert [q["dia"] for q in cliente.get(f"/api/curso-questoes?idioma_id={idioma['id']}").json()] == [3]


def test_questao_do_curso_invalida(cliente):
    idioma = criar_ingles(cliente)
    url = f"/api/curso-questoes/{idioma['id']}"
    assert cliente.put(f"{url}/29/1", json={"certa": True}).status_code == 422
    assert cliente.put(f"{url}/1/31", json={"certa": True}).status_code == 422
    assert cliente.put(f"{url}/1/1", json={}).status_code == 422  # falta o certa
    assert cliente.put("/api/curso-questoes/999/1/1", json={"certa": True}).status_code == 404


def test_backup_leva_as_questoes_do_curso(cliente):
    idioma = criar_ingles(cliente)
    cliente.put(f"/api/curso-questoes/{idioma['id']}/4/7", json={"certa": False})
    exportado = cliente.get("/api/exportar").json()
    assert exportado["questoes"] == [{"idioma_id": idioma["id"], "dia": 4, "numero": 7, "certa": False, "respondida_em": HOJE}]

    cliente.post("/api/importar", json=exportado)
    novo_id = cliente.get("/api/idiomas").json()[0]["id"]
    assert cliente.get(f"/api/curso-questoes?idioma_id={novo_id}").json() == [
        {"dia": 4, "numero": 7, "certa": False, "respondida_em": HOJE}
    ]


def test_professor_corrige_com_o_nome_do_idioma(cliente, monkeypatch):
    from api import professor
    chamadas = []

    def falso(idioma, frase):  # no lugar do Ollama: o teste não depende da IA
        chamadas.append((idioma, frase))
        return {"correta": True, "corrigida": frase, "erros": [], "dica": "", "descartados": 0, "modelo": "falso"}

    monkeypatch.setattr(professor, "corrigir", falso)
    idioma = criar_ingles(cliente)
    r = cliente.post("/api/professor/corrigir", json={"idioma_id": idioma["id"], "frase": "  I am happy.  "})
    assert r.status_code == 200 and r.json()["correta"] is True
    assert chamadas == [("Inglês", "I am happy.")]  # vai o nome do idioma e a frase sem espaços nas pontas


def test_professor_valida_o_pedido(cliente, monkeypatch):
    from api import professor

    def desligado(idioma, frase):
        raise professor.ProfessorIndisponivel("O Ollama não está rodando.")

    monkeypatch.setattr(professor, "corrigir", desligado)
    idioma = criar_ingles(cliente)
    url = "/api/professor/corrigir"
    assert cliente.post(url, json={"idioma_id": idioma["id"], "frase": ""}).status_code == 422
    assert cliente.post(url, json={"idioma_id": idioma["id"], "frase": "   "}).status_code == 422
    assert cliente.post(url, json={"idioma_id": idioma["id"], "frase": "x" * 301}).status_code == 422
    assert cliente.post(url, json={"idioma_id": 999, "frase": "oi"}).status_code == 404
    r = cliente.post(url, json={"idioma_id": idioma["id"], "frase": "oi"})
    assert r.status_code == 503 and "não está rodando" in r.json()["detail"]


# ---------- Revisão espaçada ----------

def fila(cliente, idioma_id, **params):
    return cliente.get("/api/revisao", params={"idioma_id": idioma_id, **params}).json()


def backup_com_estado(palavras, revisoes=()):
    """Backup mínimo com o estado de revisão escolhido (jeito simples de pôr uma palavra "atrasada")."""
    return {
        "idiomas": [{"id": 1, "nome": "Inglês"}],
        "atividades": [{"id": 1, "nome": "Vocabulário", "ordem": 1}],
        "registros": [],
        "palavras": [{"idioma_id": 1, "criada_em": ONTEM, **p} for p in palavras],
        "revisoes": list(revisoes),
    }


def test_palavra_nova_entra_na_fila_com_previsao(cliente):
    idioma = criar_ingles(cliente)
    nova_palavra(cliente, idioma["id"], "hello", traducao="olá")
    resposta = fila(cliente, idioma["id"])
    assert (resposta["devidas"], resposta["novas"]) == (0, 1)
    item = resposta["itens"][0]
    assert item["termo"] == "hello" and item["proxima_revisao"] is None
    assert item["previsto"] == {"0": 1, "1": 1, "2": 1, "3": 2}  # dias até voltar, por botão


def test_responder_reagenda_e_tira_da_fila_de_hoje(cliente):
    idioma = criar_ingles(cliente)
    palavra = nova_palavra(cliente, idioma["id"], "hello").json()
    depois = cliente.post(f"/api/palavras/{palavra['id']}/revisao", json={"nota": 2, "modo": "escolha"}).json()
    assert (depois["repeticoes"], depois["intervalo"], depois["proxima_revisao"]) == (1, 1, AMANHA)
    assert fila(cliente, idioma["id"])["itens"] == []


def test_cota_de_novas_vale_para_o_dia_todo(cliente):
    idioma = criar_ingles(cliente)
    ids = [nova_palavra(cliente, idioma["id"], f"palavra{i}").json()["id"] for i in range(5)]
    assert fila(cliente, idioma["id"], novas=3)["novas"] == 3
    cliente.post(f"/api/palavras/{ids[0]}/revisao", json={"nota": 2})
    cliente.post(f"/api/palavras/{ids[1]}/revisao", json={"nota": 0})
    # Duas das 3 novas de hoje já começaram: sobra 1, mesmo recarregando.
    resposta = fila(cliente, idioma["id"], novas=3)
    assert resposta["novas"] == 1 and resposta["novas_esperando"] == 2 and resposta["total"] == 5


def test_atrasadas_vem_primeiro_e_a_mais_antiga_antes(cliente):
    antiga = (date.today() - timedelta(days=5)).isoformat()
    cliente.post("/api/importar", json=backup_com_estado([
        {"termo": "nova"},
        {"termo": "ontem", "repeticoes": 1, "intervalo": 1, "proxima_revisao": ONTEM},
        {"termo": "antiga", "repeticoes": 2, "intervalo": 6, "proxima_revisao": antiga},
        {"termo": "futura", "repeticoes": 1, "intervalo": 1, "proxima_revisao": AMANHA},
    ]))
    idioma_id = cliente.get("/api/idiomas").json()[0]["id"]
    resposta = fila(cliente, idioma_id)
    assert [i["termo"] for i in resposta["itens"]] == ["antiga", "ontem", "nova"]
    assert (resposta["devidas"], resposta["novas"]) == (2, 1)


def test_resposta_invalida(cliente):
    idioma = criar_ingles(cliente)
    palavra = nova_palavra(cliente, idioma["id"], "hello").json()
    assert cliente.post(f"/api/palavras/{palavra['id']}/revisao", json={"nota": 4}).status_code == 422
    assert cliente.post(f"/api/palavras/{palavra['id']}/revisao", json={"nota": 2, "modo": "x"}).status_code == 422
    assert cliente.post("/api/palavras/999/revisao", json={"nota": 2}).status_code == 404


def test_apagar_palavra_apaga_o_historico(cliente):
    idioma = criar_ingles(cliente)
    palavra = nova_palavra(cliente, idioma["id"], "hello").json()
    cliente.post(f"/api/palavras/{palavra['id']}/revisao", json={"nota": 2})
    assert cliente.delete(f"/api/palavras/{palavra['id']}").status_code == 204  # ON DELETE CASCADE
    assert cliente.get("/api/exportar").json()["revisoes"] == []


def test_backup_leva_estado_e_historico_das_revisoes(cliente):
    idioma = criar_ingles(cliente)
    palavra = nova_palavra(cliente, idioma["id"], "hello").json()
    cliente.post(f"/api/palavras/{palavra['id']}/revisao", json={"nota": 3, "modo": "digitar"})
    exportado = cliente.get("/api/exportar").json()
    assert exportado["revisoes"] == [{"palavra_id": palavra["id"], "feita_em": HOJE, "nota": 3, "modo": "digitar"}]

    cliente.post("/api/importar", json=exportado)  # ids novos: o histórico tem de seguir a palavra
    reimportado = cliente.get("/api/exportar").json()
    nova = reimportado["palavras"][0]
    assert (nova["repeticoes"], nova["intervalo"], nova["facilidade"]) == (1, 2, 2.6)
    assert reimportado["revisoes"] == [{"palavra_id": nova["id"], "feita_em": HOJE, "nota": 3, "modo": "digitar"}]


# ---------- Treino conta para o checklist/streak ----------

def test_terminar_treino_marca_a_atividade_do_dia(cliente):
    idioma = criar_ingles(cliente)
    resposta = cliente.post("/api/treino", json={"idioma_id": idioma["id"], "modo": "ouvir"}).json()
    assert resposta == {"atividade": "Vocabulário", "marcou_agora": True}
    # Uma segunda rodada no mesmo dia não duplica nem dá erro.
    de_novo = cliente.post("/api/treino", json={"idioma_id": idioma["id"], "modo": "escolha"}).json()
    assert de_novo == {"atividade": "Vocabulário", "marcou_agora": False}
    registros = cliente.get("/api/registros", params={"inicio": HOJE}).json()
    assert len(registros) == 1 and registros[0]["idioma_id"] == idioma["id"]
    assert cliente.get("/api/streak").json()["atual"] == 1


def test_modos_falar_e_ditado_marcam_outras_atividades(cliente):
    idioma = criar_ingles(cliente)
    assert cliente.post("/api/treino", json={"idioma_id": idioma["id"], "modo": "falar"}).json()["atividade"] == "Falar em voz alta"
    assert cliente.post("/api/treino", json={"idioma_id": idioma["id"], "modo": "ditado"}).json()["atividade"] == "Escrever frases"
    assert cliente.post("/api/treino", json={"idioma_id": idioma["id"], "modo": "leitura"}).json()["atividade"] == "Ler um texto curto"
    assert cliente.post("/api/treino", json={"idioma_id": idioma["id"], "modo": "verbos"}).json()["atividade"] == "Escrever frases"
    assert cliente.post("/api/treino", json={"idioma_id": idioma["id"], "modo": "genero"}).json()["atividade"] == "Vocabulário"
    assert cliente.post("/api/treino", json={"idioma_id": idioma["id"], "modo": "escuta"}).json()["atividade"] == "Ouvir áudio ou podcast"
    assert cliente.post("/api/treino", json={"idioma_id": idioma["id"], "modo": "casos"}).json()["atividade"] == "Escrever frases"


def test_treino_invalido(cliente):
    idioma = criar_ingles(cliente)
    assert cliente.post("/api/treino", json={"idioma_id": idioma["id"], "modo": "x"}).status_code == 422
    assert cliente.post("/api/treino", json={"idioma_id": 999, "modo": "cartao"}).status_code == 404


def test_estatisticas_da_revisao(cliente):
    antiga = (date.today() - timedelta(days=3)).isoformat()
    em_dois_dias = (date.today() + timedelta(days=2)).isoformat()
    cliente.post("/api/importar", json=backup_com_estado([
        {"termo": "nova"},
        {"termo": "atrasada", "repeticoes": 1, "intervalo": 1, "proxima_revisao": antiga},
        {"termo": "logo", "repeticoes": 2, "intervalo": 6, "proxima_revisao": em_dois_dias},
        {"termo": "madura", "repeticoes": 5, "intervalo": 40, "proxima_revisao": "2099-01-01"},
    ]))
    idioma_id = cliente.get("/api/idiomas").json()[0]["id"]
    ids = {p["termo"]: p["id"] for p in cliente.get("/api/palavras", params={"idioma_id": idioma_id}).json()}
    cliente.post(f"/api/palavras/{ids['atrasada']}/revisao", json={"nota": 0})
    cliente.post(f"/api/palavras/{ids['nova']}/revisao", json={"nota": 2})

    e = cliente.get("/api/revisao/estatisticas").json()
    assert e["por_dia"] == [{"data": HOJE, "idioma_id": idioma_id, "revisoes": 2, "acertos": 1}]
    # As duas revisadas hoje voltam amanhã; "logo" vence em 2 dias; a madura fica fora dos 14 dias.
    assert e["previsao"] == [
        {"data": AMANHA, "idioma_id": idioma_id, "n": 2},
        {"data": em_dois_dias, "idioma_id": idioma_id, "n": 1},
    ]
    assert e["estados"] == [{"idioma_id": idioma_id, "novas": 0, "aprendendo": 3, "maduras": 1}]


def test_tracos_de_um_hanzi(cliente):
    resposta = cliente.get("/api/tracos/人")
    assert resposta.status_code == 200
    assert resposta.json()["caractere"] == "人" and len(resposta.json()["tracos"]) == 2
    assert cliente.get("/api/tracos/龘").status_code == 404  # fora do HSK 1
    assert cliente.get("/api/tracos/ab").status_code == 422  # mais de um caractere
