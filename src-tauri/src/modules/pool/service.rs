use std::fs;

use rusqlite::{Connection, OpenFlags};
use serde::Serialize;
use serde_json::Value;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::core::redact::mask_key;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PoolKey {
    pub provider: String,
    pub masked: String,
    pub active: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RotationInfo {
    pub ok: bool,
    pub from_label: Option<String>,
    pub to_label: Option<String>,
    pub at: Option<i64>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PoolStatus {
    pub total: usize,
    pub thk: usize,
    pub other: usize,
    pub keys: Vec<PoolKey>,
    pub guard_bad: Vec<String>,
    pub active_label: Option<String>,
    pub credential_count: usize,
    pub rotation: Option<RotationInfo>,
    pub pool_file: String,
    pub guard_file: String,
}

fn mask_pool_key(value: &str) -> String {
    let chars: Vec<char> = value.chars().collect();
    if chars.len() <= 18 {
        return mask_key(value);
    }
    let head: String = chars[..14].iter().collect();
    let tail: String = chars[chars.len() - 4..].iter().collect();
    format!("{head}…{tail}")
}

fn mask_label(label: &str) -> String {
    let parts: Vec<&str> = label.split_whitespace().collect();
    if parts.is_empty() {
        return mask_key(label);
    }
    let provider = parts[0];
    let rest = parts[1..].join(" ");
    if rest.is_empty() {
        return mask_key(provider);
    }
    let chars: Vec<char> = rest.chars().collect();
    if chars.len() <= 8 {
        return format!("{provider} {}", mask_key(&rest));
    }
    let head: String = chars[..6].iter().collect();
    let tail: String = chars[chars.len() - 4..].iter().collect();
    format!("{provider} {head}…{tail}")
}

fn hop_credentials(paths: &AppPaths) -> (Option<String>, usize) {
    let Ok(conn) = Connection::open_with_flags(&paths.hop_db, OpenFlags::SQLITE_OPEN_READ_ONLY)
    else {
        return (None, 0);
    };
    let active_label: Option<String> = conn
        .query_row(
            "SELECT label FROM credential WHERE integration_id = 'tokenharbor' AND active = 1 LIMIT 1",
            [],
            |row| row.get::<_, String>(0),
        )
        .ok();
    let total: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM credential WHERE integration_id = 'tokenharbor'",
            [],
            |row| row.get(0),
        )
        .unwrap_or(0);
    (
        active_label.map(|label| mask_label(&label)),
        total.max(0) as usize,
    )
}

pub fn status(app: &tauri::AppHandle) -> Result<PoolStatus, AppError> {
    let paths = AppPaths::resolve(app)?;
    let raw = fs::read_to_string(&paths.pool_file).unwrap_or_default();
    let mut total = 0usize;
    let mut thk = 0usize;
    let mut keys: Vec<PoolKey> = Vec::new();
    for line in raw.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let mut parts = trimmed.split_whitespace();
        let provider = parts.next().unwrap_or("").to_string();
        let key = parts.collect::<Vec<_>>().join(" ");
        if key.is_empty() {
            continue;
        }
        total += 1;
        if provider == "thk" {
            thk += 1;
        }
        if keys.len() < 500 {
            keys.push(PoolKey {
                provider,
                masked: mask_pool_key(&key),
                active: false,
            });
        }
    }

    let guard_raw = fs::read_to_string(&paths.guard_bad_file).unwrap_or_default();
    let guard_bad = serde_json::from_str::<Value>(&guard_raw)
        .ok()
        .and_then(|value| {
            value
                .as_object()
                .map(|obj| obj.keys().cloned().collect::<Vec<_>>())
        })
        .unwrap_or_default()
        .into_iter()
        .take(100)
        .map(|key| mask_pool_key(&key))
        .collect();

    let (active_label, credential_count) = hop_credentials(&paths);
    let rotation = read_rotation(&paths);
    Ok(PoolStatus {
        total,
        thk,
        other: total.saturating_sub(thk),
        keys,
        guard_bad,
        active_label,
        credential_count,
        rotation,
        pool_file: paths.pool_file.to_string_lossy().to_string(),
        guard_file: paths.guard_bad_file.to_string_lossy().to_string(),
    })
}

fn read_rotation(paths: &AppPaths) -> Option<RotationInfo> {
    let raw = fs::read_to_string(
        paths
            .config_dir
            .join("hop-helpers")
            .join("guard-last-result.json"),
    )
    .ok()?;
    let value: Value = serde_json::from_str(&raw).ok()?;
    let from_label = value
        .get("from")
        .and_then(|item| item.get("label"))
        .and_then(|label| label.as_str())
        .map(mask_label);
    let to_label = value
        .get("to")
        .and_then(|item| item.get("label"))
        .and_then(|label| label.as_str())
        .map(mask_label);
    Some(RotationInfo {
        ok: value
            .get("ok")
            .and_then(|flag| flag.as_bool())
            .unwrap_or(false),
        from_label,
        to_label,
        at: value.get("at").and_then(|stamp| stamp.as_i64()),
    })
}

pub async fn force_rotate(app: &tauri::AppHandle) -> Result<String, AppError> {
    let paths = AppPaths::resolve(app)?;
    let script = paths
        .config_dir
        .join("hop-helpers")
        .join("hop-keykeeper")
        .join("rotate_now.py");
    if !script.is_file() {
        return Err(AppError::Invalid(format!(
            "script rotate_now.py tidak ditemukan: {}",
            script.to_string_lossy()
        )));
    }
    let future = tokio::process::Command::new("python")
        .arg(&script)
        .current_dir(script.parent().unwrap_or(&paths.config_dir))
        .output();
    let result = tokio::time::timeout(std::time::Duration::from_secs(90), future).await;
    match result {
        Err(_) => Err(AppError::Io("rotasi timeout setelah 90 detik".to_string())),
        Ok(Err(err)) => Err(AppError::Io(format!("gagal menjalankan rotasi: {err}"))),
        Ok(Ok(output)) => {
            if output.status.success() {
                Ok("Rotasi key selesai.".to_string())
            } else {
                let stderr = String::from_utf8_lossy(&output.stderr);
                let detail: String = stderr
                    .chars()
                    .filter(|c| !c.is_control())
                    .take(200)
                    .collect();
                Err(AppError::Io(format!(
                    "rotasi gagal (exit {}): {}",
                    output.status.code().unwrap_or(-1),
                    detail.trim()
                )))
            }
        }
    }
}
