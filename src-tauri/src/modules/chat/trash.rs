use std::collections::HashSet;

use chrono::Utc;
use rusqlite::{params, Connection};

use crate::core::error::AppError;

pub fn ids(conn: &Connection) -> HashSet<String> {
    let Ok(mut stmt) = conn.prepare("SELECT session_id FROM trashed_sessions") else {
        return HashSet::new();
    };
    let rows = stmt.query_map([], |row| row.get::<_, String>(0));
    match rows {
        Ok(rows) => rows.filter_map(|row| row.ok()).collect(),
        Err(_) => HashSet::new(),
    }
}

pub fn add(conn: &Connection, session_id: &str) -> Result<(), AppError> {
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT OR REPLACE INTO trashed_sessions (session_id, trashed_at) VALUES (?1, ?2)",
        params![session_id, now],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(())
}

pub fn remove(conn: &Connection, session_id: &str) -> Result<(), AppError> {
    conn.execute(
        "DELETE FROM trashed_sessions WHERE session_id = ?1",
        [session_id],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::db::SCHEMA_V1;

    #[test]
    fn adds_lists_and_removes_trash() {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute_batch(SCHEMA_V1).unwrap();
        add(&conn, "ses_a").unwrap();
        add(&conn, "ses_b").unwrap();
        let trashed = ids(&conn);
        assert!(trashed.contains("ses_a") && trashed.contains("ses_b"));
        remove(&conn, "ses_a").unwrap();
        assert!(!ids(&conn).contains("ses_a"));
    }
}
