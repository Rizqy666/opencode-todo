use std::path::PathBuf;

use serde::Serialize;
use tauri::{AppHandle, Manager};

use crate::core::error::AppError;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppPaths {
    pub home: PathBuf,
    pub config_dir: PathBuf,
    pub data_dir: PathBuf,
    pub app_data_dir: PathBuf,
    pub hop_bin: PathBuf,
    pub hop_db: PathBuf,
    pub service_file: PathBuf,
}

impl AppPaths {
    pub fn resolve(app: &AppHandle) -> Result<Self, AppError> {
        let resolver = app.path();
        let home = resolver
            .home_dir()
            .map_err(|e| AppError::Path(e.to_string()))?;
        let config_dir = home.join(".config").join("opencode");
        let data_dir = home.join(".local").join("share").join("opencode");
        let app_data_dir = resolver
            .app_data_dir()
            .map_err(|e| AppError::Path(e.to_string()))?;
        Ok(Self {
            hop_bin: home.join("bin").join("opencode-hop.exe"),
            hop_db: data_dir.join("opencode-hop.db"),
            service_file: config_dir.join("service-hop.json"),
            home,
            config_dir,
            data_dir,
            app_data_dir,
        })
    }
}
