use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::processes::service::{self, ProcessSnapshot};

#[tauri::command]
pub async fn background_processes(app: AppHandle) -> Result<ProcessSnapshot, AppError> {
    service::snapshot(&app).await
}
