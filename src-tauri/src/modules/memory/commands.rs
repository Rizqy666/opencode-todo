use crate::core::error::AppError;
use crate::modules::memory::service::{self, MemoryProject};

#[tauri::command]
pub async fn memory_projects() -> Result<Vec<MemoryProject>, AppError> {
    service::list_projects().await
}
