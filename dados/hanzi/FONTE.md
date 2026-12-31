# Ordem dos traços dos hanzi do HSK 1 e 2

`tracos-hsk.json`: os 346 caracteres das palavras do HSK 1 e 2 (178 + 168), com o contorno e a linha do meio de cada traço,
na ordem de escrita. Gerado por `python -m api.hanzi`.

## Origem e licença

- **Dados:** `graphics.txt` do projeto [Make Me a Hanzi](https://github.com/skishore/makemeahanzi), de Shaunak Kishore,
  derivado das fontes livres Arphic PL KaitiM GB e Arphic PL UKai.
- **Licença:** [Arphic Public License](ARPHICPL.TXT) (cópia sem alterações nesta pasta, como a licença exige).
- **O que mudou:** é um recorte (só os caracteres do HSK 1 e 2) com as chaves renomeadas; o campo `aviso` do JSON
  registra como e quando foi gerado. O arquivo completo é baixado para `dados/hanzi-bruto/` e não vai para o Git.
