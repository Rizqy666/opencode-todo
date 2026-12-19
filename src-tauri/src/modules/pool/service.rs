use std::fs;

use serde::Serialize;
use serde_json::Value;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::core::redact::mask_key;

fn mask_pool_key(value: &str) -> String {
    let chars: Vec<char> = value.chars().collect();
    if chars.len() <= 8 {
        return mask_key(value);
    }
    let head: String = chars[..6].iter().collect();
    let tail: String = chars[chars.len() - 4..].iter().collect();
    format!("{head}…{tail}")
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PoolKey {
    pub provider: String,
    pub masked: String,
    pub active: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PoolStatus {
    pub total: usize,
    pub thk: usize,
    pub other: usize,
    pub keys: Vec<PoolKey>,
    pub guard_bad: Vec<String>,
    pub pool_file: String,
    pub guard_file: String,
}

pub fn status(app: &tauri::AppHandle) -> Result<PoolStatus, AppError> {
    let paths = AppPaths::resolve(app)?;
    let raw = fs::read_to_string(&paths.pool_file).unwrap_or_default();
    let mut total = 0usize;
    let mut thk = 0usize;
    let mut keys: Vec<PoolKey> = Vec::new();
    let mut first_thk = true;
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
        let active = provider == "thk" && first_thk;
        if active {
            first_thk = false;
        }
        if keys.len() < 500 {
            keys.push(PoolKey {
                provider,
                masked: mask_pool_key(&key),
                active,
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

    Ok(PoolStatus {
        total,
        thk,
        other: total.saturating_sub(thk),
        keys,
        guard_bad,
        pool_file: paths.pool_file.to_string_lossy().to_string(),
        guard_file: paths.guard_bad_file.to_string_lossy().to_string(),
    })
}
