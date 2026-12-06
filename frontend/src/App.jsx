import { useEffect, useState } from "react";

const API = "/api/todos";

async function apiRequest(path, options = {}) {
  const response = await fetch(path, options);
  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data && data.error) message = data.error;
    } catch {
      // Non-JSON error body, keep the generic message.
    }
    throw new Error(message);
  }
  return response.status === 204 ? null : response.json();
}

export default function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    apiRequest(API)
      .then((data) => {
        if (!cancelled) setTodos(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const remaining = todos.filter((todo) => !todo.completed).length;
  const done = todos.length - remaining;

  async function handleAdd(event) {
    event.preventDefault();
    const value = title.trim();
    if (!value || saving) return;

    setSaving(true);
    setError("");
    try {
      const todo = await apiRequest(API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: value }),
      });
      setTodos((current) => [todo, ...current]);
      setTitle("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(todo) {
    const previous = todo;
    setTodos((current) =>
      current.map((item) =>
        item.id === todo.id ? { ...item, completed: !item.completed } : item
      )
    );
    setError("");

    try {
      const updated = await apiRequest(`${API}/${todo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !todo.completed }),
      });
      setTodos((current) =>
        current.map((item) => (item.id === todo.id ? updated : item))
      );
    } catch (err) {
      setTodos((current) =>
        current.map((item) => (item.id === todo.id ? previous : item))
      );
      setError(err.message);
    }
  }

  async function handleDelete(todo) {
    const snapshot = todos;
    setTodos((current) => current.filter((item) => item.id !== todo.id));
    setError("");

    try {
      await apiRequest(`${API}/${todo.id}`, { method: "DELETE" });
    } catch (err) {
      setTodos(snapshot);
      setError(err.message);
    }
  }

  return (
    <main className="page">
      <section className="app">
        <header className="hero">
          <div>
            <p className="eyebrow">Docker · Jenkins · PostgreSQL</p>
            <h1>Today&apos;s list</h1>
            <p className="subtitle">One small step at a time.</p>
          </div>
          <div
            className="stats"
            aria-label={`${remaining} remaining, ${done} done`}
          >
            <span className="stat-value">{remaining}</span>
            <span className="stat-label">left</span>
          </div>
        </header>

        <form className="add-form" onSubmit={handleAdd}>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="What needs doing?"
            maxLength={255}
            aria-label="New todo"
            autoFocus
          />
          <button type="submit" disabled={!title.trim() || saving}>
            {saving ? "Adding…" : "Add"}
          </button>
        </form>

        {error && (
          <div className="error" role="alert">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        {loading ? (
          <p className="empty">Loading your list…</p>
        ) : todos.length === 0 ? (
          <div className="empty">
            <p className="empty-title">Nothing here yet</p>
            <p>Add your first task above and get going.</p>
          </div>
        ) : (
          <ul className="todo-list">
            {todos.map((todo) => (
              <li
                key={todo.id}
                className={todo.completed ? "todo done" : "todo"}
              >
                <button
                  type="button"
                  className="check"
                  onClick={() => handleToggle(todo)}
                  aria-label={
                    todo.completed
                      ? `Mark "${todo.title}" as active`
                      : `Mark "${todo.title}" as done`
                  }
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 12.5l4.2 4.2L19 7" />
                  </svg>
                </button>
                <span className="todo-title">{todo.title}</span>
                <button
                  type="button"
                  className="delete"
                  onClick={() => handleDelete(todo)}
                  aria-label={`Delete "${todo.title}"`}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}

        {todos.length > 0 && (
          <footer className="footer">
            <span>
              {done} of {todos.length} complete
            </span>
            <div className="progress" aria-hidden="true">
              <span
                style={{
                  width: `${Math.round((done / todos.length) * 100)}%`,
                }}
              />
            </div>
          </footer>
        )}
      </section>

      <p className="hint">React + Express + PostgreSQL, all behind nginx.</p>
    </main>
  );
}
