CREATE TABLE IF NOT EXISTS todos (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO todos (title)
VALUES
    ('Try the todo app'),
    ('Deploy it with Jenkins')
ON CONFLICT DO NOTHING;
