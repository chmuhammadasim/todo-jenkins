"use strict";

const express = require("express");
const { Pool } = require("pg");

const PORT = Number(process.env.PORT || 3000);

const pool = new Pool({
  host: process.env.PGHOST || "localhost",
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER || "todo",
  password: process.env.PGPASSWORD || "todo_secret",
  database: process.env.PGDATABASE || "todo",
  max: 10,
});

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));

const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const TODO_COLUMNS = "id, title, completed, created_at";

app.get(
  "/api/health",
  asyncHandler(async (_req, res) => {
    await pool.query("SELECT 1");
    res.json({ status: "ok" });
  })
);

app.get(
  "/api/todos",
  asyncHandler(async (_req, res) => {
    const { rows } = await pool.query(
      `SELECT ${TODO_COLUMNS} FROM todos ORDER BY id DESC`
    );
    res.json(rows);
  })
);

app.post(
  "/api/todos",
  asyncHandler(async (req, res) => {
    const title =
      typeof req.body.title === "string" ? req.body.title.trim() : "";

    if (!title) {
      return res.status(400).json({ error: "title is required" });
    }
    if (title.length > 255) {
      return res
        .status(400)
        .json({ error: "title is too long (max 255 characters)" });
    }

    const { rows } = await pool.query(
      `INSERT INTO todos (title) VALUES ($1) RETURNING ${TODO_COLUMNS}`,
      [title]
    );
    res.status(201).json(rows[0]);
  })
);

app.patch(
  "/api/todos/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: "invalid todo id" });
    }
    if (typeof req.body.completed !== "boolean") {
      return res.status(400).json({ error: "completed must be a boolean" });
    }

    const { rows } = await pool.query(
      `UPDATE todos SET completed = $1 WHERE id = $2 RETURNING ${TODO_COLUMNS}`,
      [req.body.completed, id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "todo not found" });
    }
    res.json(rows[0]);
  })
);

app.delete(
  "/api/todos/:id",
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ error: "invalid todo id" });
    }

    const result = await pool.query("DELETE FROM todos WHERE id = $1", [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "todo not found" });
    }
    res.status(204).end();
  })
);

app.use((_req, res) => {
  res.status(404).json({ error: "not found" });
});

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "invalid JSON body" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ error: "request body too large" });
  }
  console.error(err);
  res.status(500).json({ error: "internal server error" });
});

async function connectWithRetry(attempts = 30, delayMs = 2000) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await pool.query("SELECT 1");
      return;
    } catch (err) {
      console.log(
        `Database not ready (attempt ${attempt}/${attempts}): ${err.message}`
      );
      if (attempt === attempts) throw err;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

async function migrate() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS todos (
      id SERIAL PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      completed BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function start() {
  await connectWithRetry();
  await migrate();

  const server = app.listen(PORT, () => {
    console.log(`Todo API listening on port ${PORT}`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    server.close(() => {
      pool.end().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start().catch((err) => {
  console.error("Failed to start API:", err);
  process.exit(1);
});
