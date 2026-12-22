use crate::core::error::AppError;
use crate::modules::cron::service::{self, CronTask};

#[tauri::command]
pub async fn cron_list() -> Result<Vec<CronTask>, AppError> {
    service::list_tasks().await
}

#[tauri::command]
pub async fn cron_run(name: String, path: String) -> Result<String, AppError> {
    service::run_task(&name, &path).await
}

#[tauri::command]
pub async fn cron_set_enabled(
    name: String,
    path: String,
    enabled: bool,
) -> Result<String, AppError> {
    service::set_task_enabled(&name, &path, enabled).await
}

#[tauri::command]
pub async fn cron_stop(name: String, path: String) -> Result<String, AppError> {
    service::stop_task(&name, &path).await
}

#[tauri::command]
pub fn cron_log_tail(
    source: Option<String>,
    lines: Option<usize>,
) -> Result<Vec<String>, AppError> {
    service::log_tail(source.as_deref(), lines)
}
