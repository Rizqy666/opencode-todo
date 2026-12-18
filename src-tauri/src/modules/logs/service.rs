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
