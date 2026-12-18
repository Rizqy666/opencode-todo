use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::farm::service::{self, FarmStatus};

#[tauri::command]
pub fn farm_status(app: AppHandle) -> Result<FarmStatus, AppError> {
    service::status(&app)
}
