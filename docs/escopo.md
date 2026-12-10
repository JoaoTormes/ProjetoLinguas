# Escopo do projeto LINGUAS

Um site local para marcar o que estudei em cada dia, contar os dias seguidos (streak) e, com o tempo, crescer para metas de vocabulário. Dois objetivos: aprender idiomas e aprender infraestrutura, uma camada de cada vez.

## MVP (fase 1)

Roda no computador, sem login e sem servidor na internet. Responde a duas perguntas: o que estudei hoje, e há quantos dias eu não paro.

**Entra no MVP**

- Cadastrar os idiomas que estudo (nome e cor).
- Lista fixa de atividades por dia: vocabulário, escuta, leitura, escrita, fala.
- Marcar e desmarcar atividades do dia, por idioma.
- Streak atual, recorde e total de dias, calculados a partir das marcações.
- Calendário com os dias estudados.
- Exportar e importar os dados em JSON.

**Fica para depois**

- Metas de palavras e lista de vocabulário (fase 4).
- Login, vários usuários, acesso pelo celular.
- Flashcards com repetição espaçada.
- Publicar na internet.
- Gráficos elaborados.

## Regras do streak

1. **Um dia conta** se tiver pelo menos uma atividade marcada, em qualquer idioma.
2. **Streak atual** são os dias seguidos que terminam hoje.
3. **Hoje ainda vazio não zera:** se ontem foi estudado, o streak conta até ontem e espera até meia-noite.
4. **O recorde** é a maior sequência que existe no histórico.

Usar sempre a **data local** do computador, nunca UTC: em UTC, um estudo feito às 22h no Brasil cairia no dia seguinte.

Exemplos (`X` = estudado, `.` = vazio, o último é hoje):

| Dias       | Streak atual |
|------------|--------------|
| `X . X`    | 1            |
| `X X X`    | 3            |
| `X X .`    | 2            |
| `X . .`    | 0            |

## Fases

| Fase | O site ganha | Aprendo |
|------|--------------|---------|
| 0 | Repositório organizado | Git, GitHub, Markdown |
| 1 | Checklist e streak no navegador | HTML, CSS, JavaScript, datas |
| 2 | API em Python + SQLite | FastAPI, SQL, pytest |
| 3 | PostgreSQL + Docker Compose | containers, volumes, migrações |
| 4 | Metas de palavras | modelagem, consultas SQL |
| 5 | CI e rotinas | GitHub Actions, Airflow (opcional) |

## Dados

O streak não é guardado: é calculado a partir dos registros, para nunca ficar errado.

| Tabela      | Campos                                              | Para que serve |
|-------------|-----------------------------------------------------|----------------|
| `idioma`    | `id, nome, cor, ativo`                              | Os idiomas que estudo |
| `atividade` | `id, nome, ordem`                                   | Os itens do checklist |
| `registro`  | `id, data, idioma_id, atividade_id, minutos, nota`  | Cada item marcado num dia |

Na fase 1 isso vive como JSON no `localStorage`; na fase 2 vira tabelas no banco, com os mesmos nomes.

## Decisões tomadas

- Front da fase 1 em JavaScript puro, sem framework.
- Streak geral (não por idioma) no MVP.
- Minutos estudados: campo opcional.

## O MVP está pronto quando

- Marco uma atividade, fecho o navegador, abro de novo e ela continua lá.
- Os exemplos de streak acima dão o resultado esperado.
- Exporto o JSON, apago os dados, importo e tudo volta.
- O README explica como abrir o projeto.
