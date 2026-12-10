# Imagem do LINGUAS em dois estágios ("multi-stage build").
# Cada linha é uma "camada"; o Docker reaproveita as que não mudaram.

# ---------- Estágio 1: compilar o site React ----------
# Imagem com Node só para gerar o frontend/dist. Nada deste estágio vai para a imagem final,
# a não ser a pasta dist que copiamos lá embaixo (o node_modules fica para trás).
FROM node:24-slim AS front
WORKDIR /front

# Primeiro só package.json e package-lock.json: enquanto eles não mudarem,
# o Docker reaproveita a camada do npm ci (a mais demorada).
COPY frontend/package.json frontend/package-lock.json ./
# npm ci: instala exatamente as versões do package-lock.json (reprodutível)
RUN npm ci

COPY frontend/ ./
RUN npm run build


# ---------- Estágio 2: a imagem que roda de verdade (API + site pronto) ----------
# Linux enxuto com Python 3.12 já instalado.
FROM python:3.12-slim

# Pasta de trabalho dentro do container.
WORKDIR /app

# Primeiro só o requirements.txt: enquanto ele não mudar, o Docker reaproveita
# a camada do pip install e o build fica rápido.
COPY api/requirements.txt api/requirements.txt
RUN pip install --no-cache-dir -r api/requirements.txt

# Depois o código (muda com frequência, por isso vem por último).
COPY api/ api/
# Dados de referência (catálogo do HSK), lidos pela API quando ela sobe.
COPY dados/ dados/
# Só o resultado do estágio 1: HTML, CSS e JS já compilados.
COPY --from=front /front/dist frontend/dist

# Não rodar como root dentro do container (boa prática de segurança).
RUN useradd --create-home linguas
USER linguas

# Porta em que a API escuta dentro do container.
EXPOSE 8000

# 0.0.0.0: aceita conexões vindas de fora do container (127.0.0.1 só aceitaria de dentro).
CMD ["python", "-m", "uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]
