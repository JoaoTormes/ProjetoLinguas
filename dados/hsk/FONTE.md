# Lista do HSK (catálogo de palavras)

- `hsk20-nivel1.json`: as 150 palavras do HSK 2.0, nível 1.
- `hsk20-nivel2.json`: as 147 palavras novas do nível 2 (nenhuma repete o nível 1).

Os dois estão **sem nenhuma alteração** (dado bruto).
A API lê estes arquivos quando sobe e grava o resultado na tabela `hsk` (veja `api/hsk.py`).

## Origem e licenças

- **Lista de palavras:** [complete-hsk-vocabulary](https://github.com/drkameleon/complete-hsk-vocabulary),
  de drkameleon, arquivos `wordlists/exclusive/old/1.json` e `2.json`. Licença **MIT**.
- **Traduções (inglês):** vêm do dicionário [CC-CEDICT](https://cc-cedict.org/), licença
  **CC BY-SA 4.0**: é preciso citar a fonte, e uma versão modificada redistribuída deve usar a mesma licença.

Ajustes feitos no LINGUAS (em `api/hsk.py`, dicionário `CORRECOES`): para cerca de 35 palavras do nível 1
e 45 do nível 2, a leitura ou a tradução foi trocada à mão pelo sentido usado no HSK. Os arquivos brutos aqui não mudam.

Nível 1 baixado em 10/12/2026; nível 2 em 31/12/2026.
