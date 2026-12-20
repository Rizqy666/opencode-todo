use std::fs;
use std::path::{Path, PathBuf};

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::modules::chat::service::hop_client;
use crate::modules::extensions::catalog::valid_id;
use crate::modules::extensions::models::{ExtensionsStatus, McpInfo, PluginInfo, SkillInfo};

pub(super) fn skill_dir(app: &tauri::AppHandle) -> Result<(PathBuf, PathBuf), AppError> {
    let paths = AppPaths::resolve(app)?;
    Ok((
        paths.config_dir.join("skills"),
        paths.app_data_dir.join("disabled-skills"),
    ))
}

fn parse_skill(id: &str, dir: &Path, enabled: bool) -> SkillInfo {
    let raw = fs::read_to_string(dir.join("SKILL.md")).unwrap_or_default();
    let mut name = id.to_string();
    let mut description: Option<String> = None;
    for line in raw.lines().take(40) {
        let trimmed = line.trim();
        if let Some(value) = trimmed.strip_prefix("name:") {
            let value = value.trim();
            if !value.is_empty() {
                name = value.to_string();
            }
        }
        if let Some(value) = trimmed.strip_prefix("description:") {
            let value = value.trim();
            if !value.is_empty() {
                description = Some(value.to_string());
            }
        }
        if trimmed == "---" && name != id && description.is_some() {
            break;
        }
    }
    SkillInfo {
        id: id.to_string(),
        name,
        description,
        enabled,
    }
}

fn scan_dir(root: &Path, enabled: bool) -> Vec<SkillInfo> {
    let Ok(entries) = fs::read_dir(root) else {
        return Vec::new();
    };
    entries
        .filter_map(|entry| entry.ok())
        .filter(|entry| entry.path().is_dir())
        .map(|entry| {
            let id = entry.file_name().to_string_lossy().to_string();
            parse_skill(&id, &entry.path(), enabled)
        })
        .collect()
}

fn scan_skills(app: &tauri::AppHandle) -> Result<Vec<SkillInfo>, AppError> {
    let (enabled_dir, disabled_dir) = skill_dir(app)?;
    let mut skills = scan_dir(&disabled_dir, false);
    skills.extend(scan_dir(&enabled_dir, true));
    skills.sort_by(|a, b| b.enabled.cmp(&a.enabled).then(a.name.cmp(&b.name)));
    Ok(skills)
}

async fn scan_mcp(app: &tauri::AppHandle) -> Result<Vec<McpInfo>, AppError> {
    let client = hop_client(app)?;
    let body = client.get_json("/api/mcp", &[]).await?;
    let items = body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default();
    Ok(items
        .iter()
        .filter_map(|item| {
            let name = item.get("name")?.as_str()?.to_string();
            let status = item
                .get("status")
                .and_then(|s| s.get("status"))
                .and_then(|s| s.as_str())
                .unwrap_or("unknown")
                .to_string();
            Some(McpInfo {
                name,
                title: item
                    .get("title")
                    .and_then(|t| t.as_str())
                    .map(|s| s.to_string()),
                connected: status == "connected",
                status,
            })
        })
        .collect())
}

async fn scan_plugins(app: &tauri::AppHandle) -> Result<Vec<PluginInfo>, AppError> {
    let client = hop_client(app)?;
    let body = client.get_json("/api/plugin", &[]).await?;
    let items = body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default();
    Ok(items
        .iter()
        .filter_map(|item| {
            let id = item.get("id")?.as_str()?.to_string();
            let source = item
                .get("source")
                .and_then(|s| s.get("type"))
                .and_then(|t| t.as_str())
                .unwrap_or("unknown")
                .to_string();
            let features = item
                .get("features")
                .and_then(|f| f.as_object())
                .map(|map| {
                    map.iter()
                        .filter(|(_, value)| value.as_bool().unwrap_or(false))
                        .map(|(key, _)| key.clone())
                        .collect::<Vec<_>>()
                })
                .unwrap_or_default();
            let status = item
                .get("state")
                .and_then(|s| s.get("status"))
                .and_then(|s| s.as_str())
                .unwrap_or("unknown")
                .to_string();
            Some(PluginInfo {
                id,
                source,
                features,
                status,
            })
        })
        .collect())
}

pub async fn status(app: &tauri::AppHandle) -> Result<ExtensionsStatus, AppError> {
    let (_, disabled_dir) = skill_dir(app)?;
    Ok(ExtensionsStatus {
        skills: scan_skills(app)?,
        mcp: scan_mcp(app).await?,
        plugins: scan_plugins(app).await?,
        plugin_config: super::config::plugin_config(app)?,
        agents: super::definitions::scan_agents(app)?,
        commands: super::definitions::scan_commands(app)?,
        disabled_dir: disabled_dir.to_string_lossy().to_string(),
    })
}

pub fn toggle_skill(app: &tauri::AppHandle, id: &str, enabled: bool) -> Result<(), AppError> {
    if !valid_id(id) {
        return Err(AppError::Invalid(format!("skill id tidak valid: {id}")));
    }
    let (enabled_dir, disabled_dir) = skill_dir(app)?;
    fs::create_dir_all(&enabled_dir)?;
    fs::create_dir_all(&disabled_dir)?;
    let (from, to) = if enabled {
        (disabled_dir.join(id), enabled_dir.join(id))
    } else {
        (enabled_dir.join(id), disabled_dir.join(id))
    };
    if !from.is_dir() {
        return Err(AppError::Invalid(format!(
            "folder skill tidak ditemukan: {}",
            from.to_string_lossy()
        )));
    }
    if to.exists() {
        return Err(AppError::Invalid(format!(
            "target sudah ada: {}",
            to.to_string_lossy()
        )));
    }
    fs::rename(&from, &to).map_err(|e| AppError::Io(format!("gagal pindah folder skill: {e}")))?;
    Ok(())
}

pub async fn toggle_mcp(app: &tauri::AppHandle, name: &str, connect: bool) -> Result<(), AppError> {
    if !valid_id(name) {
        return Err(AppError::Invalid(format!("nama MCP tidak valid: {name}")));
    }
    let client = hop_client(app)?;
    let action = if connect { "connect" } else { "disconnect" };
    let path = format!("/api/experimental/mcp/{name}/{action}");
    client.post_empty(&path).await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_ids() {
        assert!(valid_id("opencode-hop-farm"));
        assert!(valid_id("codebase-memory-mcp"));
        assert!(!valid_id("../escape"));
        assert!(!valid_id("a/b"));
    }
}
