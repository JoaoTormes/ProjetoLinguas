# ProjetoLinguas

Site local para acompanhar meu estudo de idiomas: checklist diário e contador de dias seguidos (streak).

## Objetivos

- Estudar idiomas todo dia e enxergar a minha evolução.
- Aprender infraestrutura na prática, uma camada por fase.

## Fases

- [x] 0. Repositório organizado (README, `.gitignore`, escopo)
- [x] 1. MVP no navegador: checklist + streak (HTML, CSS, JavaScript, `localStorage`)
- [x] 2. API em Python (FastAPI + SQLite + pytest)
- [ ] 3. PostgreSQL + Docker Compose
- [ ] 4. Metas de palavras e vocabulário
- [ ] 5. Automação: GitHub Actions (e Airflow, opcional)

O escopo completo está em [docs/escopo.md](docs/escopo.md).

## Como rodar

Precisa de Python 3.12. Na pasta do projeto, no PowerShell:

```powershell
python -m venv .venv                                  # só na primeira vez
.venv\Scripts\Activate.ps1
python -m pip install -r api/requirements.txt         # só na primeira vez
python -m uvicorn api.main:app --reload
```

Depois abra http://localhost:8000 (o site) ou http://localhost:8000/docs (a documentação da API, onde dá para testar cada rota). Para parar o servidor: `Ctrl+C`.

Os dados ficam no arquivo `api/linguas.db` (SQLite), criado na primeira vez que o servidor sobe. Use **Exportar JSON** de vez em quando para ter um backup.

> No Windows 11 com Smart App Control, programas como `pip.exe` e `uvicorn.exe` podem ser bloqueados. Por isso os comandos usam `python -m ...`.

## Testes

```powershell
python -m pytest -v
```

## Estrutura

```
docs/           escopo do projeto
api/            a API (fase 2)
  main.py       rotas da API e servidor do site
  db.py         conexão com o SQLite
  schema.sql    as tabelas
  streak.py     regras do streak
  tests/        testes do pytest
web/            o site
  index.html
  style.css
  datas.js      ajudantes de data do calendário
  app.js        telas e chamadas à API
```
