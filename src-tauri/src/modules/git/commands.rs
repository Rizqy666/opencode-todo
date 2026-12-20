use crate::core::error::AppError;
use crate::modules::git::service::{self, GitCommandResult, GitStatus};

#[tauri::command]
pub async fn git_status(directory: String) -> Result<GitStatus, AppError> {
    service::status(&directory).await
}

#[tauri::command]
pub async fn git_diff(directory: String, path: String, staged: bool) -> Result<String, AppError> {
    service::diff(&directory, &path, staged).await
}

#[tauri::command]
pub async fn git_stage(
    directory: String,
    paths: Vec<String>,
) -> Result<GitCommandResult, AppError> {
    service::stage(&directory, &paths).await
}

#[tauri::command]
pub async fn git_unstage(
    directory: String,
    paths: Vec<String>,
) -> Result<GitCommandResult, AppError> {
    service::unstage(&directory, &paths).await
}

#[tauri::command]
pub async fn git_commit(directory: String, message: String) -> Result<GitCommandResult, AppError> {
    service::commit(&directory, &message).await
}

#[tauri::command]
pub async fn git_restore(directory: String, path: String) -> Result<GitCommandResult, AppError> {
    service::restore(&directory, &path).await
}
