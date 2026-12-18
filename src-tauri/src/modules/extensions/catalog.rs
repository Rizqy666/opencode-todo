use std::fs;

use serde_json::Value;

use crate::core::error::AppError;
use crate::modules::extensions::models::{InstallResult, SkillsShResult};
use crate::modules::extensions::service::skill_dir;

pub(super) fn valid_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 80
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.')
}

pub(super) fn valid_source(source: &str) -> bool {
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
