use std::fs;
use std::path::PathBuf;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::core::redact::redact_text;

fn log_path(app: &tauri::AppHandle, source: &str) -> Result<PathBuf, AppError> {
    let paths = AppPaths::resolve(app)?;
    match source {
        "hop" => Ok(paths
            .home
            .join(".local")
            .join("share")
            .join("opencode")
            .join("log")
            .join("opencode.log")),
        "farm" => Ok(paths
            .home
            .join(".opencode-registrar")
            .join("farm-runner.out.log")),
        "app" => Ok(paths.app_data_dir.join("logs").join("app.log")),
        other => Err(AppError::Invalid(format!(
            "sumber log tidak dikenal: {other}"
        ))),
    }
}

pub fn export(path: &str, content: &str) -> Result<String, AppError> {
    let trimmed = path.trim();
    let target = PathBuf::from(trimmed);
    if trimmed.is_empty() || target.file_name().is_none() || target.is_dir() {
        return Err(AppError::Invalid("path ekspor tidak valid".to_string()));
    }
    if content.len() > 8 * 1024 * 1024 {
        return Err(AppError::Invalid(
            "konten log terlalu besar untuk diekspor".to_string(),
        ));
    }
    if let Some(parent) = target.parent() {
        if !parent.as_os_str().is_empty() && !parent.is_dir() {
            return Err(AppError::Invalid(
                "folder tujuan ekspor tidak ditemukan".to_string(),
            ));
        }
    }
    let body = if content.ends_with('\n') {
        content.to_string()
    } else {
        format!("{content}\n")
    };
    fs::write(&target, body)?;
    Ok(target.to_string_lossy().to_string())
}

pub fn tail(
    app: &tauri::AppHandle,
    source: &str,
    lines: Option<usize>,
) -> Result<Vec<String>, AppError> {
    let path = log_path(app, source)?;
    let raw = fs::read_to_string(path).unwrap_or_default();
    let all: Vec<&str> = raw.lines().collect();
    let take = lines.unwrap_or(120).clamp(1, 500);
    let start = all.len().saturating_sub(take);
    Ok(all[start..].iter().map(|line| redact_text(line)).collect())
}
