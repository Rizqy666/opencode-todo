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
    pub pool_file: PathBuf,
    pub harvest_file: PathBuf,
    pub farm_runner_file: PathBuf,
    pub guard_bad_file: PathBuf,
}

impl AppPaths {
    pub fn resolve(app: &AppHandle) -> Result<Self, AppError> {
        let resolver = app.path();
        let real_home = resolver
            .home_dir()
            .map_err(|e| AppError::Path(e.to_string()))?;
        let base_app_data = resolver
            .app_data_dir()
            .map_err(|e| AppError::Path(e.to_string()))?;
        let (app_data_dir, home, config_dir, data_dir) = if cfg!(debug_assertions) {
            let app_data_dir = base_app_data.join("dev");
            let root = app_data_dir.join("profile");
            (
                app_data_dir,
                root.clone(),
                root.join(".config").join("opencode"),
                root.join(".local").join("share").join("opencode"),
            )
        } else {
            (
                base_app_data,
                real_home.clone(),
                real_home.join(".config").join("opencode"),
                real_home.join(".local").join("share").join("opencode"),
            )
        };
        Ok(Self {
            hop_bin: home.join("bin").join("opencode-hop.exe"),
            hop_db: data_dir.join("opencode-hop.db"),
            service_file: config_dir.join("service-hop.json"),
            pool_file: config_dir.join("tjk-pool.txt"),
            harvest_file: home
                .join(".opencode-registrar")
                .join("API-Keys-TokenHarbor.txt"),
            farm_runner_file: home.join(".opencode-registrar").join("farm-runner.json"),
            guard_bad_file: config_dir.join("hop-helpers").join("guard-bad.json"),
            home,
            config_dir,
            data_dir,
            app_data_dir,
        })
    }

    pub fn hop_envs(&self) -> Vec<(String, String)> {
        if !cfg!(debug_assertions) {
            return Vec::new();
        }
        let config_home = self.home.join(".config");
        let data_home = self.home.join(".local").join("share");
        let state_home = self.home.join(".local").join("state");
        let cache_home = self.home.join(".cache");
        vec![
            (
                "XDG_CONFIG_HOME".to_string(),
                config_home.to_string_lossy().to_string(),
            ),
            (
                "XDG_DATA_HOME".to_string(),
                data_home.to_string_lossy().to_string(),
            ),
            (
                "XDG_STATE_HOME".to_string(),
                state_home.to_string_lossy().to_string(),
            ),
            (
                "XDG_CACHE_HOME".to_string(),
                cache_home.to_string_lossy().to_string(),
            ),
            (
                "OPENCODE_CONFIG_DIR".to_string(),
                self.config_dir.to_string_lossy().to_string(),
            ),
            (
                "OPENCODE_DB".to_string(),
                self.hop_db.to_string_lossy().to_string(),
            ),
            (
                "OPENCODE_TJK_POOL".to_string(),
                self.pool_file.to_string_lossy().to_string(),
            ),
        ]
    }
}
