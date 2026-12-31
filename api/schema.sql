-- Tabelas do LINGUAS no PostgreSQL (mesmo modelo do docs/escopo.md).
-- IF NOT EXISTS: pode rodar toda vez que a API sobe, sem apagar nada.

CREATE TABLE IF NOT EXISTS idioma (
    id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,  -- o banco numera sozinho
    nome  TEXT    NOT NULL CHECK (length(nome) BETWEEN 1 AND 30),
    cor   TEXT    NOT NULL DEFAULT '#263B5B' CHECK (cor ~ '^#[0-9a-fA-F]{6}$'),  -- ~ é expressão regular
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

-- "Inglês" e "inglês" contam como o mesmo idioma: o índice único é sobre o nome em minúsculas.
CREATE UNIQUE INDEX IF NOT EXISTS idioma_nome_unico ON idioma (lower(nome));

CREATE TABLE IF NOT EXISTS atividade (
    id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome  TEXT    NOT NULL UNIQUE,
    ordem INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS registro (
    id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    data         DATE    NOT NULL,  -- tipo de data de verdade (no SQLite era texto)
    idioma_id    INTEGER NOT NULL REFERENCES idioma (id),
    atividade_id INTEGER NOT NULL REFERENCES atividade (id),
    minutos      INTEGER CHECK (minutos IS NULL OR minutos BETWEEN 0 AND 600),
    nota         TEXT    NOT NULL DEFAULT '',
    UNIQUE (data, idioma_id, atividade_id)  -- a mesma atividade não é marcada duas vezes no dia
);

-- Acelera as buscas por data (calendário e streak).
CREATE INDEX IF NOT EXISTS registro_data ON registro (data);

-- ---------- Fase 4: vocabulário e metas ----------

-- Migração: acrescenta a coluna em bancos que já existiam, sem apagar nada.
-- Meta de palavras novas por semana (0 = sem meta).
ALTER TABLE idioma ADD COLUMN IF NOT EXISTS meta_semanal INTEGER NOT NULL DEFAULT 0
    CHECK (meta_semanal BETWEEN 0 AND 500);

-- ---------- Fase 7: símbolo do carimbo ----------
-- O que aparece dentro do carimbo do passaporte (ex.: 中, FR). Vazio = as iniciais do nome.
-- char_length conta caracteres (中 é 1), não bytes.
ALTER TABLE idioma ADD COLUMN IF NOT EXISTS simbolo TEXT NOT NULL DEFAULT ''
    CHECK (char_length(simbolo) <= 3);

CREATE TABLE IF NOT EXISTS palavra (
    id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    idioma_id INTEGER NOT NULL REFERENCES idioma (id),
    termo     TEXT    NOT NULL CHECK (length(termo) BETWEEN 1 AND 80),
    traducao  TEXT    NOT NULL DEFAULT '' CHECK (length(traducao) <= 200),
    nota      TEXT    NOT NULL DEFAULT '',
    criada_em DATE    NOT NULL  -- sem DEFAULT CURRENT_DATE: a data vem da API, no fuso certo
);

-- A mesma palavra não entra duas vezes no mesmo idioma ("Hello" e "hello" contam como iguais).
CREATE UNIQUE INDEX IF NOT EXISTS palavra_unica ON palavra (idioma_id, lower(termo));
-- Acelera a contagem de palavras da semana.
CREATE INDEX IF NOT EXISTS palavra_criada_em ON palavra (criada_em);

-- ---------- Fase 8: catálogo do HSK ----------
-- Dado de REFERÊNCIA (a "biblioteca"): vem do arquivo dados/hsk/ e não conta para a meta.
-- O que você aprendeu de fato continua na tabela palavra (a "estante").
CREATE TABLE IF NOT EXISTS hsk (
    id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    hanzi    TEXT     NOT NULL,
    pinyin   TEXT     NOT NULL,
    traducao TEXT     NOT NULL CHECK (length(traducao) <= 200),
    nivel    SMALLINT NOT NULL CHECK (nivel BETWEEN 1 AND 6),
    UNIQUE (hanzi, nivel)  -- a mesma palavra não aparece duas vezes no mesmo nível
);

-- Lista de francês por nível do Quadro Europeu (A1, A2...). Separada do HSK de propósito:
-- o chinês tem pinyin, o francês tem tema; cada tabela guarda o que faz sentido para o idioma.
CREATE TABLE IF NOT EXISTS lista_frances (
    id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    termo    TEXT NOT NULL,  -- substantivos com artigo: "le livre", "la maison"
    traducao TEXT NOT NULL CHECK (length(traducao) <= 200),
    tema     TEXT NOT NULL,
    nivel    TEXT NOT NULL CHECK (nivel IN ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
    UNIQUE (termo, nivel)
);

-- ---------- Dicionário chinês-inglês (CC-CEDICT, ~125 mil verbetes) ----------
-- Carregado à mão com: python -m api.cedict  (vazio até lá; a busca só devolve lista vazia).
-- pg_trgm: extensão que quebra textos em trios de letras ("hel", "ell", "llo") e permite
-- um índice que acelera buscas por trecho, como ILIKE '%hello%'.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS dicionario_zh (
    id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    tradicional  TEXT NOT NULL,
    simplificado TEXT NOT NULL,
    pinyin       TEXT NOT NULL,  -- com acentos: "nǐhǎo"
    pinyin_busca TEXT NOT NULL,  -- só letras: "nihao" (para buscar sem digitar os tons)
    significados TEXT NOT NULL   -- em inglês, separados por "; "
);

-- text_pattern_ops: deixa o índice servir também para buscas pelo começo (LIKE '你%').
CREATE INDEX IF NOT EXISTS dicionario_zh_simplificado ON dicionario_zh (simplificado text_pattern_ops);
CREATE INDEX IF NOT EXISTS dicionario_zh_tradicional ON dicionario_zh (tradicional text_pattern_ops);
CREATE INDEX IF NOT EXISTS dicionario_zh_pinyin ON dicionario_zh (pinyin_busca text_pattern_ops);
-- GIN + trigramas: busca por trecho dentro dos significados em inglês.
CREATE INDEX IF NOT EXISTS dicionario_zh_significados ON dicionario_zh USING gin (significados gin_trgm_ops);

-- As 1000 palavras mais usadas do russo (dados/russo/top1000.json, carregado quando a API sobe).
CREATE TABLE IF NOT EXISTS lista_russo (
    id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    posicao   INTEGER NOT NULL UNIQUE,   -- 1 = a mais usada
    palavra   TEXT NOT NULL UNIQUE,      -- como se escreve (é o que vai para o vocabulário)
    acentuada TEXT NOT NULL,             -- com o acento tônico: хоте́ть
    classe    TEXT NOT NULL,
    traducao  TEXT NOT NULL              -- em inglês
);

-- Dicionário russo-inglês do OpenRussian.org (carregado por: python -m api.openrussian).
-- posicao: lugar no ranking de frequência (1 = a mais usada); NULL = não apareceu na lista.
CREATE TABLE IF NOT EXISTS dicionario_ru (
    id           INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    palavra      TEXT NOT NULL,      -- como se escreve (sem acento tônico)
    acentuada    TEXT NOT NULL,      -- com o acento tônico marcado: челове́к
    classe       TEXT NOT NULL,      -- substantivo, verbo, adjetivo ou outro
    detalhe      TEXT NOT NULL DEFAULT '',  -- gênero do substantivo, aspecto e par do verbo
    significados TEXT NOT NULL,      -- em inglês
    busca        TEXT NOT NULL,      -- minúsculas, sem acento, ё -> е
    posicao      INTEGER
);
CREATE INDEX IF NOT EXISTS dicionario_ru_busca ON dicionario_ru (busca text_pattern_ops);
CREATE INDEX IF NOT EXISTS dicionario_ru_significados ON dicionario_ru USING gin (significados gin_trgm_ops);
CREATE INDEX IF NOT EXISTS dicionario_ru_posicao ON dicionario_ru (posicao);

-- ---------- Curso A1: dias concluídos do roteiro de 28 dias ----------
-- O conteúdo do curso é fixo (dados/*/curso-a1.json); no banco fica só o SEU progresso.
-- Chave primária composta: cada dia aparece no máximo uma vez por idioma.
CREATE TABLE IF NOT EXISTS curso_dia (
    idioma_id    INTEGER  NOT NULL REFERENCES idioma (id),
    dia          SMALLINT NOT NULL CHECK (dia BETWEEN 1 AND 28),
    concluido_em DATE     NOT NULL,
    PRIMARY KEY (idioma_id, dia)
);

-- ---------- Curso A1: resultado de cada questão dos exercícios (caderno de erros) ----------
-- Guarda só o ÚLTIMO resultado de cada questão: o "Acertei"/"Errei" que você marcou e quando.
-- Daí saem a nota de cada dia (quantas certas) e o caderno de erros (as que estão erradas).
-- Uma questão errada volta no caderno a partir do dia seguinte; acertá-la tira do caderno.
CREATE TABLE IF NOT EXISTS curso_questao (
    idioma_id     INTEGER  NOT NULL REFERENCES idioma (id),
    dia           SMALLINT NOT NULL CHECK (dia BETWEEN 1 AND 28),
    numero        SMALLINT NOT NULL CHECK (numero BETWEEN 1 AND 30),
    certa         BOOLEAN  NOT NULL,
    respondida_em DATE     NOT NULL,
    PRIMARY KEY (idioma_id, dia, numero)
);

-- ---------- Revisão espaçada (SM-2, regras em api/revisao.py) ----------
-- "Estado + histórico": as colunas em palavra dizem O QUE revisar hoje; a tabela revisao guarda
-- cada resposta (para estatísticas futuras). DEFAULT: as palavras que já existem viram "novas".
ALTER TABLE palavra ADD COLUMN IF NOT EXISTS repeticoes INTEGER NOT NULL DEFAULT 0 CHECK (repeticoes >= 0);
ALTER TABLE palavra ADD COLUMN IF NOT EXISTS intervalo  INTEGER NOT NULL DEFAULT 0 CHECK (intervalo >= 0);
ALTER TABLE palavra ADD COLUMN IF NOT EXISTS facilidade DOUBLE PRECISION NOT NULL DEFAULT 2.5 CHECK (facilidade >= 1.3);
-- NULL = palavra nova, nunca revisada.
ALTER TABLE palavra ADD COLUMN IF NOT EXISTS proxima_revisao DATE;
CREATE INDEX IF NOT EXISTS palavra_proxima_revisao ON palavra (idioma_id, proxima_revisao);

CREATE TABLE IF NOT EXISTS revisao (
    id         INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- ON DELETE CASCADE: apagar a palavra apaga junto o histórico dela.
    palavra_id INTEGER  NOT NULL REFERENCES palavra (id) ON DELETE CASCADE,
    feita_em   DATE     NOT NULL,
    nota       SMALLINT NOT NULL CHECK (nota BETWEEN 0 AND 3),  -- 0 errei, 1 difícil, 2 bom, 3 fácil
    modo       TEXT     NOT NULL CHECK (modo IN ('cartao', 'escolha', 'digitar', 'ouvir'))
);
CREATE INDEX IF NOT EXISTS revisao_palavra ON revisao (palavra_id, feita_em);

-- Frase de exemplo: a frase do texto onde você achou a palavra (Leitura). Aparece no cartão da revisão.
-- ADD COLUMN IF NOT EXISTS: bancos antigos ganham a coluna vazia, sem perder nada.
ALTER TABLE palavra ADD COLUMN IF NOT EXISTS exemplo TEXT NOT NULL DEFAULT '' CHECK (length(exemplo) <= 300);

-- Atividades padrão, só se a tabela estiver vazia (um backup importado pode ter as suas).
INSERT INTO atividade (nome, ordem)
SELECT nome, ordem
FROM (VALUES
    ('Vocabulário', 1),
    ('Ouvir áudio ou podcast', 2),
    ('Ler um texto curto', 3),
    ('Escrever frases', 4),
    ('Falar em voz alta', 5)
) AS padrao (nome, ordem)
WHERE NOT EXISTS (SELECT 1 FROM atividade);
