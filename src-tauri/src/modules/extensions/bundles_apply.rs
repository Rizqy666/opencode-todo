use std::collections::HashSet;
use std::fs;

use serde::Serialize;
use tauri::Manager;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::core::state::AppState;
use crate::modules::extensions::builtin_skills;
use crate::modules::extensions::bundles::find_bundle;
use crate::modules::extensions::catalog::install_skills_sh;
use crate::modules::extensions::config;
use crate::modules::extensions::service::{self, skill_dir};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BundleApplyResult {
    pub skills: Vec<String>,
    pub mcp: Vec<String>,
    pub plugins: Vec<String>,
    pub messages: Vec<String>,
    pub installed: bool,
}

fn existing_mcp_names(app: &tauri::AppHandle) -> HashSet<String> {
    let Ok(paths) = AppPaths::resolve(app) else {
        return HashSet::new();
    };
    let Ok(raw) = fs::read_to_string(paths.config_dir.join("opencode.json")) else {
        return HashSet::new();
    };
    let Ok(value) = serde_json::from_str::<serde_json::Value>(&raw) else {
        return HashSet::new();
    };
    value
        .get("mcp")
        .and_then(|mcp| mcp.as_object())
        .map(|obj| obj.keys().cloned().collect())
        .unwrap_or_default()
}

pub async fn apply_bundle(app: &tauri::AppHandle, id: &str) -> Result<BundleApplyResult, AppError> {
    let bundle = {
        let state = app.state::<AppState>();
        let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
        find_bundle(&conn, id)
    }
    .ok_or_else(|| AppError::Invalid(format!("paket tidak ditemukan: {id}")))?;
    let (skills_dir, disabled_dir) = skill_dir(app)?;
    let mut messages = Vec::new();
    let mut installed = false;
    let mut skills = Vec::new();
    for item in &bundle.skills {
        if skills_dir.join(&item.skill_id).is_dir() {
            skills.push(item.skill_id.clone());
            continue;
        }
        if disabled_dir.join(&item.skill_id).is_dir() {
            match service::toggle_skill(app, &item.skill_id, true) {
                Ok(()) => {
                    skills.push(item.skill_id.clone());
                    messages.push(format!("+aktif skill {}", item.skill_id));
                    installed = true;
                }
                Err(err) => messages.push(format!("gagal aktifkan skill {}: {err}", item.skill_id)),
            }
            continue;
        }
        if item.source == "builtin" {
            match builtin_skills::write_builtin_skill(&item.skill_id, &skills_dir) {
                Ok(()) => {
                    skills.push(item.skill_id.clone());
                    messages.push(format!("+skill bawaan {}", item.skill_id));
                    installed = true;
                }
                Err(err) => messages.push(format!("gagal skill {}: {err}", item.skill_id)),
            }
            continue;
        }
        if item.source.is_empty() {
            messages.push(format!(
                "skill {} belum terpasang dan tanpa sumber",
                item.skill_id
            ));
            continue;
        }
        match install_skills_sh(app, &item.source, &item.skill_id).await {
            Ok(_) => {
                skills.push(item.skill_id.clone());
                messages.push(format!("+skill {}", item.skill_id));
                installed = true;
            }
            Err(err) => messages.push(format!("gagal skill {}: {err}", item.skill_id)),
        }
    }

    let mut mcp_names = existing_mcp_names(app);
    let mut mcp = Vec::new();
    for item in &bundle.mcp {
        if mcp_names.contains(&item.name) {
            mcp.push(item.name.clone());
            continue;
        }
        let Some(command) = item.command.as_ref().filter(|cmd| !cmd.is_empty()) else {
            messages.push(format!(
                "MCP {} belum terdaftar dan tanpa command",
                item.name
            ));
            continue;
        };
        match config::add_mcp(app, &item.name, None, Some(command.clone()), None, None).await {
            Ok(_) => {
                mcp_names.insert(item.name.clone());
                mcp.push(item.name.clone());
                messages.push(format!("+MCP {}", item.name));
                installed = true;
            }
            Err(err) => messages.push(format!("gagal MCP {}: {err}", item.name)),
        }
    }
    if let Ok(status) = service::status(app).await {
        for name in &mcp {
            let connected = status
                .mcp
                .iter()
                .find(|server| &server.name == name)
                .map(|server| server.connected)
                .unwrap_or(false);
            if connected {
                continue;
            }
            match service::toggle_mcp(app, name, true).await {
                Ok(()) => {
                    messages.push(format!("+aktif MCP {name}"));
                    installed = true;
                }
                Err(err) => messages.push(format!("gagal aktifkan MCP {name}: {err}")),
            }
        }
    }

    let plugin_config = config::plugin_config(app).unwrap_or_default();
    let mut plugins = Vec::new();
    for package in &bundle.plugins {
        match plugin_config.iter().find(|item| &item.package == package) {
            None => messages.push(format!("plugin {package} belum terdaftar")),
            Some(entry) if entry.enabled => plugins.push(package.clone()),
            Some(_) => match config::toggle_plugin(app, package, true) {
                Ok(()) => {
                    plugins.push(package.clone());
                    messages.push(format!("+aktif plugin {package}"));
                    installed = true;
                }
                Err(err) => messages.push(format!("gagal aktifkan plugin {package}: {err}")),
            },
        }
    }

    Ok(BundleApplyResult {
        skills,
        mcp,
        plugins,
        messages,
        installed,
    })
}
