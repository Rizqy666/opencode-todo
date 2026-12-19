use chrono::Utc;
use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::core::error::AppError;

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct WorkshopAdvanced {
    pub mcp: Vec<String>,
    pub skills: Vec<String>,
    pub plugins: Vec<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Workshop {
    pub id: String,
    pub name: String,
    pub path: String,
    pub advanced: Option<WorkshopAdvanced>,
}

fn clean_list(items: &[String]) -> Vec<String> {
    let mut result: Vec<String> = Vec::new();
    for item in items {
        let trimmed = item.trim();
        if trimmed.is_empty() || trimmed.chars().count() > 120 || result.len() >= 100 {
            continue;
        }
        if !result.iter().any(|existing| existing == trimmed) {
            result.push(trimmed.to_string());
        }
    }
    result
}

fn normalize_advanced(input: Option<WorkshopAdvanced>) -> Option<WorkshopAdvanced> {
    let value = input?;
    let mcp = clean_list(&value.mcp);
    let skills = clean_list(&value.skills);
    let plugins = clean_list(&value.plugins);
    if mcp.is_empty() && skills.is_empty() && plugins.is_empty() {
        None
    } else {
        Some(WorkshopAdvanced {
            mcp,
            skills,
            plugins,
        })
    }
}

fn row_to_workshop(row: &rusqlite::Row<'_>) -> rusqlite::Result<Workshop> {
    let raw: Option<String> = row.get(3)?;
    let advanced = raw.and_then(|text| serde_json::from_str::<WorkshopAdvanced>(&text).ok());
    Ok(Workshop {
        id: row.get(0)?,
        name: row.get(1)?,
        path: row.get(2)?,
        advanced,
    })
}

pub fn list(conn: &Connection) -> Result<Vec<Workshop>, AppError> {
    let mut stmt = conn
        .prepare("SELECT id, name, path, advanced FROM workshops ORDER BY name ASC")
        .map_err(|e| AppError::Io(e.to_string()))?;
    let rows = stmt
        .query_map([], row_to_workshop)
        .map_err(|e| AppError::Io(e.to_string()))?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| AppError::Io(e.to_string()))
}

pub fn add(
    conn: &Connection,
    name: &str,
    path: &str,
    advanced: Option<WorkshopAdvanced>,
) -> Result<Workshop, AppError> {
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
    let advanced = normalize_advanced(advanced);
    let advanced_json = advanced
        .as_ref()
        .map(|value| serde_json::to_string(value).unwrap_or_default());
    let existing: Option<String> = conn
        .query_row("SELECT id FROM workshops WHERE path = ?1", [path], |row| {
            row.get(0)
        })
        .ok();
    if let Some(id) = existing {
        if let Some(ref json) = advanced_json {
            conn.execute(
                "UPDATE workshops SET name = ?1, advanced = ?2 WHERE id = ?3",
                params![name, json, id],
            )
            .map_err(|e| AppError::Io(e.to_string()))?;
        }
        return Ok(Workshop {
            id,
            name: name.to_string(),
            path: path.to_string(),
            advanced,
        });
    }
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO workshops (id, name, path, created_at, advanced) VALUES (?1, ?2, ?3, ?4, ?5)",
        params![id, name, path, now, advanced_json],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(Workshop {
        id,
        name: name.to_string(),
        path: path.to_string(),
        advanced,
    })
}

pub fn remove(conn: &Connection, id: &str) -> Result<(), AppError> {
    conn.execute("DELETE FROM workshops WHERE id = ?1", [id])
        .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(())
}
