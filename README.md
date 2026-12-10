# ProjetoLinguas

Site local para acompanhar meu estudo de idiomas: checklist diário e contador de dias seguidos (streak).

## Objetivos

- Estudar idiomas todo dia e enxergar a minha evolução.
- Aprender infraestrutura na prática, uma camada por fase.

## Fases

- [x] 0. Repositório organizado (README, `.gitignore`, escopo)
- [x] 1. MVP no navegador: checklist + streak (HTML, CSS, JavaScript, `localStorage`)
- [ ] 2. API em Python (FastAPI + SQLite + pytest)
- [ ] 3. PostgreSQL + Docker Compose
- [ ] 4. Metas de palavras e vocabulário
- [ ] 5. Automação: GitHub Actions (e Airflow, opcional)

O escopo completo está em [docs/escopo.md](docs/escopo.md).

## Como rodar

Abra o arquivo `web/index.html` no navegador (duplo clique). Não precisa instalar nada.

Os dados ficam salvos no `localStorage` do navegador: se trocar de navegador ou limpar os dados dele, o histórico some. Use **Exportar JSON** de vez em quando para ter um backup.

## Estrutura

```
docs/       escopo do projeto
web/        o site (fase 1)
  index.html
  style.css
  streak.js  regras de data e streak (sem mexer na página)
  app.js     telas, checklist e salvamento
```
