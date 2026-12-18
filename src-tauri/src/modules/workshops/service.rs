use chrono::Utc;
use rusqlite::{params, Connection};
use serde::Serialize;
use uuid::Uuid;

use crate::core::error::AppError;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Workshop {
    pub id: String,
    pub name: String,
    pub path: String,
}

pub fn list(conn: &Connection) -> Result<Vec<Workshop>, AppError> {
    let mut stmt = conn
        .prepare("SELECT id, name, path FROM workshops ORDER BY name ASC")
        .map_err(|e| AppError::Io(e.to_string()))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(Workshop {
                id: row.get(0)?,
                name: row.get(1)?,
                path: row.get(2)?,
            })
        })
        .map_err(|e| AppError::Io(e.to_string()))?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| AppError::Io(e.to_string()))
}

pub fn add(conn: &Connection, name: &str, path: &str) -> Result<Workshop, AppError> {
    let name = name.trim();
    let path = path.trim();
    if name.is_empty() || name.chars().count() > 80 {
        return Err(AppError::Invalid("nama workspace wajib diisi".to_string()));
    }
    if path.is_empty() || !std::path::Path::new(path).is_dir() {
        return Err(AppError::Invalid(format!(
            "folder workspace tidak ditemukan: {path}"
        )));
    }
    let existing: Option<String> = conn
        .query_row("SELECT id FROM workshops WHERE path = ?1", [path], |row| {
            row.get(0)
        })
        .ok();
    if let Some(id) = existing {
        return Ok(Workshop {
            id,
            name: name.to_string(),
            path: path.to_string(),
        });
    }
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO workshops (id, name, path, created_at) VALUES (?1, ?2, ?3, ?4)",
        params![id, name, path, now],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(Workshop {
        id,
        name: name.to_string(),
        path: path.to_string(),
    })
}

pub fn remove(conn: &Connection, id: &str) -> Result<(), AppError> {
    conn.execute("DELETE FROM workshops WHERE id = ?1", [id])
        .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(())
}
