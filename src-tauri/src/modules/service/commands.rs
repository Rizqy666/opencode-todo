use tauri::AppHandle;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::core::service_info::ServiceInfo;
use crate::modules::service::client::{self, ActionResult, ServiceStatus};

#[tauri::command]
pub async fn service_status(app: AppHandle) -> Result<ServiceStatus, AppError> {
    let paths = AppPaths::resolve(&app)?;
    let info = ServiceInfo::load(&paths);
    Ok(client::fetch_status(&info).await)
}

#[tauri::command]
pub async fn service_action(app: AppHandle, action: String) -> Result<ActionResult, AppError> {
    let paths = AppPaths::resolve(&app)?;
    let hop_bin = paths.hop_bin.to_string_lossy().to_string();
    Ok(client::run_service_action(&hop_bin, &action, &paths.hop_envs()).await)
}
