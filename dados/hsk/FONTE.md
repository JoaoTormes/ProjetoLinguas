# Lista do HSK (catálogo de palavras)

`hsk20-nivel1.json`: as 150 palavras do HSK 2.0, nível 1, **sem nenhuma alteração** (dado bruto).
A API lê este arquivo quando sobe e grava o resultado na tabela `hsk` (veja `api/hsk.py`).

## Origem e licenças

- **Lista de palavras:** [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary),
  de drkameleon, arquivo `wordlists/exclusive/old/1.json`. Licença **MIT**.
- **Traduções (inglês):** vêm do dicionário [CC-CEDICT](https://cc-cedict.org/), licença
  **CC BY-SA 4.0**: é preciso citar a fonte, e uma versão modificada redistribuída deve usar a mesma licença.

Ajustes feitos no LINGUAS (em `api/hsk.py`, dicionário `CORRECOES`): para cerca de 35 palavras,
a leitura ou a tradução foi trocada à mão pelo sentido usado no HSK 1. O arquivo bruto aqui não muda.

Baixado em 10/12/2026.
