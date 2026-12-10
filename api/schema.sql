-- Tabelas do LINGUAS (mesmo modelo do docs/escopo.md).
-- IF NOT EXISTS: pode rodar várias vezes sem apagar nada.

CREATE TABLE IF NOT EXISTS idioma (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    nome  TEXT    NOT NULL UNIQUE COLLATE NOCASE,  -- "Inglês" e "inglês" contam como o mesmo
    cor   TEXT    NOT NULL DEFAULT '#263B5B',
    ativo INTEGER NOT NULL DEFAULT 1 CHECK (ativo IN (0, 1))  -- SQLite não tem BOOLEAN: 0 ou 1
);

CREATE TABLE IF NOT EXISTS atividade (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    nome  TEXT    NOT NULL UNIQUE,
    ordem INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS registro (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    data         TEXT    NOT NULL CHECK (data GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'),
    idioma_id    INTEGER NOT NULL REFERENCES idioma (id),
    atividade_id INTEGER NOT NULL REFERENCES atividade (id),
    minutos      INTEGER CHECK (minutos IS NULL OR minutos BETWEEN 0 AND 600),
    nota         TEXT    NOT NULL DEFAULT '',
    UNIQUE (data, idioma_id, atividade_id)  -- a mesma atividade não é marcada duas vezes no dia
);

-- Acelera as buscas por data (calendário e streak).
CREATE INDEX IF NOT EXISTS idx_registro_data ON registro (data);

-- Atividades padrão. OR IGNORE: se já existirem, não faz nada.
INSERT OR IGNORE INTO atividade (id, nome, ordem) VALUES
    (1, 'Vocabulário', 1),
    (2, 'Ouvir áudio ou podcast', 2),
    (3, 'Ler um texto curto', 3),
    (4, 'Escrever frases', 4),
    (5, 'Falar em voz alta', 5);
