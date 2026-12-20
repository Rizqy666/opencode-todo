use rusqlite::{params, OptionalExtension};
use serde::Serialize;
use serde_json::Value;
use tauri::{AppHandle, Manager};

use tauri_plugin_updater::UpdaterExt;

use crate::core::redact::mask_key;
use crate::core::state::AppState;
use crate::core::{error::AppError, paths::AppPaths};

const GITHUB_TOKEN_KEY: &str = "github_token";

fn stored_token(conn: &rusqlite::Connection) -> Option<String> {
    conn.query_row(
        "SELECT value FROM settings WHERE key = ?1",
        [GITHUB_TOKEN_KEY],
        |row| row.get::<_, String>(0),
    )
    .optional()
    .ok()
    .flatten()
    .filter(|value| !value.trim().is_empty())
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: String,
    pub version: String,
    pub paths: AppPaths,
    pub hop_bin_exists: bool,
    pub service_file_exists: bool,
    pub hop_db_exists: bool,
}

#[tauri::command]
pub fn app_info(app: AppHandle) -> Result<AppInfo, AppError> {
    let paths = AppPaths::resolve(&app)?;
    Ok(AppInfo {
        name: "opencode-todo".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        hop_bin_exists: paths.hop_bin.is_file(),
        service_file_exists: paths.service_file.is_file(),
        hop_db_exists: paths.hop_db.is_file(),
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
pub async fn app_check_update(app: AppHandle) -> Result<UpdateCheck, AppError> {
    let current = env!("CARGO_PKG_VERSION").to_string();
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(15))
        .build()
        .map_err(|e| AppError::Http(e.to_string()))?;
    let token = {
        let state = app.state::<AppState>();
        let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
        stored_token(&conn)
    };
    let mut request = client
        .get("https://api.github.com/repos/Rizqy666/opencode-todo/releases/latest")
        .header("User-Agent", "opencode-todo")
        .header("Accept", "application/vnd.github+json");
    if let Some(token) = token.as_deref() {
        request = request.header("Authorization", format!("Bearer {token}"));
    }
    let response = request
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

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GitHubTokenStatus {
    pub configured: bool,
    pub masked: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInstall {
    pub installed: bool,
    pub version: Option<String>,
    pub message: String,
}

fn valid_token(token: &str) -> bool {
    let token = token.trim();
    token.len() >= 20
        && token.len() <= 400
        && token
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.'))
}

#[tauri::command]
pub fn github_token_status(app: AppHandle) -> Result<GitHubTokenStatus, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    let token = stored_token(&conn);
    Ok(GitHubTokenStatus {
        configured: token.is_some(),
        masked: token.map(|value| mask_key(&value)),
    })
}

#[tauri::command]
pub fn github_token_set(app: AppHandle, token: String) -> Result<GitHubTokenStatus, AppError> {
    let token = token.trim();
    if !valid_token(token) {
        return Err(AppError::Invalid(
            "format token GitHub tidak valid (PAT classic ghp_... atau fine-grained github_pat_...)"
                .to_string(),
        ));
    }
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    conn.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
        params![GITHUB_TOKEN_KEY, token],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(GitHubTokenStatus {
        configured: true,
        masked: Some(mask_key(token)),
    })
}

#[tauri::command]
pub fn github_token_clear(app: AppHandle) -> Result<GitHubTokenStatus, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    conn.execute("DELETE FROM settings WHERE key = ?1", [GITHUB_TOKEN_KEY])
        .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(GitHubTokenStatus {
        configured: false,
        masked: None,
    })
}

#[tauri::command]
pub fn app_reveal_path(app: AppHandle, kind: String) -> Result<(), AppError> {
    let paths = AppPaths::resolve(&app)?;
    let target = match kind.as_str() {
        "hopBin" => paths.hop_bin.clone(),
        "configDir" => paths.config_dir.clone(),
        "dataDir" => paths.data_dir.clone(),
        "hopDb" => paths.hop_db.clone(),
        "serviceFile" => paths.service_file.clone(),
        "appDataDir" => paths.app_data_dir.clone(),
        other => return Err(AppError::Invalid(format!("lokasi tidak dikenal: {other}"))),
    };
    if !target.exists() {
        return Err(AppError::Invalid(format!(
            "path belum ada: {}",
            target.to_string_lossy()
        )));
    }
    let arg = if target.is_file() {
        format!("/select,{}", target.to_string_lossy())
    } else {
        target.to_string_lossy().to_string()
    };
    std::process::Command::new("explorer")
        .arg(arg)
        .spawn()
        .map_err(|e| AppError::Io(format!("gagal membuka explorer: {e}")))?;
    Ok(())
}

#[tauri::command]
pub async fn app_update_install(app: AppHandle) -> Result<UpdateInstall, AppError> {
    let token = {
        let state = app.state::<AppState>();
        let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
        stored_token(&conn)
    }
    .ok_or_else(|| {
        AppError::Invalid(
            "Token GitHub belum diatur. Buka Pengaturan → Pembaruan & GitHub lalu simpan token."
                .to_string(),
        )
    })?;
    let client = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(20))
        .build()
        .map_err(|e| AppError::Http(e.to_string()))?;
    let release_response = client
        .get("https://api.github.com/repos/Rizqy666/opencode-todo/releases/latest")
        .header("User-Agent", "opencode-todo")
        .header("Accept", "application/vnd.github+json")
        .header("Authorization", format!("Bearer {token}"))
        .send()
        .await
        .map_err(|e| AppError::Http(format!("tidak bisa menghubungi GitHub: {e}")))?;
    if release_response.status().as_u16() == 404 {
        return Ok(UpdateInstall {
            installed: false,
            version: None,
            message: "Belum ada rilis di GitHub untuk repo ini.".to_string(),
        });
    }
    if !release_response.status().is_success() {
        return Err(AppError::Http(format!(
            "GitHub membalas HTTP {}",
            release_response.status().as_u16()
        )));
    }
    let release: Value = release_response
        .json()
        .await
        .map_err(|e| AppError::Http(format!("respons GitHub tidak valid: {e}")))?;
    let assets = release
        .get("assets")
        .and_then(|items| items.as_array())
        .cloned()
        .unwrap_or_default();
    let Some(latest_json_url) = assets
        .iter()
        .find(|item| item.get("name").and_then(|name| name.as_str()) == Some("latest.json"))
        .and_then(|asset| asset.get("url"))
        .and_then(|url| url.as_str())
        .map(|url| url.to_string())
    else {
        return Ok(UpdateInstall {
            installed: false,
            version: None,
            message: "Rilis terbaru belum punya asset latest.json.".to_string(),
        });
    };
    let tag = release
        .get("tag_name")
        .and_then(|value| value.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    let latest_version = tag.trim_start_matches('v').to_string();
    let current = env!("CARGO_PKG_VERSION");
    if latest_version.is_empty() || parse_version(&latest_version) <= parse_version(current) {
        return Ok(UpdateInstall {
            installed: false,
            version: Some(latest_version),
            message: "Versi terpasang sudah terbaru.".to_string(),
        });
    }
    let manifest_response = client
        .get(&latest_json_url)
        .header("User-Agent", "opencode-todo")
        .header("Accept", "application/octet-stream")
        .header("Authorization", format!("Bearer {token}"))
        .send()
        .await
        .map_err(|e| AppError::Http(format!("gagal mengunduh latest.json: {e}")))?;
    if !manifest_response.status().is_success() {
        return Err(AppError::Http(format!(
            "GitHub membalas HTTP {} saat mengunduh latest.json",
            manifest_response.status().as_u16()
        )));
    }
    let manifest_bytes = manifest_response
        .bytes()
        .await
        .map_err(|e| AppError::Http(format!("gagal membaca latest.json: {e}")))?;
    let manifest_raw = String::from_utf8_lossy(&manifest_bytes);
    let manifest_text = manifest_raw.trim_start_matches('\u{feff}').trim();
    let mut manifest: Value = serde_json::from_str(manifest_text)
        .map_err(|e| AppError::Http(format!("latest.json tidak valid: {e}")))?;
    if let Some(platform) = manifest
        .get_mut("platforms")
        .and_then(|platforms| platforms.get_mut("windows-x86_64"))
        .and_then(|value| value.as_object_mut())
    {
        let file_name = platform
            .get("url")
            .and_then(|value| value.as_str())
            .and_then(|url| url.rsplit('/').next())
            .map(|name| name.to_string());
        if let Some(file_name) = file_name {
            let asset_url = assets
                .iter()
                .find(|item| {
                    item.get("name").and_then(|name| name.as_str()) == Some(file_name.as_str())
                })
                .and_then(|item| item.get("url"))
                .and_then(|url| url.as_str())
                .map(|url| url.to_string());
            if let Some(asset_url) = asset_url {
                platform.insert("url".to_string(), Value::String(asset_url));
            }
        }
    }
    let builder = app
        .updater_builder()
        .header("Authorization", format!("Bearer {token}"))
        .map_err(|e| AppError::Invalid(format!("token tidak valid untuk header: {e}")))?
        .header("Accept", "application/octet-stream")
        .map_err(|e| AppError::Invalid(format!("header accept tidak valid: {e}")))?;
    let updater = builder
        .build()
        .map_err(|e| AppError::Http(format!("updater gagal disiapkan: {e}")))?;
    let update = updater
        .restore_update(manifest)
        .map_err(|e| AppError::Http(format!("metadata pembaruan tidak valid: {e}")))?;
    let Some(update) = update else {
        return Ok(UpdateInstall {
            installed: false,
            version: Some(latest_version),
            message: "Versi terpasang sudah terbaru.".to_string(),
        });
    };
    let version = update.version.clone();
    update
        .download_and_install(|_, _| {}, || {})
        .await
        .map_err(|e| AppError::Http(format!("pemasangan pembaruan gagal: {e}")))?;
    Ok(UpdateInstall {
        installed: true,
        version: Some(version.clone()),
        message: format!("Pembaruan v{version} terpasang. Aplikasi perlu dimulai ulang."),
    })
}

const RENDERER_SETTING_KEYS: [&str; 6] = [
    "ui_settings",
    "theme",
    "todo.timeoutMinutes",
    "todo.autoRun",
    "budget.dailyUsd",
    "workspace_hooks",
];

fn renderer_setting_allowed(key: &str) -> bool {
    RENDERER_SETTING_KEYS.contains(&key)
}

#[tauri::command]
pub fn settings_get(app: AppHandle, key: String) -> Result<Option<String>, AppError> {
    if !renderer_setting_allowed(&key) {
        return Err(AppError::Invalid(format!("setting tidak diizinkan: {key}")));
    }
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
    if !renderer_setting_allowed(&key) {
        return Err(AppError::Invalid(format!("setting tidak diizinkan: {key}")));
    }
    if value.len() > 2_000_000 {
        return Err(AppError::Invalid("nilai setting terlalu besar".to_string()));
    }
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    conn.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
        params![key, value],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(())
}
