use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::core::error::AppError;

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct WorkshopAdvanced {
    pub mcp: Vec<String>,
    pub skills: Vec<String>,
    pub plugins: Vec<String>,
    #[serde(default)]
    pub bundles: Vec<String>,
    #[serde(default)]
    pub mode: Option<String>,
    pub memory_projects: Vec<String>,
    #[serde(default)]
    pub permission_preset: Option<String>,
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
    let bundles = clean_list(&value.bundles);
    let memory_projects = clean_list(&value.memory_projects);
    let mode = value
        .mode
        .map(|raw| raw.trim().to_string())
        .filter(|raw| raw == "redteam");
    let permission_preset = value
        .permission_preset
        .map(|raw| raw.trim().to_string())
        .filter(|raw| raw == "allow_edits" || raw == "allow_all");
    if mcp.is_empty()
        && skills.is_empty()
        && plugins.is_empty()
        && bundles.is_empty()
        && memory_projects.is_empty()
        && mode.is_none()
        && permission_preset.is_none()
    {
        None
    } else {
        Some(WorkshopAdvanced {
            mcp,
            skills,
            plugins,
            bundles,
            mode,
            memory_projects,
            permission_preset,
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

pub fn get(conn: &Connection, id: &str) -> Result<Option<Workshop>, AppError> {
    conn.query_row(
        "SELECT id, name, path, advanced FROM workshops WHERE id = ?1",
        [id],
        row_to_workshop,
    )
    .optional()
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

pub fn update(
    conn: &Connection,
    id: &str,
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
    let duplicate: Option<String> = conn
        .query_row(
            "SELECT id FROM workshops WHERE path = ?1 AND id <> ?2",
            params![path, id],
            |row| row.get(0),
        )
        .ok();
    if duplicate.is_some() {
        return Err(AppError::Invalid(format!(
            "path sudah dipakai workspace lain: {path}"
        )));
    }
    let changed = conn
        .execute(
            "UPDATE workshops SET name = ?1, path = ?2, advanced = ?3 WHERE id = ?4",
            params![name, path, advanced_json, id],
        )
        .map_err(|e| AppError::Io(e.to_string()))?;
    if changed == 0 {
        return Err(AppError::Invalid("workspace tidak ditemukan".to_string()));
    }
    Ok(Workshop {
        id: id.to_string(),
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

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::db::SCHEMA_V1;

    #[test]
    fn stores_and_cleans_advanced_settings() {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute_batch(SCHEMA_V1).unwrap();
        let dir = std::env::temp_dir().to_string_lossy().to_string();
        let advanced = WorkshopAdvanced {
            permission_preset: None,
            mcp: vec![" mcp-a ".to_string(), "mcp-a".to_string(), "".to_string()],
            skills: vec!["skill-x".to_string()],
            plugins: vec![],
            bundles: vec!["ponytail".to_string(), "ponytail".to_string()],
            mode: Some("redteam".to_string()),
            memory_projects: vec!["project-a".to_string()],
        };
        let created = add(&conn, "demo", &dir, Some(advanced)).unwrap();
        let stored = created.advanced.expect("advanced tersimpan");
        assert_eq!(stored.mcp, vec!["mcp-a"]);
        assert_eq!(stored.skills, vec!["skill-x"]);
        assert_eq!(stored.bundles, vec!["ponytail"]);
        assert_eq!(stored.mode.as_deref(), Some("redteam"));
        let listed = list(&conn).unwrap();
        let found = listed.iter().find(|item| item.id == created.id).unwrap();
        assert_eq!(found.advanced.as_ref().unwrap().skills, vec!["skill-x"]);
        let empty = add(
            &conn,
            "demo2",
            &format!("{dir}/"),
            Some(WorkshopAdvanced::default()),
        )
        .unwrap();
        assert!(empty.advanced.is_none());
    }
}
