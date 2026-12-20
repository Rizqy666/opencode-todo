use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::pool::auto_rotate::{self, AutoRotateStatus};
use crate::modules::pool::service::{self, PoolStatus};

#[tauri::command]
pub fn pool_status(app: AppHandle) -> Result<PoolStatus, AppError> {
    service::status(&app)
}

#[tauri::command]
pub async fn pool_force_rotate(app: AppHandle) -> Result<String, AppError> {
    service::force_rotate(&app).await
}

#[tauri::command]
pub async fn pool_auto_rotate(app: AppHandle) -> Result<AutoRotateStatus, AppError> {
    auto_rotate::auto_rotate_status(&app).await
}

#[tauri::command]
pub async fn pool_set_auto_rotate(
    app: AppHandle,
    enabled: bool,
) -> Result<AutoRotateStatus, AppError> {
    auto_rotate::set_auto_rotate(&app, enabled).await
}
