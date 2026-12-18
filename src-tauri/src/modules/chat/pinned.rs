use chrono::Utc;
use rusqlite::Connection;

use crate::core::error::AppError;

pub fn list(conn: &Connection) -> Result<Vec<String>, AppError> {
    let mut stmt = conn
        .prepare("SELECT session_id FROM pinned_sessions ORDER BY created_at DESC")
        .map_err(|e| AppError::Io(e.to_string()))?;
    let rows = stmt
        .query_map([], |row| row.get::<_, String>(0))
        .map_err(|e| AppError::Io(e.to_string()))?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| AppError::Io(e.to_string()))
}

pub fn set(conn: &Connection, session_id: &str, pinned: bool) -> Result<(), AppError> {
    if pinned {
        let now = Utc::now().to_rfc3339();
        conn.execute(
            "INSERT OR REPLACE INTO pinned_sessions (session_id, created_at) VALUES (?1, ?2)",
            rusqlite::params![session_id, now],
        )
        .map_err(|e| AppError::Io(e.to_string()))?;
    } else {
        conn.execute(
            "DELETE FROM pinned_sessions WHERE session_id = ?1",
            [session_id],
        )
        .map_err(|e| AppError::Io(e.to_string()))?;
    }
    Ok(())
}
