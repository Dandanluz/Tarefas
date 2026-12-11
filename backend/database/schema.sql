CREATE TABLE users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    nome VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,

    senha_hash TEXT NOT NULL
);

CREATE TABLE tarefas (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    titulo VARCHAR(150) NOT NULL,
    descricao TEXT,

    data_vencimento DATE,

    concluida BOOLEAN DEFAULT FALSE,

    criada_em TIMESTAMPTZ DEFAULT NOW(),

    user_id BIGINT NOT NULL REFERENCES users(id)
);

CREATE TABLE eventos (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    titulo VARCHAR(150) NOT NULL,
    descricao TEXT,

    inicio TIMESTAMPTZ NOT NULL,
    fim TIMESTAMPTZ,

    dia_inteiro BOOLEAN DEFAULT FALSE,

    criado_em TIMESTAMPTZ DEFAULT NOW(),

    CONSTRAINT evento_periodo_valido
        CHECK (fim IS NULL OR fim > inicio),

    user_id BIGINT NOT NULL REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS RefreshTokens (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash CHAR(64) UNIQUE NOT NULL,
    familia UUID NOT NULL,
    expira_em TIMESTAMPTZ NOT NULL,
    revogado_em TIMESTAMPTZ,
    criado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_admin ON RefreshTokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_familia ON RefreshTokens(familia);