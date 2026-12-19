use std::process::Stdio;
use std::time::Duration;

use serde::Serialize;
use serde_json::Value;

use crate::core::error::AppError;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MemoryProject {
    pub name: String,
    pub root_path: String,
    pub branch: Option<String>,
}

fn executable() -> String {
    if let Ok(local) = std::env::var("LOCALAPPDATA") {
        let candidate = std::path::PathBuf::from(local)
            .join("Programs")
            .join("codebase-memory-mcp")
            .join("codebase-memory-mcp.exe");
        if candidate.is_file() {
            return candidate.to_string_lossy().to_string();
        }
    }
    "codebase-memory-mcp".to_string()
}

pub fn parse_projects(text: &str) -> Vec<MemoryProject> {
    let mut projects = Vec::new();
    for line in text.lines() {
        if !line.starts_with("  ") {
            continue;
        }
        let parts: Vec<&str> = line.split_whitespace().collect();
        if parts.len() < 2 {
            continue;
        }
        let name = parts[0].to_string();
        let root_path = parts[1].to_string();
        if !root_path.contains(':') && !root_path.starts_with('/') {
            continue;
        }
        let branch = parts
            .get(2)
            .filter(|value| **value != "-")
            .map(|value| value.to_string());
        projects.push(MemoryProject {
            name,
            root_path,
            branch,
        });
    }
    projects
}

pub async fn list_projects() -> Result<Vec<MemoryProject>, AppError> {
    let mut cmd = tokio::process::Command::new(executable());
    cmd.args(["cli", "--json", "list_projects"])
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .kill_on_drop(true);
    let output = tokio::time::timeout(Duration::from_secs(20), cmd.output())
        .await
        .map_err(|_| AppError::Http("codebase-memory timeout".to_string()))?
        .map_err(|e| AppError::Io(format!("codebase-memory-mcp tidak bisa dijalankan: {e}")))?;
    if !output.status.success() {
        return Err(AppError::Io(
            "codebase-memory-mcp list_projects gagal".to_string(),
        ));
    }
    let raw = String::from_utf8_lossy(&output.stdout);
    let trimmed = raw.trim();
    let text = if trimmed.starts_with('{') {
        serde_json::from_str::<Value>(trimmed)
            .ok()
            .and_then(|value| {
                value
                    .get("content")
                    .and_then(|c| c.as_array())
                    .and_then(|items| items.first())
                    .and_then(|item| item.get("text"))
                    .and_then(|t| t.as_str())
                    .map(|s| s.to_string())
            })
            .unwrap_or_else(|| raw.to_string())
    } else {
        raw.to_string()
    };
    Ok(parse_projects(&text))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_project_table() {
        let text = "projects: 2  (cols: name root_path branch)\n  D-laragon-www-erp D:/laragon/www/erp main\n  C-Users-Bian C:/Users/Bian -\ntotal: 2\n";
        let items = parse_projects(text);
        assert_eq!(items.len(), 2);
        assert_eq!(items[0].name, "D-laragon-www-erp");
        assert_eq!(items[0].root_path, "D:/laragon/www/erp");
        assert_eq!(items[0].branch.as_deref(), Some("main"));
        assert!(items[1].branch.is_none());
    }
}
