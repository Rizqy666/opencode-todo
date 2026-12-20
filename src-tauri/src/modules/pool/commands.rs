use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::pool::service::{self, PoolStatus};

#[tauri::command]
pub fn pool_status(app: AppHandle) -> Result<PoolStatus, AppError> {
    service::status(&app)
}

#[tauri::command]
pub async fn pool_force_rotate(app: AppHandle) -> Result<String, AppError> {
    service::force_rotate(&app).await
}
