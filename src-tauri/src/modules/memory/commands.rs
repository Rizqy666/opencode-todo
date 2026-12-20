use crate::core::error::AppError;
use crate::modules::memory::service::{self, MemoryDoc, MemoryProject};

#[tauri::command]
pub async fn memory_projects() -> Result<Vec<MemoryProject>, AppError> {
    service::list_projects().await
}

#[tauri::command]
pub fn memory_docs(directory: String) -> Result<Vec<MemoryDoc>, AppError> {
    service::read_docs(&directory)
}

#[tauri::command]
pub fn memory_save(directory: String, name: String, content: String) -> Result<String, AppError> {
    service::save_doc(&directory, &name, &content)
}

#[tauri::command]
pub fn memory_append(directory: String, name: String, entry: String) -> Result<String, AppError> {
    service::append_doc(&directory, &name, &entry)
}
