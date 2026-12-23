use std::fs;
use std::path::Path;
use std::time::Duration;

use base64::Engine as _;
use chrono::Utc;
use rusqlite::types::Value as SqlValue;
use rusqlite::{params, Connection, OpenFlags};
use serde_json::{json, Map, Value};
use tauri::{AppHandle, Manager};
use tauri_plugin_dialog::DialogExt;
use uuid::Uuid;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::core::state::AppState;

const HOP_TABLES: [&str; 4] = ["project", "session_v2", "session_message", "session_part"];
const MAX_DAILY_BACKUPS: usize = 7;
const RESTORABLE_SETTING_KEYS: [&str; 10] = [
    "ui_settings",
    "theme",
    "todo.autoRun",
    "todo.timeoutMinutes",
    "skill_bundles",
    "disabled_plugins",
    "workspace_project_config",
    "disabledSkills",
    "budget.dailyUsd",
    "workspace_hooks",
];

fn restorable_setting_key(key: &str) -> bool {
    RESTORABLE_SETTING_KEYS.contains(&key)
}

fn io_err(error: impl ToString) -> AppError {
    AppError::Io(error.to_string())
}

fn row_value(row: &rusqlite::Row<'_>, index: usize) -> rusqlite::Result<Value> {
    use rusqlite::types::ValueRef;
    Ok(match row.get_ref(index)? {
        ValueRef::Null => Value::Null,
        ValueRef::Integer(value) => json!(value),
        ValueRef::Real(value) => json!(value),
        ValueRef::Text(bytes) => Value::String(String::from_utf8_lossy(bytes).to_string()),
        ValueRef::Blob(bytes) => json!({
            "__blob": base64::engine::general_purpose::STANDARD.encode(bytes)
        }),
    })
}

fn dump_query(conn: &Connection, sql: &str) -> Result<Vec<Value>, AppError> {
    let mut stmt = conn.prepare(sql).map_err(io_err)?;
    let names: Vec<String> = stmt
        .column_names()
        .iter()
        .map(|name| name.to_string())
        .collect();
    let rows = stmt
        .query_map([], |row| {
            let mut map = Map::new();
            for (index, name) in names.iter().enumerate() {
                map.insert(name.clone(), row_value(row, index)?);
            }
            Ok(Value::Object(map))
        })
        .map_err(io_err)?;
    rows.collect::<rusqlite::Result<Vec<_>>>().map_err(io_err)
}

fn json_to_sql(value: &Value) -> Option<SqlValue> {
    match value {
        Value::Null => Some(SqlValue::Null),
        Value::Bool(flag) => Some(SqlValue::Integer(if *flag { 1 } else { 0 })),
        Value::Number(number) => number
            .as_i64()
            .map(SqlValue::Integer)
            .or_else(|| number.as_f64().map(SqlValue::Real)),
        Value::String(text) => Some(SqlValue::Text(text.clone())),
        Value::Object(map) => map
            .get("__blob")
            .and_then(|blob| blob.as_str())
            .and_then(|encoded| {
                base64::engine::general_purpose::STANDARD
                    .decode(encoded)
                    .ok()
            })
            .map(SqlValue::Blob),
        _ => None,
    }
}

fn insert_rows(conn: &Connection, table: &str, rows: &[Value]) -> Result<usize, AppError> {
    let columns: Vec<String> = {
        let mut stmt = conn
            .prepare(&format!("PRAGMA table_info(\"{table}\")"))
            .map_err(io_err)?;
        let names = stmt
            .query_map([], |row| row.get::<_, String>(1))
            .map_err(io_err)?;
        names.filter_map(|name| name.ok()).collect()
    };
    if columns.is_empty() {
        return Ok(0);
    }
    let mut inserted = 0usize;
    for row in rows {
        let Some(object) = row.as_object() else {
            continue;
        };
        let used: Vec<&String> = columns
            .iter()
            .filter(|column| object.contains_key(column.as_str()))
            .collect();
        if used.is_empty() {
            continue;
        }
        let placeholders: Vec<String> = (1..=used.len()).map(|i| format!("?{i}")).collect();
        let column_list = used
            .iter()
            .map(|column| format!("\"{column}\""))
            .collect::<Vec<_>>()
            .join(", ");
        let sql = format!(
            "INSERT OR IGNORE INTO \"{table}\" ({column_list}) VALUES ({})",
            placeholders.join(", ")
        );
        let values: Vec<SqlValue> = used
            .iter()
            .map(|column| {
                json_to_sql(object.get(column.as_str()).unwrap_or(&Value::Null))
                    .unwrap_or(SqlValue::Null)
            })
            .collect();
        if let Ok(changes) = conn.execute(&sql, rusqlite::params_from_iter(values)) {
            inserted += changes;
        }
    }
    Ok(inserted)
}

fn dump_hop(paths: &AppPaths) -> Value {
    let mut result = Map::new();
    let Ok(conn) = Connection::open_with_flags(&paths.hop_db, OpenFlags::SQLITE_OPEN_READ_ONLY)
    else {
        return Value::Object(result);
    };
    for table in HOP_TABLES {
        let rows = dump_query(&conn, &format!("SELECT * FROM \"{table}\"")).unwrap_or_default();
        result.insert(table.to_string(), Value::Array(rows));
    }
    Value::Object(result)
}

fn build_export(app: &AppHandle, include_chat: bool) -> Result<String, AppError> {
    let paths = AppPaths::resolve(app)?;
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    let workshops = dump_query(
        &conn,
        "SELECT id, name, path, advanced, created_at FROM workshops ORDER BY name ASC",
    )?;
    let pinned = dump_query(
        &conn,
        "SELECT session_id FROM pinned_sessions ORDER BY created_at DESC",
    )?;
    let settings = dump_query(
        &conn,
        "SELECT key, value FROM settings WHERE key <> 'github_token'",
    )?;
    let todos = dump_query(&conn, "SELECT * FROM todos ORDER BY sort_order ASC")?;
    let trashed = dump_query(&conn, "SELECT session_id, trashed_at FROM trashed_sessions")?;
    let detached = dump_query(
        &conn,
        "SELECT session_id, created_at FROM detached_sessions",
    )?;
    let prompts = dump_query(&conn, "SELECT id, title, body, created_at FROM prompts")?;
    drop(conn);
    let mut payload = json!({
        "version": 2,
        "app": "opencode-todo",
        "appVersion": env!("CARGO_PKG_VERSION"),
        "exportedAt": Utc::now().to_rfc3339(),
        "workshops": workshops,
        "pinned": pinned,
        "settings": settings,
        "todos": todos,
        "trashed": trashed,
        "detached": detached,
        "prompts": prompts,
    });
    if include_chat {
        if let Some(object) = payload.as_object_mut() {
            object.insert("hop".to_string(), dump_hop(&paths));
        }
    }
    serde_json::to_string_pretty(&payload).map_err(io_err)
}

fn restore_app_data(conn: &mut Connection, value: &Value) -> Result<(), AppError> {
    let tx = conn.transaction().map_err(io_err)?;
    let now = Utc::now().to_rfc3339();
    if let Some(workshops) = value.get("workshops").and_then(|w| w.as_array()) {
        tx.execute("DELETE FROM workshops", []).map_err(io_err)?;
        for workshop in workshops {
            let name = workshop
                .get("name")
                .and_then(|n| n.as_str())
                .unwrap_or("")
                .trim();
            let path = workshop
                .get("path")
                .and_then(|p| p.as_str())
                .unwrap_or("")
                .trim();
            if name.is_empty() || path.is_empty() || !Path::new(path).is_dir() {
                continue;
            }
            let id = workshop
                .get("id")
                .and_then(|i| i.as_str())
                .map(|s| s.to_string())
                .unwrap_or_else(|| Uuid::new_v4().to_string());
            let advanced = workshop
                .get("advanced")
                .filter(|a| a.is_object())
                .map(|a| a.to_string());
            let created = workshop
                .get("created_at")
                .and_then(|c| c.as_str())
                .unwrap_or(&now);
            let _ = tx.execute(
                "INSERT OR IGNORE INTO workshops (id, name, path, created_at, advanced) VALUES (?1, ?2, ?3, ?4, ?5)",
                params![id, name, path, created, advanced],
            );
        }
    }
    if let Some(pinned) = value.get("pinned").and_then(|p| p.as_array()) {
        tx.execute("DELETE FROM pinned_sessions", [])
            .map_err(io_err)?;
        for item in pinned {
            let id = item
                .as_str()
                .or_else(|| item.get("session_id").and_then(|s| s.as_str()));
            if let Some(id) = id {
                let _ = tx.execute(
                    "INSERT OR IGNORE INTO pinned_sessions (session_id, created_at) VALUES (?1, ?2)",
                    params![id, now],
                );
            }
        }
    }
    if let Some(settings) = value.get("settings") {
        let entries: Vec<(String, String)> = if let Some(object) = settings.as_object() {
            object
                .iter()
                .filter_map(|(key, value)| {
                    value.as_str().map(|text| (key.clone(), text.to_string()))
                })
                .collect()
        } else if let Some(rows) = settings.as_array() {
            rows.iter()
                .filter_map(|row| {
                    Some((
                        row.get("key")?.as_str()?.to_string(),
                        row.get("value")?.as_str()?.to_string(),
                    ))
                })
                .collect()
        } else {
            Vec::new()
        };
        for (key, text) in entries {
            if !restorable_setting_key(&key) || text.len() > 2_000_000 {
                continue;
            }
            let _ = tx.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
                params![key, text],
            );
        }
    }
    if let Some(todos) = value.get("todos").and_then(|t| t.as_array()) {
        tx.execute("DELETE FROM todos", []).map_err(io_err)?;
        for todo in todos {
            let Some(title) = todo
                .get("title")
                .and_then(|t| t.as_str())
                .map(str::trim)
                .filter(|t| !t.is_empty())
            else {
                continue;
            };
            let Some(prompt) = todo
                .get("prompt")
                .and_then(|p| p.as_str())
                .map(str::trim)
                .filter(|p| !p.is_empty())
            else {
                continue;
            };
            let project_dir = todo
                .get("project_dir")
                .and_then(|p| p.as_str())
                .unwrap_or("")
                .trim()
                .to_string();
            if project_dir.is_empty() || !Path::new(&project_dir).is_dir() {
                continue;
            }
            let id = todo
                .get("id")
                .and_then(|i| i.as_str())
                .map(|s| s.to_string())
                .unwrap_or_else(|| Uuid::new_v4().to_string());
            let status = match todo
                .get("status")
                .and_then(|s| s.as_str())
                .unwrap_or("pending")
            {
                "done" => "done",
                "failed" => "failed",
                "blocked" => "blocked",
                "cancelled" => "cancelled",
                _ => "pending",
            };
            let sort_order = todo.get("sort_order").and_then(|s| s.as_i64()).unwrap_or(0);
            let priority = todo.get("priority").and_then(|p| p.as_i64()).unwrap_or(1);
            let created = todo
                .get("created_at")
                .and_then(|c| c.as_str())
                .unwrap_or(&now);
            let _ = tx.execute(
                "INSERT OR REPLACE INTO todos (id, title, prompt, project_dir, model, agent, status, sort_order, priority, session_id, output_summary, error, created_at, started_at, finished_at)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)",
                params![
                    id,
                    title,
                    prompt,
                    project_dir,
                    todo.get("model").and_then(|m| m.as_str()),
                    todo.get("agent").and_then(|a| a.as_str()),
                    status,
                    sort_order,
                    priority,
                    todo.get("session_id").and_then(|s| s.as_str()),
                    todo.get("output_summary").and_then(|s| s.as_str()),
                    todo.get("error").and_then(|e| e.as_str()),
                    created,
                    todo.get("started_at").and_then(|s| s.as_str()),
                    todo.get("finished_at").and_then(|s| s.as_str()),
                ],
            );
        }
    }
    if let Some(trashed) = value.get("trashed").and_then(|t| t.as_array()) {
        tx.execute("DELETE FROM trashed_sessions", [])
            .map_err(io_err)?;
        for item in trashed {
            if let Some(id) = item.get("session_id").and_then(|s| s.as_str()) {
                let at = item
                    .get("trashed_at")
                    .and_then(|t| t.as_str())
                    .unwrap_or(&now);
                let _ = tx.execute(
                    "INSERT OR IGNORE INTO trashed_sessions (session_id, trashed_at) VALUES (?1, ?2)",
                    params![id, at],
                );
            }
        }
    }
    if let Some(detached) = value.get("detached").and_then(|d| d.as_array()) {
        tx.execute("DELETE FROM detached_sessions", [])
            .map_err(io_err)?;
        for item in detached {
            if let Some(id) = item.get("session_id").and_then(|s| s.as_str()) {
                let at = item
                    .get("created_at")
                    .and_then(|c| c.as_str())
                    .unwrap_or(&now);
                let _ = tx.execute(
                    "INSERT OR IGNORE INTO detached_sessions (session_id, created_at) VALUES (?1, ?2)",
                    params![id, at],
                );
            }
        }
    }
    if let Some(prompts) = value.get("prompts").and_then(|p| p.as_array()) {
        tx.execute("DELETE FROM prompts", []).map_err(io_err)?;
        for item in prompts {
            let id = item.get("id").and_then(|v| v.as_str()).unwrap_or("").trim();
            let title = item
                .get("title")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .trim();
            let body = item
                .get("body")
                .and_then(|v| v.as_str())
                .unwrap_or("")
                .trim();
            let created = item
                .get("created_at")
                .and_then(|v| v.as_str())
                .unwrap_or(&now);
            if id.is_empty()
                || id.len() > 80
                || title.is_empty()
                || title.chars().count() > 120
                || body.is_empty()
                || body.chars().count() > 20_000
            {
                continue;
            }
            let _ = tx.execute(
                "INSERT OR REPLACE INTO prompts (id, title, body, created_at) VALUES (?1, ?2, ?3, ?4)",
                params![id, title, body, created],
            );
        }
    }
    tx.commit().map_err(io_err)
}

fn restore_hop(paths: &AppPaths, hop: &Value) -> Result<(usize, usize), AppError> {
    if !paths.hop_db.exists() {
        return Ok((0, 0));
    }
    let stamp = Utc::now().timestamp();
    let backup = paths
        .hop_db
        .with_file_name(format!("opencode-hop.db.bak-{stamp}"));
    let _ = fs::copy(&paths.hop_db, &backup);
    let mut conn = Connection::open(&paths.hop_db).map_err(io_err)?;
    conn.busy_timeout(Duration::from_secs(5)).map_err(io_err)?;
    let tx = conn.transaction().map_err(io_err)?;
    let mut sessions = 0usize;
    let mut messages = 0usize;
    for table in HOP_TABLES {
        let rows = hop
            .get(table)
            .and_then(|t| t.as_array())
            .cloned()
            .unwrap_or_default();
        if rows.is_empty() {
            continue;
        }
        let count = insert_rows(&tx, table, &rows).unwrap_or(0);
        if table == "session_v2" {
            sessions = count;
        }
        if table == "session_message" {
            messages = count;
        }
    }
    tx.commit().map_err(io_err)?;
    Ok((sessions, messages))
}

const MAX_BACKUP_FILE_BYTES: u64 = 512 * 1024 * 1024;

fn import_backup_text(app: &AppHandle, json_text: &str) -> Result<String, AppError> {
    let value: Value = serde_json::from_str(json_text)
        .map_err(|e| AppError::Invalid(format!("JSON tidak valid: {e}")))?;
    let version = value.get("version").and_then(|v| v.as_i64()).unwrap_or(0);
    if version != 1 && version != 2 {
        return Err(AppError::Invalid(
            "format backup tidak dikenali (versi harus 1 atau 2)".to_string(),
        ));
    }
    let state = app.state::<AppState>();
    let mut conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    restore_app_data(&mut conn, &value)?;
    drop(conn);
    let mut summary = "Data aplikasi dipulihkan.".to_string();
    if let Some(hop) = value.get("hop") {
        let paths = AppPaths::resolve(app)?;
        let (sessions, messages) = restore_hop(&paths, hop)?;
        summary = format!(
            "Data aplikasi dipulihkan. Chat hop: {sessions} sesi, {messages} pesan ditambahkan."
        );
    }
    Ok(summary)
}

#[tauri::command]
pub fn backup_export_file(
    app: AppHandle,
    include_chat: Option<bool>,
) -> Result<Option<String>, AppError> {
    let file_path = app
        .dialog()
        .file()
        .add_filter("Backup JSON", &["json"])
        .set_file_name(format!(
            "opencode-todo-backup-{}.json",
            Utc::now().format("%Y-%m-%d")
        ))
        .blocking_save_file();
    let Some(file_path) = file_path else {
        return Ok(None);
    };
    let path = file_path.into_path().map_err(io_err)?;
    let payload = build_export(&app, include_chat.unwrap_or(true))?;
    fs::write(&path, payload).map_err(io_err)?;
    Ok(Some(path.to_string_lossy().to_string()))
}

#[tauri::command]
pub fn backup_import_file(app: AppHandle) -> Result<Option<String>, AppError> {
    let file_path = app
        .dialog()
        .file()
        .add_filter("Backup JSON", &["json"])
        .blocking_pick_file();
    let Some(file_path) = file_path else {
        return Ok(None);
    };
    let path = file_path.into_path().map_err(io_err)?;
    let metadata = fs::metadata(&path).map_err(io_err)?;
    if metadata.len() > MAX_BACKUP_FILE_BYTES {
        return Err(AppError::Invalid(
            "file backup terlalu besar (maks 512 MB)".to_string(),
        ));
    }
    let json_text = fs::read_to_string(&path).map_err(io_err)?;
    let summary = import_backup_text(&app, &json_text)?;
    Ok(Some(summary))
}

#[tauri::command]
pub fn backup_daily(app: AppHandle) -> Result<String, AppError> {
    let paths = AppPaths::resolve(&app)?;
    let payload = build_export(&app, true)?;
    let dir = paths.app_data_dir.join("backups");
    fs::create_dir_all(&dir).map_err(io_err)?;
    let file = dir.join(format!("backup-{}.json", Utc::now().format("%Y-%m-%d")));
    fs::write(&file, payload).map_err(io_err)?;
    prune_backups(&dir, MAX_DAILY_BACKUPS);
    Ok(file.to_string_lossy().to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn converts_json_values_and_inserts_rows() {
        assert_eq!(json_to_sql(&json!(null)), Some(SqlValue::Null));
        assert_eq!(json_to_sql(&json!(7)), Some(SqlValue::Integer(7)));
        assert_eq!(
            json_to_sql(&json!("teks")),
            Some(SqlValue::Text("teks".to_string()))
        );
        let conn = Connection::open_in_memory().unwrap();
        conn.execute_batch("CREATE TABLE demo (id TEXT PRIMARY KEY, n INTEGER, extra TEXT)")
            .unwrap();
        let rows = vec![
            json!({ "id": "a", "n": 1 }),
            json!({ "id": "b", "n": 2, "unknown": "abaikan" }),
            json!({ "id": "a", "n": 9 }),
        ];
        let inserted = insert_rows(&conn, "demo", &rows).unwrap();
        assert_eq!(inserted, 2);
        let count: i64 = conn
            .query_row("SELECT COUNT(*) FROM demo", [], |row| row.get(0))
            .unwrap();
        assert_eq!(count, 2);
    }
}

fn prune_backups(dir: &Path, keep: usize) {
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    let mut files: Vec<_> = entries
        .filter_map(|entry| entry.ok())
        .map(|entry| entry.path())
        .filter(|path| path.extension().and_then(|e| e.to_str()) == Some("json"))
        .collect();
    files.sort();
    if files.len() <= keep {
        return;
    }
    for old in &files[..files.len() - keep] {
        let _ = fs::remove_file(old);
    }
}
