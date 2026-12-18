use chrono::Utc;
use rusqlite::{params, OptionalExtension};
use serde::Serialize;
use serde_json::{json, Value};
use tauri::{AppHandle, Manager};
use uuid::Uuid;

use crate::core::state::AppState;
use crate::core::{error::AppError, paths::AppPaths};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: String,
    pub version: String,
    pub paths: AppPaths,
}

#[tauri::command]
pub fn app_info(app: AppHandle) -> Result<AppInfo, AppError> {
    let paths = AppPaths::resolve(&app)?;
    Ok(AppInfo {
        name: "opencode-todo".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        paths,
    })
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateCheck {
    pub current: String,
    pub latest: Option<String>,
    pub url: Option<String>,
    pub has_update: bool,
    pub message: String,
}

fn parse_version(value: &str) -> Vec<u64> {
    value
        .trim()
        .trim_start_matches('v')
        .split('.')
        .map(|part| {
            part.chars()
                .take_while(|c| c.is_ascii_digit())
                .collect::<String>()
                .parse::<u64>()
                .unwrap_or(0)
        })
        .collect()
}

#[tauri::command]
pub async fn app_check_update() -> Result<UpdateCheck, AppError> {
    let current = env!("CARGO_PKG_VERSION").to_string();
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .build()
        .map_err(|e| AppError::Http(e.to_string()))?;
    let response = client
        .get("https://api.github.com/repos/Rizqy666/opencode-todo/releases/latest")
        .header("User-Agent", "opencode-todo")
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .map_err(|e| AppError::Http(format!("tidak bisa menghubungi GitHub: {e}")))?;
    if response.status().as_u16() == 404 {
        return Ok(UpdateCheck {
            current,
            latest: None,
            url: None,
            has_update: false,
            message: "Belum ada rilis di GitHub untuk repo ini.".to_string(),
        });
    }
    if !response.status().is_success() {
        return Err(AppError::Http(format!(
            "GitHub membalas HTTP {}",
            response.status().as_u16()
        )));
    }
    let body: Value = response
        .json()
        .await
        .map_err(|e| AppError::Http(format!("respons GitHub tidak valid: {e}")))?;
    let tag = body
        .get("tag_name")
        .and_then(|t| t.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    let url = body
        .get("html_url")
        .and_then(|u| u.as_str())
        .map(|s| s.to_string());
    if tag.is_empty() {
        return Ok(UpdateCheck {
            current,
            latest: None,
            url,
            has_update: false,
            message: "Rilis terbaru di GitHub tidak punya tag versi.".to_string(),
        });
    }
    let latest = tag.trim_start_matches('v').to_string();
    let has_update = parse_version(&latest) > parse_version(&current);
    let message = if has_update {
        format!(
            "Versi {latest} tersedia (sekarang {current}).{}",
            url.as_ref()
                .map(|link| format!(" {link}"))
                .unwrap_or_default()
        )
    } else {
        format!("Versi {current} sudah terbaru.")
    };
    Ok(UpdateCheck {
        current,
        latest: Some(latest),
        url,
        has_update,
        message,
    })
}

#[tauri::command]
pub fn settings_get(app: AppHandle, key: String) -> Result<Option<String>, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    conn.query_row("SELECT value FROM settings WHERE key = ?1", [key], |row| {
        row.get::<_, String>(0)
    })
    .optional()
    .map_err(|e| AppError::Io(e.to_string()))
}

#[tauri::command]
pub fn settings_set(app: AppHandle, key: String, value: String) -> Result<(), AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    conn.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
        params![key, value],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(())
}

#[tauri::command]
pub fn backup_export(app: AppHandle) -> Result<String, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    let mut workshops_stmt = conn
        .prepare("SELECT name, path FROM workshops ORDER BY name ASC")
        .map_err(|e| AppError::Io(e.to_string()))?;
    let workshops: Vec<Value> = workshops_stmt
        .query_map([], |row| {
            Ok(json!({ "name": row.get::<_, String>(0)?, "path": row.get::<_, String>(1)? }))
        })
        .map_err(|e| AppError::Io(e.to_string()))?
        .filter_map(|row| row.ok())
        .collect();
    let mut pinned_stmt = conn
        .prepare("SELECT session_id FROM pinned_sessions ORDER BY created_at DESC")
        .map_err(|e| AppError::Io(e.to_string()))?;
    let pinned: Vec<String> = pinned_stmt
        .query_map([], |row| row.get::<_, String>(0))
        .map_err(|e| AppError::Io(e.to_string()))?
        .filter_map(|row| row.ok())
        .collect();
    let mut settings_stmt = conn
        .prepare("SELECT key, value FROM settings")
        .map_err(|e| AppError::Io(e.to_string()))?;
    let settings: serde_json::Map<String, Value> = settings_stmt
        .query_map([], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        })
        .map_err(|e| AppError::Io(e.to_string()))?
        .filter_map(|row| row.ok())
        .map(|(key, value)| (key, Value::String(value)))
        .collect();
    let payload = json!({
        "version": 1,
        "exportedAt": Utc::now().to_rfc3339(),
        "workshops": workshops,
        "pinned": pinned,
        "settings": settings,
    });
    serde_json::to_string_pretty(&payload).map_err(|e| AppError::Io(e.to_string()))
}

#[tauri::command]
pub fn backup_import(app: AppHandle, json_text: String) -> Result<(), AppError> {
    let value: Value = serde_json::from_str(&json_text)
        .map_err(|e| AppError::Invalid(format!("JSON tidak valid: {e}")))?;
    let workshops = value
        .get("workshops")
        .and_then(|w| w.as_array())
        .cloned()
        .unwrap_or_default();
    let pinned = value
        .get("pinned")
        .and_then(|p| p.as_array())
        .cloned()
        .unwrap_or_default();
    let settings = value
        .get("settings")
        .and_then(|s| s.as_object())
        .cloned()
        .unwrap_or_default();
    let state = app.state::<AppState>();
    let mut conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    let tx = conn
        .transaction()
        .map_err(|e| AppError::Io(e.to_string()))?;
    tx.execute("DELETE FROM workshops", [])
        .map_err(|e| AppError::Io(e.to_string()))?;
    tx.execute("DELETE FROM pinned_sessions", [])
        .map_err(|e| AppError::Io(e.to_string()))?;
    let now = Utc::now().to_rfc3339();
    for workshop in workshops {
        let Some(name) = workshop.get("name").and_then(|n| n.as_str()) else {
            continue;
        };
        let Some(path) = workshop.get("path").and_then(|p| p.as_str()) else {
            continue;
        };
        if name.trim().is_empty() || path.trim().is_empty() {
            continue;
        }
        let _ = tx.execute(
            "INSERT OR IGNORE INTO workshops (id, name, path, created_at) VALUES (?1, ?2, ?3, ?4)",
            params![Uuid::new_v4().to_string(), name.trim(), path.trim(), now],
        );
    }
    for id in pinned {
        if let Some(id) = id.as_str() {
            let _ = tx.execute(
                "INSERT OR IGNORE INTO pinned_sessions (session_id, created_at) VALUES (?1, ?2)",
                params![id, now],
            );
        }
    }
    for (key, value) in settings {
        if let Some(text) = value.as_str() {
            let _ = tx.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
                params![key, text],
            );
        }
    }
    tx.commit().map_err(|e| AppError::Io(e.to_string()))
}
