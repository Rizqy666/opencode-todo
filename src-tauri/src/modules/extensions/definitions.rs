use std::fs;
use std::path::{Path, PathBuf};

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::modules::extensions::catalog::valid_id;
use crate::modules::extensions::models::{AgentInfo, CommandInfo};

fn parse_meta(raw: &str) -> (Option<String>, Option<String>) {
    let mut description: Option<String> = None;
    let mut mode: Option<String> = None;
    let mut lines = raw.lines();
    if lines.next().map(str::trim) != Some("---") {
        return (description, mode);
    }
    for line in lines.take(60) {
        let trimmed = line.trim();
        if trimmed == "---" {
            break;
        }
        if let Some(value) = trimmed.strip_prefix("description:") {
            let value = value.trim().trim_matches('"').trim_matches('\'');
            if !value.is_empty() {
                description = Some(value.to_string());
            }
        }
        if let Some(value) = trimmed.strip_prefix("mode:") {
            let value = value.trim().trim_matches('"').trim_matches('\'');
            if !value.is_empty() {
                mode = Some(value.to_string());
            }
        }
    }
    (description, mode)
}

fn collect_markdown(dir: &Path, prefix: &str, out: &mut Vec<(String, PathBuf)>, depth: usize) {
    if depth > 3 {
        return;
    }
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.filter_map(|item| item.ok()) {
        let name = entry.file_name().to_string_lossy().to_string();
        if name.starts_with('.') {
            continue;
        }
        let path = entry.path();
        if path.is_dir() {
            collect_markdown(&path, &format!("{prefix}{name}/"), out, depth + 1);
        } else if let Some(stem) = name.strip_suffix(".md") {
            out.push((format!("{prefix}{stem}"), path));
        }
    }
}

fn valid_relative_id(id: &str) -> bool {
    !id.is_empty()
        && id.split('/').count() <= 4
        && id
            .split('/')
            .all(|part| valid_id(part) && part != "." && part != "..")
}

fn roots(app: &tauri::AppHandle, kind: &str) -> Result<(Vec<PathBuf>, PathBuf), AppError> {
    let paths = AppPaths::resolve(app)?;
    let (names, disabled_name) = match kind {
        "agents" => (["agents", "agent"], "disabled-agents"),
        "commands" => (["commands", "command"], "disabled-commands"),
        _ => {
            return Err(AppError::Invalid(format!(
                "jenis ekstensi tidak dikenal: {kind}"
            )))
        }
    };
    let enabled: Vec<PathBuf> = names
        .iter()
        .map(|name| paths.config_dir.join(name))
        .filter(|dir| dir.is_dir())
        .collect();
    Ok((enabled, paths.app_data_dir.join(disabled_name)))
}

fn scan(app: &tauri::AppHandle, kind: &str) -> Result<Vec<(String, PathBuf, bool)>, AppError> {
    let (enabled, disabled) = roots(app, kind)?;
    let mut files: Vec<(String, PathBuf, bool)> = Vec::new();
    for root in &enabled {
        let mut found = Vec::new();
        collect_markdown(root, "", &mut found, 0);
        for (id, path) in found {
            if !files.iter().any(|(existing, _, _)| existing == &id) {
                files.push((id, path, true));
            }
        }
    }
    let mut disabled_found = Vec::new();
    collect_markdown(&disabled, "", &mut disabled_found, 0);
    for (id, path) in disabled_found {
        if !files.iter().any(|(existing, _, _)| existing == &id) {
            files.push((id, path, false));
        }
    }
    files.sort_by(|a, b| b.2.cmp(&a.2).then(a.0.cmp(&b.0)));
    Ok(files)
}

pub fn scan_agents(app: &tauri::AppHandle) -> Result<Vec<AgentInfo>, AppError> {
    let files = scan(app, "agents")?;
    Ok(files
        .into_iter()
        .map(|(id, path, enabled)| {
            let raw = fs::read_to_string(&path).unwrap_or_default();
            let (description, mode) = parse_meta(&raw);
            let name = id.rsplit('/').next().unwrap_or(&id).to_string();
            AgentInfo {
                id,
                name,
                description,
                mode,
                enabled,
            }
        })
        .collect())
}

pub fn scan_commands(app: &tauri::AppHandle) -> Result<Vec<CommandInfo>, AppError> {
    let files = scan(app, "commands")?;
    Ok(files
        .into_iter()
        .map(|(id, path, enabled)| {
            let raw = fs::read_to_string(&path).unwrap_or_default();
            let (description, _) = parse_meta(&raw);
            let name = id.rsplit('/').next().unwrap_or(&id).to_string();
            CommandInfo {
                id,
                name,
                description,
                enabled,
            }
        })
        .collect())
}

pub fn toggle(app: &tauri::AppHandle, kind: &str, id: &str, enabled: bool) -> Result<(), AppError> {
    if !valid_relative_id(id) {
        return Err(AppError::Invalid(format!("id {kind} tidak valid: {id}")));
    }
    let (enabled_roots, disabled) = roots(app, kind)?;
    let relative = format!("{id}.md");
    let target_root = enabled_roots.first().cloned().unwrap_or_else(|| {
        AppPaths::resolve(app)
            .map(|p| p.config_dir.join(kind))
            .unwrap_or_default()
    });
    let (from, to) = if enabled {
        (disabled.join(&relative), target_root.join(&relative))
    } else {
        let found = enabled_roots
            .iter()
            .map(|root| root.join(&relative))
            .find(|path| path.is_file());
        let Some(from) = found else {
            return Err(AppError::Invalid(format!(
                "file {kind} tidak ditemukan: {id}"
            )));
        };
        (from, disabled.join(&relative))
    };
    if !from.is_file() {
        return Err(AppError::Invalid(format!(
            "file {kind} tidak ditemukan: {}",
            from.to_string_lossy()
        )));
    }
    if to.exists() {
        return Err(AppError::Invalid(format!(
            "target sudah ada: {}",
            to.to_string_lossy()
        )));
    }
    if let Some(parent) = to.parent() {
        fs::create_dir_all(parent)?;
    }
    fs::rename(&from, &to).map_err(|e| AppError::Io(format!("gagal pindah file {kind}: {e}")))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_relative_ids() {
        assert!(valid_relative_id("codebase-memory"));
        assert!(valid_relative_id("ops/deploy"));
        assert!(!valid_relative_id("../escape"));
        assert!(!valid_relative_id("a/b/c/d/e"));
        assert!(!valid_relative_id(""));
    }

    #[test]
    fn parses_frontmatter() {
        let raw = "---\ndescription: Scout agent\nmode: subagent\n---\nbody";
        let (description, mode) = parse_meta(raw);
        assert_eq!(description.as_deref(), Some("Scout agent"));
        assert_eq!(mode.as_deref(), Some("subagent"));
    }
}
