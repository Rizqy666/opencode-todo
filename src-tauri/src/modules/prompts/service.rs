use chrono::Utc;
use rusqlite::{params, Connection};
use serde::Serialize;
use uuid::Uuid;

use crate::core::error::AppError;

const MAX_TITLE: usize = 120;
const MAX_BODY: usize = 20_000;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PromptItem {
    pub id: String,
    pub title: String,
    pub body: String,
    pub created_at: String,
}

pub fn list(conn: &Connection) -> Result<Vec<PromptItem>, AppError> {
    let mut stmt = conn
        .prepare("SELECT id, title, body, created_at FROM prompts ORDER BY created_at DESC")
        .map_err(|e| AppError::Io(e.to_string()))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(PromptItem {
                id: row.get(0)?,
                title: row.get(1)?,
                body: row.get(2)?,
                created_at: row.get(3)?,
            })
        })
        .map_err(|e| AppError::Io(e.to_string()))?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| AppError::Io(e.to_string()))
}

pub fn add(conn: &Connection, title: &str, body: &str) -> Result<PromptItem, AppError> {
    let title = title.trim();
    let body = body.trim();
    if title.is_empty() || title.chars().count() > MAX_TITLE {
        return Err(AppError::Invalid(format!(
            "judul prompt wajib diisi (maks {MAX_TITLE} karakter)"
        )));
    }
    if body.is_empty() || body.chars().count() > MAX_BODY {
        return Err(AppError::Invalid(format!(
            "isi prompt wajib diisi (maks {MAX_BODY} karakter)"
        )));
    }
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO prompts (id, title, body, created_at) VALUES (?1, ?2, ?3, ?4)",
        params![id, title, body, now],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(PromptItem {
        id,
        title: title.to_string(),
        body: body.to_string(),
        created_at: now,
    })
}

pub fn delete(conn: &Connection, id: &str) -> Result<(), AppError> {
    if id.trim().is_empty() || id.len() > 80 {
        return Err(AppError::Invalid("id prompt tidak valid".to_string()));
    }
    conn.execute("DELETE FROM prompts WHERE id = ?1", [id])
        .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::db::SCHEMA_V1;

    #[test]
    fn adds_lists_deletes_prompt() {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute_batch(SCHEMA_V1).unwrap();
        let item = add(&conn, "Rename", "ganti nama variabel biar jelas").unwrap();
        assert_eq!(list(&conn).unwrap().len(), 1);
        assert!(add(&conn, "", "x").is_err());
        delete(&conn, &item.id).unwrap();
        assert!(list(&conn).unwrap().is_empty());
    }
}
