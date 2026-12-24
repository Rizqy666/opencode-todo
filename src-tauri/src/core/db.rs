use std::fs;
use std::path::Path;

use rusqlite::Connection;

use crate::core::error::AppError;

pub(crate) const SCHEMA_V1: &str = r#"
CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    applied_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS todos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    prompt TEXT NOT NULL,
    project_dir TEXT NOT NULL,
    model TEXT,
    agent TEXT,
    status TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    priority INTEGER NOT NULL DEFAULT 1,
    session_id TEXT,
    output_summary TEXT,
    error TEXT,
    created_at TEXT NOT NULL,
    started_at TEXT,
    finished_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_todos_status_order ON todos (status, sort_order);
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS pinned_sessions (
    session_id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS workshops (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    path TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL,
    advanced TEXT
);
CREATE TABLE IF NOT EXISTS trashed_sessions (
    session_id TEXT PRIMARY KEY,
    trashed_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS detached_sessions (
    session_id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS prompts (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
);
"#;

pub fn open(db_path: &Path) -> Result<Connection, AppError> {
    if let Some(parent) = db_path.parent() {
        fs::create_dir_all(parent)?;
    }
    let conn = Connection::open(db_path).map_err(|e| AppError::Io(e.to_string()))?;
    conn.execute_batch("PRAGMA journal_mode=WAL;")
        .map_err(|e| AppError::Io(e.to_string()))?;
    conn.execute_batch(SCHEMA_V1)
        .map_err(|e| AppError::Io(e.to_string()))?;
    let _ = conn.execute(
        "ALTER TABLE todos ADD COLUMN priority INTEGER NOT NULL DEFAULT 1",
        [],
    );
    let _ = conn.execute("ALTER TABLE workshops ADD COLUMN advanced TEXT", []);
    let now = chrono::Utc::now().to_rfc3339();
    conn.execute(
        "INSERT OR IGNORE INTO schema_migrations (version, applied_at) VALUES (1, ?1)",
        [now],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    conn.execute("DELETE FROM settings WHERE key = 'github_token'", [])
        .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(conn)
}

pub fn get_setting(conn: &Connection, key: &str) -> Option<String> {
    conn.query_row("SELECT value FROM settings WHERE key = ?1", [key], |row| {
        row.get::<_, String>(0)
    })
    .ok()
}
