# ProjetoLinguas

Site local para acompanhar meu estudo de idiomas: checklist diário e contador de dias seguidos (streak).

## Objetivos

- Estudar idiomas todo dia e enxergar a minha evolução.
- Aprender infraestrutura na prática, uma camada por fase.

## Fases

- [x] 0. Repositório organizado (README, `.gitignore`, escopo)
- [x] 1. MVP no navegador: checklist + streak (HTML, CSS, JavaScript, `localStorage`)
- [x] 2. API em Python (FastAPI + SQLite + pytest)
- [x] 3. PostgreSQL + Docker Compose
- [x] 4. Metas de palavras e vocabulário
- [x] 5. Automação: GitHub Actions e backup do banco
- [x] 6. Site novo em React + TypeScript (Vite, Tailwind, TanStack Query, React Router)
- [x] 7. Visual de "passaporte": carimbos em SVG com símbolo por idioma (ex.: 中), gráficos revisados e ajustes para celular
- [ ] 8. Estudo: catálogos HSK 1 (mandarim) e A1 (francês), áudio com a voz do navegador e abas de pinyin e radicais (feitos); dicionário CC-CEDICT com sugestões ao digitar (feito); russo: alfabeto cirílico, dicionário OpenRussian e catálogo das 1000 palavras mais usadas (feitos); Curso A1 de francês e russo: roteiro de 28 dias, diálogos com áudio, vocabulário por tema, falsos amigos, exercícios (15 por dia, nos 28 dias) com caderno de erros, treino de casos do russo e guia de pronúncia do francês (feito); depois ordem dos traços e revisão espaçada

O escopo completo está em [docs/escopo.md](docs/escopo.md).

## Como rodar

Precisa do **Docker Desktop** aberto. O fuso da API é `America/Sao_Paulo` (troque com `TZ=...` no `.env`). Na pasta do projeto:

```powershell
docker compose up -d --build
```

Depois abra http://localhost:8000 (o site) ou http://localhost:8000/docs (a documentação da API, onde dá para testar cada rota).

| Comando | O que faz |
|---|---|
| `docker compose ps` | mostra o que está rodando |
| `docker compose logs -f api` | acompanha o log da API (`Ctrl+C` sai do log, não para nada) |
| `docker compose down` | para e remove os containers (**os dados ficam** no volume) |
| `docker compose down -v` | idem, **e apaga os dados** (o volume) |
| `docker compose up -d --build` | sobe de novo; o `--build` refaz a imagem se o código mudou |

Os dados ficam no PostgreSQL, num volume do Docker chamado `dados_pg`. Em **Ajustes → Exportar backup** dá para baixar tudo em JSON.

A imagem é montada em dois estágios: um com Node compila o React (`frontend/`) e o final, com Python, leva só o site pronto (`frontend/dist`) junto com a API.

Senhas: sem configurar nada, usuário e senha do banco são `linguas`. Para trocar, copie `.env.example` para `.env` antes da primeira subida.

Para acessar o banco direto (psql, DBeaver, pgAdmin): `localhost`, porta `5433`, banco `linguas`. Ou pelo terminal: `docker compose exec db psql -U linguas linguas`.

## Dicionário chinês (CC-CEDICT)

As sugestões ao digitar uma palavra de chinês vêm de um dicionário com ~125 mil verbetes
([CC-CEDICT](https://cc-cedict.org/), licença CC BY-SA 4.0). Ele não vem no repositório (é grande):
com o banco de pé, rode uma vez na raiz do projeto

```powershell
python -m api.cedict
```

O script baixa o arquivo para `dados/cedict/` (ignorado pelo Git) e grava no PostgreSQL em poucos segundos.
Rodar de novo atualiza o dicionário. Enquanto ele não for carregado, a busca só devolve lista vazia.

## Dicionário russo (OpenRussian)

O mesmo para o russo: ~46 mil verbetes do [OpenRussian.org](https://github.com/Badestrand/russian-dictionary)
(CC BY-SA 4.0), com acento tônico, classe gramatical, gênero e aspecto. Cada palavra ganha uma posição
de frequência, calculada somando as formas flexionadas ("знаю", "знал" contam para "знать") numa lista
feita de legendas de filmes ([FrequencyWords](https://github.com/hermitdave/FrequencyWords), CC BY-SA 4.0).

```powershell
python -m api.openrussian
```

Os arquivos vão para `dados/openrussian/` (ignorado pelo Git). O mesmo comando gera o catálogo
`dados/russo/top1000.json` (as 1000 palavras mais usadas), que **vai** para o Git e é carregado quando a API sobe:
o catálogo funciona mesmo sem rodar a carga do dicionário. Detalhes e créditos em `dados/russo/FONTE.md`.

## Curso A1 (francês e russo)

A aba **Curso A1** do Vocabulário vem de planos de estudo escritos em Markdown, em `docs/planos/`
(os mesmos usados como contexto no Claude Projects, junto com os `instrucoes-*.md`).
Um ETL transforma cada plano num JSON que vai para o Git:

```powershell
python -m api.curso
```

- `docs/planos/plano-frances-a1.md` e `pronuncia-francesa.md` → `dados/frances/curso-a1.json`
- `docs/planos/plano-russo-a1.md` → `dados/russo/curso-a1.json`

A API só lê o JSON (`GET /api/curso/frances`); no banco fica apenas o seu progresso: os dias do roteiro
(tabela `curso_dia`) e o último Acertei/Errei de cada questão dos exercícios (tabela `curso_questao`), os dois no backup.
Com as questões o site mostra a nota de cada dia (no Roteiro, nos Exercícios e nas Estatísticas) e monta o
**Caderno de erros**: as questões erradas voltam a partir do dia seguinte, até você acertar. Editou um plano? Rode o comando de novo: o teste
`test_json_do_git_esta_atualizado` falha se o JSON ficar desatualizado.

A aba **Leitura** (francês, russo e mandarim) tem textos curtos A1 escritos para o projeto (`frontend/src/dados/leituras.ts`;
no mandarim, 5 textos com o vocabulário do HSK 1 e 2 em `leituras-chines.ts`, cortados em palavras pelo glossário).
Toque numa palavra para ver a forma de dicionário (e o pinyin, no mandarim), a tradução e o botão de adicionar ao vocabulário.
A palavra entra junto com a **frase do texto** onde estava, e essa frase aparece no cartão da revisão;
"Terminei de ler" marca "Ler um texto curto" no checklist. Um script de conferência garante que toda palavra
dos textos tem glosa.

A aba **Passado** (francês e russo) explica como se forma o passado (passé composé; no russo, -л/-ла/-ло/-ли) e mostra
30 verbos por língua com o presente ao lado do passado, uma frase de exemplo e o botão de adicionar ao vocabulário.
Os verbos que você já tem aparecem primeiro e marcados. Os dados são os do treino de Verbos (`frontend/src/dados/verbos.ts`).

A aba **Números 1–100** mostra os números de 1 a 100 nas três línguas lado a lado, com áudio e as regras de formação.
Os números são gerados pelas regras de cada língua (`frontend/src/dados/numeros.ts`), não digitados um a um.

No grupo **Dia a dia** da aba Leitura ficam 10 documentos por idioma, desenhados como são de verdade: cardápio,
conversa de WhatsApp, horário de trem, anúncio de apartamento, cartão-postal, ficha de hotel, folheto de
mercado, previsão do tempo, horário de farmácia e placas do metrô. As palavras são clicáveis, e cada documento
termina com 3 perguntas práticas ("Você tem 5 €. Dá para pedir...?"); responder todas marca "Ler um texto curto".
Textos em `frontend/src/dados/cotidiano-frances.ts` e `cotidiano-russo.ts` (formato em `cotidiano.ts`).

## Revisão espaçada (SM-2)

Cada palavra do Vocabulário tem uma data para voltar (`palavra.proxima_revisao`). Quando você
responde, o algoritmo **SM-2** (o mesmo do Anki, com pequenos ajustes) decide quando ela volta:

| Botão   | O que acontece                                                                 |
|---------|--------------------------------------------------------------------------------|
| Errei   | recomeça: volta amanhã (e ainda hoje, no fim da fila da sessão)                 |
| Difícil | intervalo menor que o do "Bom" (×0,8) e a palavra fica mais "difícil"           |
| Bom     | 1 dia, depois 6, depois intervalo × facilidade (começa em 2,5)                  |
| Fácil   | intervalo maior (×1,3) e a palavra fica mais "fácil"                            |

- A conta fica em `api/revisao.py` (função pura, testada em `tests/test_revisao.py`).
- `GET /api/revisao?idioma_id=1` devolve a fila do dia: primeiro as atrasadas, depois até
  **10 palavras novas por dia** (para a revisão não acumular). Cada item traz `previsto`: em quantos dias
  a palavra volta para cada botão (é o texto embaixo dos botões).
- `POST /api/palavras/{id}/revisao` com `{"nota": 0-3, "modo": "cartao"}` grava a resposta no histórico
  (tabela `revisao`) e reagenda a palavra. O histórico também vai no backup.
- A **Revisão rápida** (Hoje e Vocabulário) usa o modo cartão. A página **Treinar** (no menu) faz rodadas de
  10 palavras por modo: primeiro as que a revisão de hoje pede (vão para o SM-2); as vagas que sobram se
  dividem entre outras palavras suas (**treino extra**, não mudam a agenda) e palavras que você ainda não tem,
  do vocabulário do **Curso A1** (francês, russo) ou do **HSK 1 e 2** (chinês), em ordem. Essas têm o botão
  "Adicionar ao meu vocabulário"; sem adicionar, nada é salvo. Além do cartão, tem **Múltipla escolha**, **Digitar** (acento errado conta como "difícil";
  no chinês vale o pinyin sem tons) e **Ouvir** (precisa da voz do idioma no navegador).
- Mais dois modos que não mexem na agenda do SM-2:
  - **Falar:** você fala a palavra e o reconhecimento de voz do navegador confere (Chrome e Edge). Atenção: o
    navegador envia o áudio para o serviço dele (Google no Chrome, Microsoft no Edge); o microfone só liga no botão.
  - **Ditado** (francês e russo): a voz lê uma frase do Curso A1, você escreve e o site marca palavra por palavra
    (certa, só o acento, faltou). Tem o botão "Devagar".
  - **Escuta** (francês e russo): a voz lê um diálogo inteiro (os 4 do Curso A1 + 4 de `frontend/src/dados/escuta.ts`)
    sem mostrar o texto; você ouve cada fala de novo e escolhe a tradução certa, e só no fim vê o diálogo escrito.
  - **Gênero** (francês e russo): a palavra aparece sem artigo e você escolhe masculino, feminino (ou neutro, no
    russo). No francês o gênero vem do artigo do Curso A1; no russo, da terminação, com as exceções marcadas
    na nota (мужчи́на, ко́фе, palavras em -ь). Regras em `frontend/src/genero.ts`.
  - **Verbos** (francês e russo): conjugação no presente e no passado (passé composé; no russo, por gênero) de 30 verbos essenciais em cada idioma
    (`frontend/src/dados/verbos.ts`), com exercício de completar e as tabelas para consulta.
  - **Professor (IA)** (qualquer idioma): você escreve uma frase e uma IA local corrige e explica em português.
    Roda no **Ollama** do Windows (fora do Docker, para usar a placa de vídeo), com o modelo `qwen3:8b` por padrão;
    nada vai para a internet e nada é guardado. A API (`api/professor.py`) pede a resposta num JSON de formato fixo,
    manda junto os erros típicos de cada língua tirados dos planos do curso e **descarta correções que citam palavras
    que não estão na sua frase** (modelos pequenos inventam). Mesmo assim **pode errar**, principalmente no russo.
    Para usar: abra o Ollama e baixe o modelo uma vez (`ollama pull qwen3:8b`). Variáveis: `OLLAMA_URL`, `OLLAMA_MODELO`.
  - **Casos** (só russo): a palavra no genitivo, acusativo ou prepositivo dentro de uma frase (**У меня́ нет ___** + сестра́ → сестры́).
    59 substantivos com as formas escritas à mão, com acento tônico (`frontend/src/dados/casos.ts`), e a tabela para consulta.
- Terminar uma rodada (ou toda a Revisão rápida do dia) **marca a atividade no checklist** e conta para o streak
  (`POST /api/treino`): os modos de palavras e o Gênero marcam "Vocabulário"; Falar, "Falar em voz alta"; Ditado, Verbos e Casos, "Escrever frases";
  a Leitura, "Ler um texto curto"; a Escuta, "Ouvir áudio ou podcast".
- Na página **Estatísticas**, o bloco da revisão mostra as revisões dos próximos 14 dias, a % de acerto e quantas
  palavras estão novas, aprendendo ou maduras (intervalo de 21 dias ou mais) (`GET /api/revisao/estatisticas`).

## Ordem dos traços (chinês)

A aba **Traços** do Vocabulário anima a ordem de escrita dos 346 caracteres do HSK 1 e 2. Os dados vêm do
[Make Me a Hanzi](https://github.com/skishore/makemeahanzi) (Arphic Public License) e seguem o padrão de ETL:

```powershell
python -m api.hanzi
```

baixa o arquivo completo (30 MB) para `dados/hanzi-bruto/` (fora do Git) e grava só o recorte do HSK 1 e 2 em
`dados/hanzi/tracos-hsk.json`. A API serve um caractere por vez: `GET /api/tracos/好`.

## Desenvolvimento sem Docker na API

Útil para editar o Python e ver a mudança na hora (`--reload`). O banco continua no Docker:

```powershell
docker compose up -d db
docker compose stop api                                 # libera a porta 8000
python -m venv .venv                                    # só na primeira vez
.venv\Scripts\Activate.ps1
python -m pip install -r api/requirements.txt           # só na primeira vez
python -m uvicorn api.main:app --reload
```

> No Windows 11 com Smart App Control, programas como `pip.exe` e `uvicorn.exe` podem ser bloqueados. Por isso os comandos usam `python -m ...`.

## Desenvolvimento do site (React)

Com os containers de pé (a API em http://localhost:8000), em outro terminal:

```powershell
cd frontend
npm install        # só na primeira vez (ou quando o package.json mudar)
npm run dev        # abre em http://localhost:5173 e atualiza a cada Ctrl+S
```

O Vite repassa tudo que começa com `/api` para a porta 8000 (veja `frontend/vite.config.ts`). Outros comandos: `npm run lint` (revisão automática) e `npm run build` (checa os tipos do TypeScript e compila para `frontend/dist`). Para o site da porta 8000 refletir as mudanças: `docker compose up -d --build`.

## Testes

Precisam do banco rodando (`docker compose up -d db`). Usam um banco separado, `linguas_teste`, que é apagado a cada teste.

```powershell
python -m pytest -v
```

## Backup do banco

Com o Docker Desktop aberto, na pasta do projeto:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\backup.ps1
```

Gera `backups/linguas-AAAA-MM-DD_HHMM.dump` (fora do Git) e guarda só os 14 mais recentes.

Para restaurar um backup (**substitui os dados atuais**):

```powershell
docker compose cp backups\ARQUIVO.dump db:/tmp/restore.dump
docker compose exec db sh -c 'pg_restore -U "$POSTGRES_USER" -d linguas --clean --if-exists /tmp/restore.dump'
```

## CI (GitHub Actions)

A cada `git push` e a cada pull request, o GitHub roda o `.github/workflows/ci.yml`:

1. **testes:** sobe um PostgreSQL e roda o `pytest`;
2. **frontend:** `npm ci`, lint, checagem de tipos e build do React (roda junto com os testes);
3. **docker:** se os dois passarem, sobe o `docker compose` inteiro e confere se a API e o site React respondem.

O resultado aparece na aba **Actions** do repositório e como ✓ ou ✗ no pull request.

## Estrutura

```
.github/workflows/  CI do GitHub Actions
scripts/backup.ps1  backup do banco
docker-compose.yml  sobe o banco (db) e a API (api)
Dockerfile          a imagem: estágio Node (compila o React) + estágio Python (roda)
.env.example        modelo de senhas
db/init.sql         cria o banco de testes na 1ª subida
docs/               escopo do projeto
  planos/           planos de estudo do Curso A1 (Markdown, também usados no Claude Projects)
api/                a API
  main.py           rotas da API e servidor do site
  db.py             conexão com o PostgreSQL
  schema.sql        as tabelas
  streak.py         regras do streak
  metas.py          semana atual e progresso da meta de palavras
  hsk.py            ETL do catálogo do HSK (python -m api.hsk mostra o resultado)
  frances.py        carga da lista A1 de francês (python -m api.frances mostra o resultado)
  cedict.py         ETL do dicionário CC-CEDICT (python -m api.cedict baixa e carrega)
  openrussian.py    ETL do dicionário russo com frequência (python -m api.openrussian)
  russo.py          carga do catálogo Top 1000 do russo (python -m api.russo mostra a lista)
  revisao.py        revisão espaçada: o SM-2 (quando cada palavra volta)
  hanzi.py          ETL da ordem dos traços: Make Me a Hanzi -> dados/hanzi/tracos-hsk.json (python -m api.hanzi)
  curso.py          ETL do Curso A1: docs/planos/*.md -> dados/*/curso-a1.json (python -m api.curso)
  tests/            testes do pytest
dados/hsk/          lista do HSK (arquivo bruto + FONTE.md com origem e licenças)
dados/frances/      lista A1 de francês (escrita para o projeto, não oficial) e curso-a1.json
dados/hanzi/        ordem dos traços do HSK 1 e 2 (recorte do Make Me a Hanzi + licença Arphic)
dados/russo/        top 1000 do russo (gerado pelo api/openrussian.py + FONTE.md com créditos) e curso-a1.json
frontend/           o site em React + TypeScript (Vite)
  vite.config.ts    plugins e proxy /api → porta 8000
  src/main.tsx      ponto de entrada: rotas e cache das consultas
  src/api.ts        tipos das respostas e chamadas à API
  src/datas.ts      ajudantes de data (sempre no horário local)
  src/revisao.ts    fila da sessão de revisão, rodadas e correção dos modos de treino (inclui Falar e Ditado)
  src/reconhecimento.ts  reconhecimento de voz do navegador (modo Falar)
  src/genero.ts     gênero dos substantivos (modo Gênero)
  src/hsk.ts        carrega todos os níveis do HSK (1 e 2) de uma vez
  src/dados/        conteúdo escrito à mão: leituras, documentos do dia a dia, verbos, regras do russo...
  src/index.css     paleta, fontes, escala de texto e animação do carimbo (tema do Tailwind)
  src/estilos.ts    classes de botão e de campo usadas em todas as telas
  src/carimbos.ts   texto, formato, inclinação e data de cada carimbo
  src/components/   peças reaproveitadas (layout, checklist, carimbo, revisão...)
  src/pages/        uma tela por arquivo: Hoje, Calendário, Vocabulário, Treinar, Estatísticas, Ajustes
```

## Licença

O **código** do LINGUAS está sob a licença [MIT](LICENSE): pode usar, copiar e modificar, mantendo o aviso de copyright.

Os **dados de terceiros** em `dados/` seguem as licenças de origem (detalhes no `FONTE.md` de cada pasta):

| Pasta | Origem | Licença |
|---|---|---|
| `dados/hsk/` | lista HSK 2.0 (drkameleon) + traduções do CC-CEDICT | MIT (lista) e CC BY-SA 4.0 (traduções) |
| `dados/russo/top1000.json` | OpenRussian + FrequencyWords | CC BY-SA 4.0 |
| `dados/hanzi/tracos-hsk.json` | Make Me a Hanzi (fontes Arphic) | Arphic Public License (`dados/hanzi/ARPHICPL.TXT`) |
| `dados/frances/`, `dados/*/curso-a1.json` | escritos para o projeto | MIT, como o código |

Os arquivos completos (CC-CEDICT, OpenRussian, Make Me a Hanzi) são baixados pelos ETLs e **não** vão para o Git.
