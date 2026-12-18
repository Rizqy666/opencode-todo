use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::extensions::models::ExtensionsStatus;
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
pub async fn extensions_toggle_mcp(
    app: AppHandle,
    name: String,
    connect: bool,
) -> Result<(), AppError> {
    service::toggle_mcp(&app, &name, connect).await
}
