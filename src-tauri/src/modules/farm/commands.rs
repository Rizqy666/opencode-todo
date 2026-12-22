use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::farm::control;
use crate::modules::farm::service::{self, FarmStatus, RestartResult};

#[tauri::command]
pub fn farm_status(app: AppHandle) -> Result<FarmStatus, AppError> {
    service::status(&app)
}

#[tauri::command]
pub fn farm_log_tail(app: AppHandle, lines: Option<usize>) -> Result<Vec<String>, AppError> {
    service::log_tail(&app, lines)
}

#[tauri::command]
pub async fn farm_restart_runner() -> Result<RestartResult, AppError> {
    Ok(service::restart_runner().await)
}

#[tauri::command]
pub async fn farm_set_paused(app: AppHandle, paused: bool) -> Result<RestartResult, AppError> {
    Ok(control::set_paused(&app, paused).await)
}
