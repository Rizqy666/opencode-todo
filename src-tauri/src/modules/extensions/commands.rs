use tauri::{AppHandle, Manager};

use crate::core::error::AppError;
use crate::core::state::AppState;
use crate::modules::extensions::bundles::{self, SkillBundle};
use crate::modules::extensions::bundles_apply::{self, BundleApplyResult};
use crate::modules::extensions::files::{self, FileAudit};
use crate::modules::extensions::models::{
    ExtensionsStatus, InstallResult, SkillAudit, SkillsShResult,
};
use crate::modules::extensions::{audit, catalog, config, definitions, service};

#[tauri::command]
pub async fn extensions_status(app: AppHandle) -> Result<ExtensionsStatus, AppError> {
    service::status(&app).await
}

#[tauri::command]
pub fn extensions_toggle_skill(app: AppHandle, id: String, enabled: bool) -> Result<(), AppError> {
    service::toggle_skill(&app, &id, enabled)
}

#[tauri::command]
pub fn extensions_toggle_agent(app: AppHandle, id: String, enabled: bool) -> Result<(), AppError> {
    definitions::toggle(&app, "agents", &id, enabled)
}

#[tauri::command]
pub fn extensions_toggle_command(
    app: AppHandle,
    id: String,
    enabled: bool,
) -> Result<(), AppError> {
    definitions::toggle(&app, "commands", &id, enabled)
}

#[tauri::command]
pub async fn extensions_search_skills(
    query: String,
    limit: Option<u32>,
) -> Result<Vec<SkillsShResult>, AppError> {
    catalog::search_skills_sh(&query, limit).await
}

#[tauri::command]
pub async fn extensions_trending_skills() -> Result<Vec<SkillsShResult>, AppError> {
    catalog::trending_skills_sh().await
}

#[tauri::command]
pub async fn extensions_install_skill(
    app: AppHandle,
    source: String,
    skill_id: String,
) -> Result<InstallResult, AppError> {
    catalog::install_skills_sh(&app, &source, &skill_id).await
}

#[tauri::command]
pub async fn extensions_toggle_mcp(
    app: AppHandle,
    name: String,
    connect: bool,
) -> Result<(), AppError> {
    service::toggle_mcp(&app, &name, connect).await
}

#[tauri::command]
pub async fn extensions_add_mcp(
    app: AppHandle,
    name: String,
    url: Option<String>,
    command: Option<Vec<String>>,
    env: Option<Vec<String>>,
    headers: Option<Vec<String>>,
) -> Result<String, AppError> {
    config::add_mcp(&app, &name, url, command, env, headers).await
}

#[tauri::command]
pub fn extensions_toggle_plugin(
    app: AppHandle,
    package: String,
    enabled: bool,
) -> Result<(), AppError> {
    config::toggle_plugin(&app, &package, enabled)
}

#[tauri::command]
pub async fn extensions_skill_audit(
    source: String,
    skill_id: String,
) -> Result<Vec<SkillAudit>, AppError> {
    audit::skill_audit(&source, &skill_id).await
}

#[tauri::command]
pub fn extensions_audit_file(path: String) -> Result<FileAudit, AppError> {
    files::audit_file(&path)
}

#[tauri::command]
pub fn extensions_import_skill(app: AppHandle, path: String) -> Result<String, AppError> {
    files::import_skill(&app, &path)
}

#[tauri::command]
pub fn extensions_bundles(app: AppHandle) -> Result<Vec<SkillBundle>, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    Ok(bundles::all_bundles(&conn))
}

#[tauri::command]
pub fn extensions_save_bundle(
    app: AppHandle,
    bundle: SkillBundle,
) -> Result<Vec<SkillBundle>, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    bundles::save_bundle(&conn, bundle)
}

#[tauri::command]
pub fn extensions_delete_bundle(app: AppHandle, id: String) -> Result<Vec<SkillBundle>, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    bundles::delete_bundle(&conn, &id)
}

#[tauri::command]
pub async fn extensions_apply_bundle(
    app: AppHandle,
    id: String,
) -> Result<BundleApplyResult, AppError> {
    bundles_apply::apply_bundle(&app, &id).await
}

#[tauri::command]
pub fn extensions_import_config(
    app: AppHandle,
    path: String,
    kind: String,
) -> Result<Vec<String>, AppError> {
    files::import_config(&app, &path, &kind)
}
