use crate::core::error::AppError;
use crate::modules::terminal::service::{self, ExecResult};

#[tauri::command]
pub async fn workspace_exec(
    directory: String,
    command: String,
    timeout_secs: Option<u64>,
) -> Result<ExecResult, AppError> {
    service::exec(&directory, &command, timeout_secs).await
}
