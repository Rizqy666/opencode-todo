use crate::core::error::AppError;
use crate::modules::files::service::{self, FileContent, FileListing};

#[tauri::command]
pub fn files_list(directory: String, path: Option<String>) -> Result<FileListing, AppError> {
    service::list(&directory, path.as_deref().unwrap_or(""))
}

#[tauri::command]
pub fn files_read(directory: String, path: String) -> Result<FileContent, AppError> {
    service::read(&directory, &path)
}

#[tauri::command]
pub fn files_write(directory: String, path: String, content: String) -> Result<String, AppError> {
    service::write(&directory, &path, &content)
}
