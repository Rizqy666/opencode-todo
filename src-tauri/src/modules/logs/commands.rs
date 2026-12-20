use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::logs::service;

#[tauri::command]
pub fn logs_tail(
    app: AppHandle,
    source: String,
    lines: Option<usize>,
) -> Result<Vec<String>, AppError> {
    service::tail(&app, &source, lines)
}

#[tauri::command]
pub fn logs_export(app: AppHandle, file_name: String, content: String) -> Result<String, AppError> {
    service::export(&app, &file_name, &content)
}
