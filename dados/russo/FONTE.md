# Top 1000 palavras do russo

`top1000.json` é gerado pelo `python -m api.openrussian` (não edite à mão: rodar de novo sobrescreve).

- **Palavras, acento tônico, classe e traduções em inglês:** [OpenRussian.org](https://github.com/Badestrand/russian-dictionary),
  licença [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- **Frequência:** [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (lista `ru_50k` de 2018, feita de
  legendas do OpenSubtitles), licença CC BY-SA 4.0. Mede o russo **falado** (diálogos de filmes e séries).

Como a lista foi montada (veja `api/openrussian.py`):

1. Cada forma da lista de frequência ("знаю", "знал") soma pontos para a palavra base ("знать").
2. Se a forma é a própria palavra base de um verbete, os pontos são só dele ("уже" = "já", não "cobra").
3. Formas com mais de um dono dividem os pontos; no empate, palavras funcionais e verbos vêm antes.
4. Homógrafos viram uma entrada só, com os sentidos do mais usado para o menos usado ("есть": "eat / there is").

Esta lista é derivada das duas fontes e segue a mesma licença: **CC BY-SA 4.0**.
