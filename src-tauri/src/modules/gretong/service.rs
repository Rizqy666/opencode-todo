use std::fs;
use std::net::{SocketAddr, TcpStream};
use std::path::{Path, PathBuf};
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
    pub routes: usize,
    pub models: Vec<String>,
}

fn home_dir(app: &AppHandle) -> Option<PathBuf> {
    AppPaths::resolve(app)
        .ok()
        .map(|paths| paths.home.join(".gretong"))
}

fn exe_path() -> Option<PathBuf> {
    let local = std::env::var_os("LOCALAPPDATA")?;
    let exe = PathBuf::from(local)
        .join("Programs")
        .join("gretong")
        .join("gretong.exe");
    exe.is_file().then_some(exe)
}

fn read_config(home: &Path) -> Option<serde_json::Value> {
    let raw = fs::read_to_string(home.join("store").join("config.json")).ok()?;
    serde_json::from_str(&raw).ok()
}

fn read_port(home: &Path) -> u16 {
    read_config(home)
        .and_then(|value| value.get("port").and_then(|port| port.as_u64()))
        .map(|port| port as u16)
        .filter(|port| *port > 0)
        .unwrap_or(GRETONG_PORT)
}

fn read_farming_enabled(home: &Path) -> bool {
    read_config(home)
        .and_then(|value| value.get("farming_enabled").and_then(|flag| flag.as_bool()))
        .unwrap_or(false)
}

fn read_routes(home: &Path) -> usize {
    fs::read_to_string(home.join("proxies.txt"))
        .map(|raw| {
            raw.lines()
                .map(str::trim)
                .filter(|line| !line.is_empty() && !line.starts_with('#'))
                .count()
        })
        .unwrap_or(0)
}

fn read_catalog_models(home: &Path) -> Vec<String> {
    let Ok(raw) = fs::read_to_string(home.join("store").join("catalog.json")) else {
        return Vec::new();
    };
    let Ok(serde_json::Value::Object(map)) = serde_json::from_str::<serde_json::Value>(&raw) else {
        return Vec::new();
    };
    let mut names: Vec<String> = map.keys().map(|key| format!("@grt/{key}")).collect();
    names.sort();
    names
}

fn is_listening(port: u16) -> bool {
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    TcpStream::connect_timeout(&addr, Duration::from_millis(250)).is_ok()
}

async fn cli_text(exe: &Path, args: &[&str], timeout_secs: u64) -> Option<(bool, String)> {
    let output = tokio::time::timeout(
        Duration::from_secs(timeout_secs),
        tokio::process::Command::new(exe).args(args).output(),
    )
    .await
    .ok()?
    .ok()?;
    let text = format!(
        "{}{}",
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    )
    .trim()
    .to_string();
    Some((output.status.success(), text))
}

pub async fn status(app: &AppHandle) -> Result<GretongStatus, AppError> {
    let home = home_dir(app);
    let port = home.as_deref().map(read_port).unwrap_or(GRETONG_PORT);
    let farming_enabled = home.as_deref().map(read_farming_enabled).unwrap_or(false);
    let routes = home.as_deref().map(read_routes).unwrap_or(0);
    let models = home.as_deref().map(read_catalog_models).unwrap_or_default();
    let api_url = format!("http://127.0.0.1:{port}/v1");
    let Some(exe) = exe_path() else {
        return Ok(GretongStatus {
            installed: false,
            running: false,
            version: None,
            port,
            api_url,
            status_text: "gretong belum terpasang".to_string(),
            farming_enabled,
            routes,
            models,
        });
    };
    let version = cli_text(&exe, &["--version"], 5)
        .await
        .and_then(|(_, text)| text.lines().next().map(|line| line.trim().to_string()))
        .filter(|line| !line.is_empty());
    let running = is_listening(port);
    let status_text = if running {
        format!("gretong: running on port {port}")
    } else {
        cli_text(&exe, &["status"], 8)
            .await
            .map(|(_, text)| text)
            .unwrap_or_default()
    };
    Ok(GretongStatus {
        installed: true,
        running,
        version,
        port,
        api_url,
        status_text,
        farming_enabled,
        routes,
        models,
    })
}

pub async fn doctor(_app: &AppHandle) -> Result<String, AppError> {
    let Some(exe) = exe_path() else {
        return Err(AppError::Invalid(
            r"gretong belum terpasang di %LOCALAPPDATA%\Programs\gretong".to_string(),
        ));
    };
    let (_, text) = cli_text(&exe, &["doctor"], 20)
        .await
        .ok_or_else(|| AppError::Io("gretong doctor timeout".to_string()))?;
    Ok(text)
}
