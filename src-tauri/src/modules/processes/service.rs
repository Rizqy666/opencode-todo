use serde::Serialize;
use serde_json::Value;

use crate::core::error::AppError;
use crate::modules::chat::service::hop_client;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ShellProcess {
    pub id: String,
    pub command: String,
    pub cwd: String,
    pub status: String,
    pub pid: Option<i64>,
    pub started: i64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PtyProcess {
    pub id: String,
    pub title: String,
    pub command: String,
    pub cwd: String,
    pub status: String,
    pub pid: i64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcessSnapshot {
    pub shells: Vec<ShellProcess>,
    pub ptys: Vec<PtyProcess>,
}

fn parse_shell(item: &Value) -> Option<ShellProcess> {
    Some(ShellProcess {
        id: item.get("id")?.as_str()?.to_string(),
        command: item
            .get("command")
            .and_then(|c| c.as_str())
            .unwrap_or("")
            .to_string(),
        cwd: item
            .get("cwd")
            .and_then(|c| c.as_str())
            .unwrap_or("")
            .to_string(),
        status: item
            .get("status")
            .and_then(|s| s.as_str())
            .unwrap_or("unknown")
            .to_string(),
        pid: item.get("pid").and_then(|p| p.as_i64()),
        started: item
            .get("time")
            .and_then(|t| t.get("started"))
            .and_then(|s| s.as_i64())
            .unwrap_or(0),
    })
}

fn parse_pty(item: &Value) -> Option<PtyProcess> {
    Some(PtyProcess {
        id: item.get("id")?.as_str()?.to_string(),
        title: item
            .get("title")
            .and_then(|t| t.as_str())
            .unwrap_or("terminal")
            .to_string(),
        command: item
            .get("command")
            .and_then(|c| c.as_str())
            .unwrap_or("")
            .to_string(),
        cwd: item
            .get("cwd")
            .and_then(|c| c.as_str())
            .unwrap_or("")
            .to_string(),
        status: item
            .get("status")
            .and_then(|s| s.as_str())
            .unwrap_or("unknown")
            .to_string(),
        pid: item.get("pid").and_then(|p| p.as_i64()).unwrap_or(0),
    })
}

pub async fn snapshot(app: &tauri::AppHandle) -> Result<ProcessSnapshot, AppError> {
    let client = hop_client(app)?;
    let shells_body = client.get_json("/api/shell", &[]).await?;
    let shells = shells_body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default()
        .iter()
        .filter_map(parse_shell)
        .filter(|process| process.status == "running")
        .collect();
    let pty_body = client.get_json("/api/pty", &[]).await?;
    let ptys = pty_body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default()
        .iter()
        .filter_map(parse_pty)
        .filter(|process| process.status == "running")
        .collect();
    Ok(ProcessSnapshot { shells, ptys })
}
