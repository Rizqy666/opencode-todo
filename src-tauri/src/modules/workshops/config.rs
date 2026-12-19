use std::fs;
use std::path::PathBuf;

use chrono::Utc;
use serde_json::{json, Map, Value};
use tauri::{AppHandle, Manager};

use crate::core::db::get_setting;
use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::core::state::AppState;
use crate::modules::extensions::bundles::find_bundle;
use crate::modules::workshops::service;

const SETTINGS_KEY: &str = "workspace_project_config";

fn package_of(entry: &Value) -> Option<String> {
    entry.as_str().map(|s| s.to_string()).or_else(|| {
        entry
            .get("package")
            .and_then(|p| p.as_str())
            .map(|s| s.to_string())
    })
}

fn string_list(value: Option<&Value>) -> Vec<String> {
    value
        .and_then(|v| v.as_array())
        .map(|items| {
            items
                .iter()
                .filter_map(|item| item.as_str().map(|s| s.to_string()))
                .collect()
        })
        .unwrap_or_default()
}

pub fn apply_project_config(app: &AppHandle, id: &str) -> Result<String, AppError> {
    let state = app.state::<AppState>();
    let (workshop, mut managed_all, bundle_mcp, bundle_plugins) = {
        let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
        let workshop = service::get(&conn, id)?
            .ok_or_else(|| AppError::Invalid("workspace tidak ditemukan".to_string()))?;
        let managed_all: Map<String, Value> = get_setting(&conn, SETTINGS_KEY)
            .and_then(|text| serde_json::from_str(&text).ok())
            .unwrap_or_default();
        let mut bundle_mcp: Vec<String> = Vec::new();
        let mut bundle_plugins: Vec<String> = Vec::new();
        if let Some(advanced) = workshop.advanced.as_ref() {
            for bundle_id in &advanced.bundles {
                if let Some(bundle) = find_bundle(&conn, bundle_id) {
                    for item in bundle.mcp {
                        if !bundle_mcp.contains(&item.name) {
                            bundle_mcp.push(item.name);
                        }
                    }
                    for package in bundle.plugins {
                        if !bundle_plugins.contains(&package) {
                            bundle_plugins.push(package);
                        }
                    }
                }
            }
        }
        (workshop, managed_all, bundle_mcp, bundle_plugins)
    };
    let advanced = workshop.advanced.clone().unwrap_or_default();
    let mut selected_mcp = advanced.mcp.clone();
    for name in bundle_mcp {
        if !selected_mcp.contains(&name) {
            selected_mcp.push(name);
        }
    }
    let mut selected_plugins = advanced.plugins.clone();
    for package in bundle_plugins {
        if !selected_plugins.contains(&package) {
            selected_plugins.push(package);
        }
    }
    let prev = managed_all.remove(id).unwrap_or(json!({}));
    let prev_mcp = string_list(prev.get("mcp"));
    let prev_plugins = string_list(prev.get("plugins"));
    if selected_mcp.is_empty()
        && selected_plugins.is_empty()
        && prev_mcp.is_empty()
        && prev_plugins.is_empty()
    {
        return Ok("Tidak ada MCP/plugin workspace untuk diterapkan.".to_string());
    }

    let workspace_dir = PathBuf::from(&workshop.path);
    if !workspace_dir.is_dir() {
        return Err(AppError::Invalid(format!(
            "folder workspace tidak ditemukan: {}",
            workshop.path
        )));
    }
    let paths = AppPaths::resolve(app)?;
    let global: Value = fs::read_to_string(paths.config_dir.join("opencode.json"))
        .ok()
        .and_then(|text| serde_json::from_str(&text).ok())
        .unwrap_or_else(|| json!({}));
    let project_config = workspace_dir.join("opencode.json");
    let mut project: Value = fs::read_to_string(&project_config)
        .ok()
        .and_then(|text| serde_json::from_str(&text).ok())
        .unwrap_or_else(|| json!({}));
    let obj = project
        .as_object_mut()
        .ok_or_else(|| AppError::Invalid("opencode.json project harus object JSON".to_string()))?;

    let mut project_mcp = obj
        .get("mcp")
        .and_then(|m| m.as_object())
        .cloned()
        .unwrap_or_default();
    for name in &prev_mcp {
        if !selected_mcp.contains(name) {
            project_mcp.remove(name);
        }
    }
    let global_mcp = global.get("mcp").and_then(|m| m.as_object());
    let mut applied_mcp = Vec::new();
    for name in &selected_mcp {
        if let Some(definition) = global_mcp.and_then(|m| m.get(name)) {
            project_mcp.insert(name.clone(), definition.clone());
            applied_mcp.push(name.clone());
        }
    }
    if project_mcp.is_empty() {
        obj.remove("mcp");
    } else {
        obj.insert("mcp".to_string(), Value::Object(project_mcp));
    }

    let mut project_plugins: Vec<Value> = obj
        .get("plugins")
        .and_then(|p| p.as_array())
        .cloned()
        .unwrap_or_default();
    if !prev_plugins.is_empty() {
        project_plugins.retain(|entry| match package_of(entry) {
            Some(package) => {
                !(prev_plugins.contains(&package) && !selected_plugins.contains(&package))
            }
            None => true,
        });
    }
    let global_plugins = global
        .get("plugins")
        .and_then(|p| p.as_array())
        .cloned()
        .unwrap_or_default();
    let mut applied_plugins = Vec::new();
    for package in &selected_plugins {
        if project_plugins
            .iter()
            .any(|entry| package_of(entry).as_deref() == Some(package.as_str()))
        {
            applied_plugins.push(package.clone());
            continue;
        }
        let definition = global_plugins
            .iter()
            .find(|entry| package_of(entry).as_deref() == Some(package.as_str()))
            .cloned()
            .unwrap_or_else(|| Value::String(package.clone()));
        project_plugins.push(definition);
        applied_plugins.push(package.clone());
    }
    if project_plugins.is_empty() {
        obj.remove("plugins");
    } else {
        obj.insert("plugins".to_string(), Value::Array(project_plugins));
    }

    let stamp = Utc::now().timestamp();
    if project_config.exists() {
        let _ = fs::copy(
            &project_config,
            project_config.with_file_name(format!("opencode.json.bak-{stamp}")),
        );
    }
    let temp = project_config.with_file_name(format!("opencode.json.tmp-{stamp}"));
    fs::write(
        &temp,
        serde_json::to_string_pretty(&project).map_err(|e| AppError::Io(e.to_string()))?,
    )
    .map_err(|e| AppError::Io(format!("gagal tulis config project: {e}")))?;
    fs::rename(&temp, &project_config)
        .map_err(|e| AppError::Io(format!("gagal mengganti config project: {e}")))?;

    managed_all.insert(
        id.to_string(),
        json!({ "mcp": applied_mcp, "plugins": applied_plugins }),
    );
    {
        let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
        conn.execute(
            "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
            [
                SETTINGS_KEY.to_string(),
                serde_json::to_string(&Value::Object(managed_all)).unwrap_or_default(),
            ],
        )
        .map_err(|e| AppError::Io(e.to_string()))?;
    }
    Ok(format!(
        "Config project diperbarui ({} MCP, {} plugin) → {}",
        applied_mcp.len(),
        applied_plugins.len(),
        project_config.to_string_lossy()
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_package_from_string_or_object() {
        assert_eq!(package_of(&json!("pkg-a")).as_deref(), Some("pkg-a"));
        assert_eq!(
            package_of(&json!({ "package": "pkg-b", "options": {} })).as_deref(),
            Some("pkg-b")
        );
        assert_eq!(package_of(&json!({ "options": {} })), None);
    }

    #[test]
    fn parses_string_lists() {
        assert_eq!(string_list(Some(&json!(["a", 3, "b"]))), vec!["a", "b"]);
        assert!(string_list(None).is_empty());
    }
}
