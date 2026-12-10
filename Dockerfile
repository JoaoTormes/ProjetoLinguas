# Imagem da API do LINGUAS. Cada linha é uma "camada"; o Docker reaproveita as que não mudaram.

# Ponto de partida: Linux enxuto com Python 3.12 já instalado.
FROM python:3.12-slim

# Pasta de trabalho dentro do container.
WORKDIR /app

# Primeiro só o requirements.txt: enquanto ele não mudar, o Docker reaproveita
# a camada do pip install e o build fica rápido.
COPY api/requirements.txt api/requirements.txt
RUN pip install --no-cache-dir -r api/requirements.txt

# Depois o código (muda com frequência, por isso vem por último).
COPY api/ api/
COPY web/ web/

# Não rodar como root dentro do container (boa prática de segurança).
RUN useradd --create-home linguas
USER linguas

# Porta em que a API escuta dentro do container.
EXPOSE 8000

# 0.0.0.0: aceita conexões vindas de fora do container (127.0.0.1 só aceitaria de dentro).
CMD ["python", "-m", "uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000"]
