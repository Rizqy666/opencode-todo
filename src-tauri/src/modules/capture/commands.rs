use crate::core::error::AppError;
use crate::modules::capture::service;

#[tauri::command]
pub async fn capture_screen() -> Result<String, AppError> {
    service::capture_screen().await
}

#[tauri::command]
pub async fn capture_voice() -> Result<String, AppError> {
    service::capture_voice().await
}

#[tauri::command]
pub async fn ocr_image(data_uri: String) -> Result<String, AppError> {
    service::ocr_data_uri(&data_uri).await
}
