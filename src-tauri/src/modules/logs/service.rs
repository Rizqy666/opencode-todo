use std::fs;
use std::path::PathBuf;

use tauri::AppHandle;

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

pub fn export(app: &AppHandle, file_name: &str, content: &str) -> Result<String, AppError> {
    let name = file_name.trim();
    let safe_name = !name.is_empty()
        && name.len() <= 120
        && !name.starts_with('.')
        && !name.contains("..")
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'));
    if !safe_name {
        return Err(AppError::Invalid(
            "nama file ekspor tidak valid".to_string(),
        ));
    }
    if content.len() > 8 * 1024 * 1024 {
        return Err(AppError::Invalid(
            "konten log terlalu besar untuk diekspor".to_string(),
        ));
    }
    let paths = AppPaths::resolve(app)?;
    let dir = paths.app_data_dir.join("exports");
    fs::create_dir_all(&dir)?;
    let dir_canon = fs::canonicalize(&dir)?;
    let target = dir_canon.join(name);
    if target.parent() != Some(dir_canon.as_path()) {
        return Err(AppError::Invalid("path ekspor tidak valid".to_string()));
    }
    let body = if content.ends_with('\n') {
        content.to_string()
    } else {
        format!("{content}\n")
    };
    fs::write(&target, body)?;
    Ok(target.to_string_lossy().to_string())
}

fn tail_file(path: &std::path::Path, take: usize) -> Vec<String> {
    let raw = fs::read_to_string(path).unwrap_or_default();
    let all: Vec<&str> = raw.lines().collect();
    let start = all.len().saturating_sub(take);
    all[start..].iter().map(|line| redact_text(line)).collect()
}

fn latest_worker_log(home: &std::path::Path) -> Option<PathBuf> {
    let dir = home.join(".opencode-registrar").join("runs");
    fs::read_dir(dir)
        .ok()?
        .filter_map(|entry| entry.ok())
        .map(|entry| entry.path())
        .filter(|path| path.extension().and_then(|ext| ext.to_str()) == Some("log"))
        .max_by_key(|path| path.metadata().and_then(|meta| meta.modified()).ok())
}

pub fn tail(
    app: &tauri::AppHandle,
    source: &str,
    lines: Option<usize>,
) -> Result<Vec<String>, AppError> {
    let take = lines.unwrap_or(120).clamp(1, 500);
    if source == "farm" {
        let paths = AppPaths::resolve(app)?;
        let home = &paths.home;
        let worker_take = take.saturating_mul(2) / 3;
        let runner_take = take.saturating_sub(worker_take);
        let mut out = Vec::new();
        if let Some(worker) = latest_worker_log(home) {
            let name = worker
                .file_name()
                .and_then(|value| value.to_str())
                .unwrap_or("run.log")
                .to_string();
            out.push(format!("== Worker farm terakhir ({name}) =="));
            out.extend(tail_file(&worker, worker_take));
        } else {
            out.push("== Worker farm terakhir (belum ada log run) ==".to_string());
        }
        out.push(String::new());
        out.push("== Log runner ==".to_string());
        out.extend(tail_file(
            &home.join(".opencode-registrar").join("farm-runner.out.log"),
            runner_take,
        ));
        return Ok(out);
    }
    let path = log_path(app, source)?;
    Ok(tail_file(&path, take))
}
