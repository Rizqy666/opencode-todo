use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::gretong::accounts::{self, GretongAccounts};
use crate::modules::gretong::logs::{self, GretongLogs};
use crate::modules::gretong::service::{self, GretongResult, GretongStatus};

#[tauri::command]
pub async fn gretong_status(app: AppHandle) -> Result<GretongStatus, AppError> {
    service::status(&app).await
}

#[tauri::command]
pub async fn gretong_start(app: AppHandle) -> Result<GretongResult, AppError> {
    Ok(service::start(&app).await)
}

#[tauri::command]
pub async fn gretong_stop(app: AppHandle) -> Result<GretongResult, AppError> {
    Ok(service::stop(&app).await)
}

#[tauri::command]
pub async fn gretong_doctor(app: AppHandle) -> Result<String, AppError> {
    service::doctor(&app).await
}

#[tauri::command]
pub async fn gretong_models(app: AppHandle) -> Result<Vec<String>, AppError> {
    service::models(&app).await
}

#[tauri::command]
pub fn gretong_logs(app: AppHandle, lines: Option<usize>) -> GretongLogs {
    logs::collect(&app, lines.unwrap_or(200))
}

#[tauri::command]
pub fn gretong_accounts(app: AppHandle) -> GretongAccounts {
    accounts::collect(&app)
}
