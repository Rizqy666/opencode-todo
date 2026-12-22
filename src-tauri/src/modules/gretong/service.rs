use std::path::PathBuf;
use std::time::Duration;

use serde::Serialize;
use tauri::AppHandle;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;

pub const GRETONG_PORT: u16 = 20218;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GretongStatus {
    pub installed: bool,
    pub running: bool,
    pub version: Option<String>,
    pub port: u16,
    pub api_url: String,
    pub status_text: String,
    pub farming_enabled: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GretongResult {
    pub ok: bool,
    pub message: String,
}

fn gretong_home(app: &AppHandle) -> Option<PathBuf> {
    let paths = AppPaths::resolve(app).ok()?;
    Some(paths.home.join(".gretong"))
}

fn exe_path(app: &AppHandle) -> Option<PathBuf> {
    let paths = AppPaths::resolve(app).ok()?;
    let local = std::env::var_os("LOCALAPPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(|| paths.home.join("AppData").join("Local"));
    let exe = local.join("Programs").join("gretong").join("gretong.exe");
    exe.is_file().then_some(exe)
}

fn read_config(app: &AppHandle) -> Option<serde_json::Value> {
    gretong_home(app)
        .map(|home| home.join("store").join("config.json"))
        .and_then(|path| std::fs::read_to_string(path).ok())
        .and_then(|raw| serde_json::from_str::<serde_json::Value>(&raw).ok())
}

fn read_port(app: &AppHandle) -> u16 {
    read_config(app)
        .and_then(|value| value.get("port").and_then(|port| port.as_u64()))
        .map(|port| port as u16)
        .filter(|port| *port > 0)
        .unwrap_or(GRETONG_PORT)
}

fn read_farming_enabled(app: &AppHandle) -> bool {
    read_config(app)
        .and_then(|value| value.get("farming_enabled").and_then(|flag| flag.as_bool()))
        .unwrap_or(false)
}

async fn run_gretong(
    exe: &PathBuf,
    args: &[&str],
    timeout_secs: u64,
) -> Result<(bool, String), AppError> {
    let output = tokio::time::timeout(
        Duration::from_secs(timeout_secs),
        tokio::process::Command::new(exe).args(args).output(),
    )
    .await
    .map_err(|_| AppError::Io("gretong timeout".to_string()))?
    .map_err(|err| AppError::Io(format!("gretong gagal dijalankan: {err}")))?;
    let text = format!(
        "{}{}",
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    )
    .trim()
    .to_string();
    Ok((output.status.success(), text))
}

pub async fn status(app: &AppHandle) -> Result<GretongStatus, AppError> {
    let port = read_port(app);
    let farming_enabled = read_farming_enabled(app);
    let api_url = format!("http://127.0.0.1:{port}/v1");
    let Some(exe) = exe_path(app) else {
        return Ok(GretongStatus {
            installed: false,
            running: false,
            version: None,
            port,
            api_url,
            status_text: "gretong belum terpasang".to_string(),
            farming_enabled,
        });
    };
    let version = run_gretong(&exe, &["--version"], 5)
        .await
        .ok()
        .and_then(|(_, text)| text.lines().next().map(|line| line.trim().to_string()))
        .filter(|line| !line.is_empty());
    let (_, status_text) = run_gretong(&exe, &["status"], 8)
        .await
        .unwrap_or((false, String::new()));
    let running = status_text
        .lines()
        .any(|line| line.contains("gretong: running"));
    Ok(GretongStatus {
        installed: true,
        running,
        version,
        port,
        api_url,
        status_text,
        farming_enabled,
    })
}

pub async fn start(app: &AppHandle) -> GretongResult {
    let Some(exe) = exe_path(app) else {
        return GretongResult {
            ok: false,
            message: "gretong belum terpasang di %LOCALAPPDATA%\\Programs\\gretong".to_string(),
        };
    };
    let paused = crate::modules::farm::control::set_paused(app, true).await;
    if !paused.ok {
        return GretongResult {
            ok: false,
            message: format!("gagal menjeda Farm TH: {}", paused.message),
        };
    }
    match run_gretong(&exe, &["start"], 90).await {
        Ok((true, text)) => GretongResult {
            ok: true,
            message: if text.is_empty() {
                "Gretong dimulai; Farm TH otomatis dijeda.".to_string()
            } else {
                text
            },
        },
        Ok((false, text)) => GretongResult {
            ok: false,
            message: if text.is_empty() {
                "gretong start gagal.".to_string()
            } else {
                text
            },
        },
        Err(err) => GretongResult {
            ok: false,
            message: format!("gagal menjalankan gretong: {err}"),
        },
    }
}

pub async fn stop(app: &AppHandle) -> GretongResult {
    let Some(exe) = exe_path(app) else {
        return GretongResult {
            ok: false,
            message: "gretong belum terpasang".to_string(),
        };
    };
    match run_gretong(&exe, &["stop"], 30).await {
        Ok((true, text)) => GretongResult {
            ok: true,
            message: if text.is_empty() {
                "Gretong dihentikan.".to_string()
            } else {
                text
            },
        },
        Ok((false, text)) => GretongResult {
            ok: false,
            message: if text.is_empty() {
                "gretong stop gagal.".to_string()
            } else {
                text
            },
        },
        Err(err) => GretongResult {
            ok: false,
            message: format!("gagal menjalankan gretong: {err}"),
        },
    }
}

pub async fn stop_quiet(app: &AppHandle) {
    if let Some(exe) = exe_path(app) {
        let _ = run_gretong(&exe, &["stop"], 20).await;
    }
}

pub async fn doctor(app: &AppHandle) -> Result<String, AppError> {
    let Some(exe) = exe_path(app) else {
        return Err(AppError::Invalid(
            "gretong belum terpasang di %LOCALAPPDATA%\\Programs\\gretong".to_string(),
        ));
    };
    let (_, text) = run_gretong(&exe, &["doctor"], 30).await?;
    Ok(text)
}

fn catalog_models(app: &AppHandle) -> Vec<String> {
    let Ok(paths) = AppPaths::resolve(app) else {
        return Vec::new();
    };
    let path = paths
        .home
        .join(".gretong")
        .join("store")
        .join("catalog.json");
    let Ok(raw) = std::fs::read_to_string(path) else {
        return Vec::new();
    };
    let Ok(serde_json::Value::Object(map)) = serde_json::from_str::<serde_json::Value>(&raw) else {
        return Vec::new();
    };
    let mut names: Vec<String> = map.keys().map(|key| format!("@grt/{key}")).collect();
    names.sort();
    names
}

pub async fn models(app: &AppHandle) -> Result<Vec<String>, AppError> {
    let Some(exe) = exe_path(app) else {
        return Ok(Vec::new());
    };
    let (ok, text) = run_gretong(&exe, &["models"], 20).await?;
    let from_cli: Vec<String> = if ok {
        text.lines()
            .map(|line| line.trim().to_string())
            .filter(|line| !line.is_empty())
            .collect()
    } else {
        Vec::new()
    };
    if !from_cli.is_empty() {
        return Ok(from_cli);
    }
    Ok(catalog_models(app))
}
