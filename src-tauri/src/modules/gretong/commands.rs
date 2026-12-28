use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::gretong::accounts::{self, GretongAccounts};
use crate::modules::gretong::service::{self, GretongStatus};

#[tauri::command]
pub async fn gretong_status(app: AppHandle) -> Result<GretongStatus, AppError> {
    service::status(&app).await
}

#[tauri::command]
pub async fn gretong_doctor(app: AppHandle) -> Result<String, AppError> {
    service::doctor(&app).await
}

#[tauri::command]
pub fn gretong_accounts(app: AppHandle) -> GretongAccounts {
    accounts::collect(&app)
}
