use std::fs;
use std::process::Stdio;
use std::time::Duration;

use serde::Serialize;
use serde_json::Value;

use crate::core::error::AppError;
use crate::core::safe_path::{atomic_write, resolve_existing, resolve_for_write};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MemoryProject {
    pub name: String,
    pub root_path: String,
    pub branch: Option<String>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MemoryDoc {
    pub name: String,
    pub path: String,
    pub exists: bool,
    pub content: String,
    pub size: u64,
}

const MAX_MEMORY_BYTES: usize = 400 * 1024;

fn known_doc(name: &str) -> Option<&'static str> {
    match name {
        "AGENTS.md" => Some("AGENTS.md"),
        "CLAUDE.md" => Some("CLAUDE.md"),
        "GEMINI.md" => Some("GEMINI.md"),
        "memory" | ".opencode/memory.md" => Some(".opencode/memory.md"),
        _ => None,
    }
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

pub fn read_docs(directory: &str) -> Result<Vec<MemoryDoc>, AppError> {
    let names = ["AGENTS.md", "CLAUDE.md", "GEMINI.md", ".opencode/memory.md"];
    let mut docs = Vec::new();
    for name in names {
        let content = resolve_existing(directory, name)
            .ok()
            .filter(|path| path.is_file())
            .and_then(|path| {
                let size = fs::metadata(&path).ok()?.len();
                if size > MAX_MEMORY_BYTES as u64 {
                    return Some((String::new(), size));
                }
                fs::read(&path)
                    .ok()
                    .map(|bytes| (String::from_utf8_lossy(&bytes).to_string(), size))
            });
        let (content, size) = content.unwrap_or((String::new(), 0));
        docs.push(MemoryDoc {
            name: name.to_string(),
            path: name.to_string(),
            exists: resolve_existing(directory, name).is_ok(),
            content,
            size,
        });
    }
    Ok(docs)
}

pub fn save_doc(directory: &str, name: &str, content: &str) -> Result<String, AppError> {
    let target = known_doc(name)
        .ok_or_else(|| AppError::Invalid("nama dokumen memori tidak dikenal".to_string()))?;
    if content.len() > MAX_MEMORY_BYTES {
        return Err(AppError::Invalid("isi memori terlalu besar".to_string()));
    }
    let path = resolve_for_write(directory, target)?;
    atomic_write(&path, content.as_bytes())?;
    Ok(target.to_string())
}

pub fn append_doc(directory: &str, name: &str, entry: &str) -> Result<String, AppError> {
    let target = known_doc(name)
        .ok_or_else(|| AppError::Invalid("nama dokumen memori tidak dikenal".to_string()))?;
    let trimmed = entry.trim();
    if trimmed.is_empty() || trimmed.len() > 8000 {
        return Err(AppError::Invalid(
            "ringkasan memori tidak valid".to_string(),
        ));
    }
    let path = resolve_for_write(directory, target)?;
    let existing = resolve_existing(directory, target)
        .ok()
        .and_then(|p| fs::read_to_string(p).ok())
        .unwrap_or_default();
    let mut next = existing;
    if !next.is_empty() && !next.ends_with('\n') {
        next.push_str("\n\n");
    }
    next.push_str(trimmed);
    next.push('\n');
    if next.len() > MAX_MEMORY_BYTES {
        return Err(AppError::Invalid(
            "dokumen memori sudah mencapai batas ukuran".to_string(),
        ));
    }
    atomic_write(&path, next.as_bytes())?;
    Ok(target.to_string())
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

    #[test]
    fn reads_saves_and_appends_memory_docs() {
        let dir = std::env::temp_dir().join(format!("opencode-todo-mem-{}", std::process::id()));
        let _ = fs::create_dir_all(&dir);
        let root = dir.to_string_lossy().to_string();
        assert!(save_doc(&root, "AGENTS.md", "aturan").unwrap() == "AGENTS.md");
        append_doc(&root, "memory", "- catatan").unwrap();
        let docs = read_docs(&root).unwrap();
        let agents = docs.iter().find(|d| d.name == "AGENTS.md").unwrap();
        assert_eq!(agents.content, "aturan");
        let memory = docs
            .iter()
            .find(|d| d.name == ".opencode/memory.md")
            .unwrap();
        assert!(memory.content.contains("catatan"));
        assert!(save_doc(&root, "evil.txt", "x").is_err());
        let _ = fs::remove_dir_all(&dir);
    }
}
