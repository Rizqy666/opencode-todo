use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::extensions::models::{ExtensionsStatus, InstallResult, SkillsShResult};
use crate::modules::extensions::service;

#[tauri::command]
pub async fn extensions_status(app: AppHandle) -> Result<ExtensionsStatus, AppError> {
    service::status(&app).await
}

#[tauri::command]
pub fn extensions_toggle_skill(app: AppHandle, id: String, enabled: bool) -> Result<(), AppError> {
    service::toggle_skill(&app, &id, enabled)
}

#[tauri::command]
pub async fn extensions_search_skills(
    query: String,
    limit: Option<u32>,
) -> Result<Vec<SkillsShResult>, AppError> {
    service::search_skills_sh(&query, limit).await
}

#[tauri::command]
pub async fn extensions_trending_skills() -> Result<Vec<SkillsShResult>, AppError> {
    service::trending_skills_sh().await
}

#[tauri::command]
pub async fn extensions_install_skill(
    app: AppHandle,
    source: String,
    skill_id: String,
) -> Result<InstallResult, AppError> {
    service::install_skills_sh(&app, &source, &skill_id).await
}

#[tauri::command]
pub async fn extensions_toggle_mcp(
    app: AppHandle,
    name: String,
    connect: bool,
) -> Result<(), AppError> {
    service::toggle_mcp(&app, &name, connect).await
}
