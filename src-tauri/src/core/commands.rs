use serde::Serialize;
use tauri::AppHandle;

use crate::core::{error::AppError, paths::AppPaths};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: String,
    pub version: String,
    pub paths: AppPaths,
}

#[tauri::command]
pub fn app_info(app: AppHandle) -> Result<AppInfo, AppError> {
    let paths = AppPaths::resolve(&app)?;
    Ok(AppInfo {
        name: "opencode-todo".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        paths,
    })
}
