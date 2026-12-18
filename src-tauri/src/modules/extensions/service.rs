use std::fs;
use std::path::{Path, PathBuf};

use serde_json::Value;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::modules::chat::service::hop_client;
use crate::modules::extensions::models::{
    ExtensionsStatus, InstallResult, McpInfo, PluginInfo, SkillInfo, SkillsShResult,
};

fn valid_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 80
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.')
}

fn valid_source(source: &str) -> bool {
    !source.is_empty()
        && source.len() <= 160
        && !source.contains("..")
        && source.split('/').all(|part| {
            !part.is_empty()
                && part.len() <= 80
                && part
                    .chars()
                    .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.')
        })
}

fn web_client() -> Result<reqwest::Client, AppError> {
    reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(20))
        .build()
        .map_err(|e| AppError::Http(e.to_string()))
}

pub async fn search_skills_sh(
    query: &str,
    limit: Option<u32>,
) -> Result<Vec<SkillsShResult>, AppError> {
    let query = query.trim();
    if query.chars().count() < 2 {
        return Err(AppError::Invalid("query minimal 2 karakter".to_string()));
    }
    let limit = limit.unwrap_or(20).clamp(1, 50);
    let client = web_client()?;
    let response = client
        .get("https://skills.sh/api/search")
        .query(&[("q", query), ("limit", &limit.to_string())])
        .header("Accept", "application/json")
        .send()
        .await
        .map_err(|e| AppError::Http(format!("tidak bisa menghubungi skills.sh: {e}")))?;
    if !response.status().is_success() {
        return Err(AppError::Http(format!(
            "skills.sh membalas HTTP {}",
            response.status().as_u16()
        )));
    }
    let body: Value = response
        .json()
        .await
        .map_err(|e| AppError::Http(format!("respons skills.sh tidak valid: {e}")))?;
    let items = body
        .get("skills")
        .and_then(|s| s.as_array())
        .cloned()
        .unwrap_or_default();
    Ok(items
        .iter()
        .filter_map(|item| {
            let id = item.get("id")?.as_str()?.to_string();
            let source = item.get("source")?.as_str()?.to_string();
            let skill_id = item.get("skillId")?.as_str()?.to_string();
            let name = item
                .get("name")
                .and_then(|n| n.as_str())
                .unwrap_or(&skill_id)
                .to_string();
            let installs = item.get("installs").and_then(|i| i.as_i64()).unwrap_or(0);
            Some(SkillsShResult {
                id,
                name,
                source,
                skill_id,
                installs,
            })
        })
        .collect())
}

pub async fn trending_skills_sh() -> Result<Vec<SkillsShResult>, AppError> {
    let client = web_client()?;
    let response = client
        .get("https://skills.sh/")
        .header("Accept", "text/html")
        .send()
        .await
        .map_err(|e| AppError::Http(format!("tidak bisa menghubungi skills.sh: {e}")))?;
    if !response.status().is_success() {
        return Err(AppError::Http(format!(
            "skills.sh membalas HTTP {}",
            response.status().as_u16()
        )));
    }
    let html = response
        .text()
        .await
        .map_err(|e| AppError::Http(format!("gagal membaca halaman skills.sh: {e}")))?;
    let mut results: Vec<SkillsShResult> = Vec::new();
    let mut seen: std::collections::HashSet<String> = std::collections::HashSet::new();
    let mut rest = html.as_str();
    while let Some(index) = rest.find("href=\"/") {
        rest = &rest[index + 7..];
        let Some(end) = rest.find('"') else {
            break;
        };
        let href = &rest[..end];
        let segments: Vec<&str> = href.trim_start_matches('/').split('/').collect();
        let (source, skill) = if segments.len() == 3 && segments[0] == "site" {
            (segments[1].to_string(), segments[2].to_string())
        } else if segments.len() == 3 {
            (
                format!("{}/{}", segments[0], segments[1]),
                segments[2].to_string(),
            )
        } else {
            continue;
        };
        if !valid_source(&source) || !valid_id(&skill) {
            continue;
        }
        let id = format!("{source}/{skill}");
        if !seen.insert(id.clone()) {
            continue;
        }
        results.push(SkillsShResult {
            id,
            name: skill.clone(),
            source,
            skill_id: skill,
            installs: 0,
        });
        if results.len() >= 24 {
            break;
        }
    }
    Ok(results)
}

pub async fn install_skills_sh(
    app: &tauri::AppHandle,
    source: &str,
    skill_id: &str,
) -> Result<InstallResult, AppError> {
    if !valid_source(source) || !valid_id(skill_id) {
        return Err(AppError::Invalid("source/skill tidak valid".to_string()));
    }
    let client = web_client()?;
    let url = format!("https://skills.sh/api/download/{source}/{skill_id}");
    let response = client
        .get(&url)
        .header("Accept", "application/json")
        .send()
        .await
        .map_err(|e| AppError::Http(format!("download gagal: {e}")))?;
    if !response.status().is_success() {
        return Err(AppError::Http(format!(
            "skills.sh membalas HTTP {}",
            response.status().as_u16()
        )));
    }
    let body: Value = response
        .json()
        .await
        .map_err(|e| AppError::Http(format!("respons download tidak valid: {e}")))?;
    let files = body
        .get("files")
        .and_then(|f| f.as_array())
        .cloned()
        .unwrap_or_default();
    if files.is_empty() || files.len() > 200 {
        return Err(AppError::Invalid(
            "jumlah file skill tidak wajar".to_string(),
        ));
    }
    let (skills_dir, _) = skill_dir(app)?;
    let target = skills_dir.join(skill_id);
    if target.exists() {
        return Err(AppError::Invalid(format!(
            "skill sudah ada di {}",
            target.to_string_lossy()
        )));
    }
    fs::create_dir_all(&target)?;
    let mut written = 0usize;
    let mut total_bytes = 0usize;
    for file in files {
        let path = file.get("path").and_then(|p| p.as_str()).unwrap_or("");
        let contents = file.get("contents").and_then(|c| c.as_str()).unwrap_or("");
        let normalized = path.trim().replace('\\', "/");
        let unsafe_path = normalized.is_empty()
            || normalized.starts_with('/')
            || normalized
                .split('/')
                .any(|part| part == ".." || part.is_empty());
        if unsafe_path {
            continue;
        }
        let bytes = contents.len();
        if bytes > 500_000 || total_bytes + bytes > 5_000_000 {
            continue;
        }
        total_bytes += bytes;
        let dest = target.join(&normalized);
        if let Some(parent) = dest.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::write(&dest, contents)?;
        written += 1;
    }
    if written == 0 {
        let _ = fs::remove_dir_all(&target);
        return Err(AppError::Invalid(
            "tidak ada file yang bisa dipasang".to_string(),
        ));
    }
    Ok(InstallResult {
        path: target.to_string_lossy().to_string(),
        files: written,
    })
}

fn skill_dir(app: &tauri::AppHandle) -> Result<(PathBuf, PathBuf), AppError> {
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
