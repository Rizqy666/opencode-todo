use std::collections::HashSet;

use chrono::Utc;
use rusqlite::{params, Connection};

use crate::core::error::AppError;

pub fn ids(conn: &Connection) -> HashSet<String> {
    let Ok(mut stmt) = conn.prepare("SELECT session_id FROM detached_sessions") else {
        return HashSet::new();
    };
    let rows = stmt.query_map([], |row| row.get::<_, String>(0));
    match rows {
        Ok(rows) => rows.filter_map(|row| row.ok()).collect(),
        Err(_) => HashSet::new(),
    }
}

pub fn set(conn: &Connection, session_id: &str, detached: bool) -> Result<(), AppError> {
    if detached {
        let now = Utc::now().to_rfc3339();
        conn.execute(
            "INSERT OR REPLACE INTO detached_sessions (session_id, created_at) VALUES (?1, ?2)",
            params![session_id, now],
        )
        .map_err(|e| AppError::Io(e.to_string()))?;
    } else {
        conn.execute(
            "DELETE FROM detached_sessions WHERE session_id = ?1",
            [session_id],
        )
        .map_err(|e| AppError::Io(e.to_string()))?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::db::SCHEMA_V1;

    #[test]
    fn toggles_detached_sessions() {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute_batch(SCHEMA_V1).unwrap();
        set(&conn, "ses_a", true).unwrap();
        assert!(ids(&conn).contains("ses_a"));
        set(&conn, "ses_a", false).unwrap();
        assert!(!ids(&conn).contains("ses_a"));
    }
}
