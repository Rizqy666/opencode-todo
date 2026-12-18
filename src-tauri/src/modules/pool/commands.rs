use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::pool::service::{self, PoolStatus};

#[tauri::command]
pub fn pool_status(app: AppHandle) -> Result<PoolStatus, AppError> {
    service::status(&app)
}
