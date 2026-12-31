"""Professor de idiomas com IA local (Ollama), sem internet e sem chave de API.

O Ollama roda no Windows e oferece uma API HTTP em localhost:11434. Esta API (FastAPI) manda para ele
as instruções e a frase do aluno, e pede a resposta num JSON com formato fixo ("structured output"):
assim o site mostra a correção organizada e o modelo tem menos espaço para enrolar.

Configuração (variáveis de ambiente):
- OLLAMA_URL: onde o Ollama responde. Padrão http://127.0.0.1:11434. No Docker, o docker-compose.yml
  usa http://host.docker.internal:11434 (o "localhost" do Windows visto de dentro do container).
- OLLAMA_MODELO: qual modelo usar. Padrão qwen3:8b (cabe nos 8 GB de uma RTX 3060 Ti).

Usa só a biblioteca padrão (urllib), como o api/hanzi.py: não precisa instalar nada.
"""

import json
import os
import re
import urllib.error
import urllib.request

from pydantic import BaseModel, Field, ValidationError

URL_PADRAO = "http://127.0.0.1:11434"
MODELO_PADRAO = "qwen3:8b"
ESPERA = 180  # segundos: a primeira pergunta carrega o modelo na placa de vídeo e demora mais


class Erro(BaseModel):
    trecho_original: str = Field(description="o trecho errado, copiado EXATAMENTE como está na frase do aluno")
    correcao: str = Field(description="como o trecho fica corrigido")
    explicacao: str = Field(description="por que, em português do Brasil, em uma frase curta")


class Correcao(BaseModel):
    """O formato que o modelo é obrigado a devolver (vira o JSON Schema mandado ao Ollama)."""

    correta: bool = Field(description="true se a frase original já estava correta")
    corrigida: str = Field(description="a frase inteira corrigida, no idioma estudado")
    erros: list[Erro] = Field(description="um item para cada erro; lista vazia se a frase estava correta")
    dica: str = Field(description="uma dica curta em português para o aluno (pode ser vazia)")


# Erros típicos de brasileiro iniciante, tirados dos planos do curso (docs/planos/). Dar esse contexto
# ao modelo ("grounding") faz ele procurar o que importa em vez de inventar.
ARMADILHAS = {
    "frances": [
        "idade e fome/sede/frio usam avoir (J'ai 30 ans, J'ai faim), nunca être",
        "elisão obrigatória antes de vogal ou h mudo: je -> j' (j'habite, j'ai), le/la -> l', ne -> n', de -> d', que -> qu'",
        "profissão depois de être vai sem artigo (Il est médecin)",
        "partitivo com comida (du pain, de la salade, de l'eau) e de na negação (Je n'ai pas de voiture)",
        "à + le = au, à + les = aux; de + le = du",
        "gênero diferente do português (la voiture, le voyage, la banque, le lit)",
    ],
    "russo": [
        "não existe o verbo ser/estar no presente (Я студе́нт, não Я есть студе́нт)",
        "objeto direto vai no acusativo: feminino -а -> -у (Я хочу́ во́ду, Я люблю́ ма́му)",
        "depois de нет e de у меня нет vem o genitivo (У меня́ нет сестры́)",
        "lugar com в/на + prepositivo (в Москве́, на рабо́те); direção com в/на + acusativo (в шко́лу)",
        "concordância de gênero do possessivo e do adjetivo (моя́ сестра́, мой брат, моё и́мя)",
        "conjugação do verbo com a pessoa (я рабо́таю, ты рабо́таешь, они́ рабо́тают)",
    ],
    "mandarim": [
        "是 não vai antes de adjetivo: 我很高兴, não 我是很高兴",
        "tempo e lugar vêm antes do verbo (我明天在家工作)",
        "classificador entre número e substantivo (一个人, 三本书)",
        "negação: 不 no presente/futuro, 没 para o passado e com 有 (我没有钱)",
        "pergunta com 吗 no fim não muda a ordem das palavras",
    ],
}


def chave_idioma(idioma: str) -> str | None:
    nome = idioma.lower()
    if "franc" in nome or "franç" in nome:
        return "frances"
    if "russ" in nome or "русск" in nome:
        return "russo"
    if "mandar" in nome or "chin" in nome or "中" in nome:
        return "mandarim"
    return None


class ProfessorIndisponivel(Exception):
    """O Ollama não respondeu (desligado, modelo não baixado, resposta fora do formato)."""


def instrucoes(idioma: str) -> str:
    """O "system prompt": quem o modelo é, as regras da tarefa e os erros típicos para procurar."""
    texto = (
        f"Você é um professor paciente de {idioma} para um aluno brasileiro de nível iniciante (A1). "
        f"O aluno vai mandar uma frase em {idioma}. Sua tarefa:\n"
        "1. Verifique a frase palavra por palavra: gramática, ortografia, concordância e escolha de palavras.\n"
        f"2. Se houver erros, escreva a frase inteira corrigida em {idioma}, mudando o mínimo possível.\n"
        "3. Para cada erro, copie o trecho errado EXATAMENTE como o aluno escreveu, diga a correção e explique "
        "em português do Brasil, em uma frase curta.\n"
        "Regras: só aponte erros que estão na frase; não fale de palavras que o aluno não escreveu. "
        "Se a frase estiver certa, diga que está certa e devolva a lista de erros vazia. "
        "Não troque palavras certas por sinônimos só por gosto. "
        f"Se o texto não estiver em {idioma}, diga isso na dica e devolva a frase como veio."
    )
    armadilhas = ARMADILHAS.get(chave_idioma(idioma) or "")
    if armadilhas:
        texto += "\nErros comuns de brasileiros nesse nível, para conferir com atenção:\n" + "\n".join(f"- {a}" for a in armadilhas)
    return texto


def filtrar(frase: str, correcao: Correcao) -> dict:
    """Confere a resposta da IA com código: descarta "erros" cujo trecho não aparece na frase do aluno.

    Modelos pequenos às vezes inventam erros (ex.: falar de uma preposição que não existe na frase).
    Se o trecho citado não está no que o aluno escreveu, a explicação não se refere à frase dele.
    """
    def normal(t: str) -> str:
        """Minúsculas, sem acento tônico do russo, pontuação vira espaço, espaços simples."""
        t = t.lower().replace("\u0301", "")
        return " ".join(re.sub(r"[^\w']+", " ", t).split())

    def aparece(trecho: str) -> bool:
        t = normal(trecho)
        if not t:
            return False
        if re.search(r"[\u4e00-\u9fff]", t):  # chinês não separa palavras com espaço: basta estar dentro
            return t in normal(frase)
        # Palavras inteiras: "в" NÃO aparece em "Я хочу вода" (só como pedaço de "вода").
        return f" {t} " in f" {normal(frase)} "

    original = normal(frase)
    erros = [e for e in correcao.erros if aparece(e.trecho_original)]
    descartados = len(correcao.erros) - len(erros)
    corrigida = correcao.corrigida.strip() or frase
    # Só conta como certa se não sobrou nenhum erro E a frase corrigida é igual à original
    # (o modelo às vezes diz "correta: true" e mesmo assim lista erros, ou o contrário).
    correta = not erros and normal(corrigida) == original
    if correta:
        corrigida = frase
    return {"correta": correta, "corrigida": corrigida, "erros": [e.model_dump() for e in erros],
            "dica": correcao.dica.strip(), "descartados": descartados}


def pedir(url: str, corpo: dict, modelo: str, tentativas: int = 2) -> dict:
    """POST /api/chat no Ollama. Traduz as falhas em mensagens que o aluno entende."""
    pedido = urllib.request.Request(
        f"{url}/api/chat", data=json.dumps(corpo).encode(), headers={"Content-Type": "application/json"}
    )
    for tentativa in range(1, tentativas + 1):
        try:
            with urllib.request.urlopen(pedido, timeout=ESPERA) as resposta:
                return json.load(resposta)
        except urllib.error.HTTPError as erro:  # o Ollama respondeu, mas com erro
            detalhe = erro.read().decode(errors="replace")
            if "not found" in detalhe:
                raise ProfessorIndisponivel(f"O modelo {modelo} não está baixado. No terminal: ollama pull {modelo}")
            # Falha passageira da placa de vídeo (vimos "CUDA error" nos testes): tenta mais uma vez.
            if "CUDA" in detalhe and tentativa < tentativas:
                continue
            raise ProfessorIndisponivel(f"O Ollama falhou ao rodar o modelo ({erro.code}). Tente de novo. Detalhe: {detalhe[:160]}")
        except (urllib.error.URLError, TimeoutError, OSError):  # ninguém respondeu no endereço
            raise ProfessorIndisponivel("O Ollama não está rodando. Abra o Ollama no Windows e tente de novo.")
    raise ProfessorIndisponivel("O Ollama não respondeu.")  # (não chega aqui: o laço sempre retorna ou levanta)


def corrigir(idioma: str, frase: str, url: str | None = None, modelo: str | None = None) -> dict:
    """Pede ao Ollama a correção da frase e devolve um dicionário no formato de Correcao (mais o modelo usado)."""
    url = (url or os.environ.get("OLLAMA_URL") or URL_PADRAO).rstrip("/")
    modelo = modelo or os.environ.get("OLLAMA_MODELO") or MODELO_PADRAO
    corpo = {
        "model": modelo,
        "messages": [
            {"role": "system", "content": instrucoes(idioma)},
            {"role": "user", "content": frase},
        ],
        "stream": False,  # a resposta vem inteira de uma vez (mais simples que ir mostrando aos poucos)
        # O qwen3 pode "pensar" antes de responder: fica mais lento (5 a 20 s), mas nos testes acertou bem mais.
        "think": True,
        "format": Correcao.model_json_schema(),  # o Ollama força a saída a seguir este JSON Schema
        "options": {"temperature": 0.2},  # pouca criatividade: queremos correção, não poesia
    }
    dados = pedir(url, corpo, modelo)
    try:
        correcao = Correcao.model_validate_json(dados["message"]["content"])
    except (KeyError, ValidationError):
        raise ProfessorIndisponivel("O modelo respondeu fora do formato esperado. Tente de novo.")
    return {**filtrar(frase, correcao), "modelo": modelo}


def situacao(url: str | None = None, modelo: str | None = None) -> dict:
    """Responde rápido (2 s) se o Ollama está de pé e se o modelo está baixado, sem rodar o modelo."""
    url = (url or os.environ.get("OLLAMA_URL") or URL_PADRAO).rstrip("/")
    modelo = modelo or os.environ.get("OLLAMA_MODELO") or MODELO_PADRAO
    try:
        with urllib.request.urlopen(f"{url}/api/tags", timeout=2) as resposta:
            nomes = [m["name"] for m in json.load(resposta).get("models", [])]
    except (urllib.error.URLError, TimeoutError, OSError, ValueError, KeyError):
        return {"disponivel": False, "modelo": modelo, "motivo": "O Ollama não está rodando. Abra o Ollama no Windows."}
    if modelo not in nomes:
        return {"disponivel": False, "modelo": modelo, "motivo": f"O modelo {modelo} não está baixado. No terminal: ollama pull {modelo}"}
    return {"disponivel": True, "modelo": modelo, "motivo": ""}

