use std::collections::BTreeMap;

use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::core::db::get_setting;
use crate::core::error::AppError;

const SETTINGS_KEY: &str = "workspace_hooks";
const MAX_HOOKS: usize = 20;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Hook {
    pub id: String,
    pub name: String,
    pub command: String,
    pub trigger: String,
}

fn valid_workspace(id: &str) -> bool {
    !id.trim().is_empty()
        && id.len() <= 80
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
}

fn read_all(conn: &Connection) -> BTreeMap<String, Vec<Hook>> {
    get_setting(conn, SETTINGS_KEY)
        .and_then(|text| serde_json::from_str(&text).ok())
        .unwrap_or_default()
}

pub fn list(conn: &Connection, workspace_id: &str) -> Result<Vec<Hook>, AppError> {
    if !valid_workspace(workspace_id) {
        return Err(AppError::Invalid("workspace id tidak valid".to_string()));
    }
    Ok(read_all(conn)
        .get(workspace_id)
        .cloned()
        .unwrap_or_default())
}

fn clean_hooks(input: Vec<Hook>) -> Result<Vec<Hook>, AppError> {
    if input.len() > MAX_HOOKS {
        return Err(AppError::Invalid(format!(
            "maksimal {MAX_HOOKS} hook per workspace"
        )));
    }
    let mut out = Vec::new();
    for raw in input {
        let name = raw.name.trim();
        let command = raw.command.trim();
        if name.is_empty() || name.chars().count() > 80 {
            return Err(AppError::Invalid(
                "nama hook wajib diisi (maks 80)".to_string(),
            ));
        }
        if command.is_empty()
            || command.chars().count() > 2000
            || command.chars().any(|c| c.is_control())
        {
            return Err(AppError::Invalid("perintah hook tidak valid".to_string()));
        }
        let trigger = if raw.trigger == "turn_end" {
            "turn_end"
        } else {
            "manual"
        };
        let id = if raw.id.trim().is_empty() || raw.id.len() > 80 {
            Uuid::new_v4().to_string()
        } else {
            raw.id.trim().to_string()
        };
        out.push(Hook {
            id,
            name: name.to_string(),
            command: command.to_string(),
            trigger: trigger.to_string(),
        });
    }
    Ok(out)
}

pub fn save(
    conn: &Connection,
    workspace_id: &str,
    hooks: Vec<Hook>,
) -> Result<Vec<Hook>, AppError> {
    if !valid_workspace(workspace_id) {
        return Err(AppError::Invalid("workspace id tidak valid".to_string()));
    }
    let cleaned = clean_hooks(hooks)?;
    let mut all = read_all(conn);
    if cleaned.is_empty() {
        all.remove(workspace_id);
    } else {
        all.insert(workspace_id.to_string(), cleaned.clone());
    }
    let text = serde_json::to_string(&all).map_err(|e| AppError::Io(e.to_string()))?;
    conn.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
        [SETTINGS_KEY.to_string(), text],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(cleaned)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::db::SCHEMA_V1;

    #[test]
    fn saves_and_reads_hooks() {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute_batch(SCHEMA_V1).unwrap();
        let saved = save(
            &conn,
            "ws-1",
            vec![Hook {
                id: String::new(),
                name: "fmt".to_string(),
                command: "npm run format".to_string(),
                trigger: "turn_end".to_string(),
            }],
        )
        .unwrap();
        assert_eq!(saved.len(), 1);
        assert!(!saved[0].id.is_empty());
        assert_eq!(list(&conn, "ws-1").unwrap().len(), 1);
        assert!(save(&conn, "ws-1", vec![]).unwrap().is_empty());
        assert!(list(&conn, "ws-1").unwrap().is_empty());
    }
}
