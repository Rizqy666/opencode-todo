use std::fs;
use std::path::{Path, PathBuf};

use serde::Serialize;
use tauri::{AppHandle, Manager};
use uuid::Uuid;

use crate::core::{error::AppError, paths::AppPaths};

const DEV_HOP_PORT: u16 = 20673;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct HopProvision {
    pub installed_binary: bool,
    pub created_service_config: bool,
    pub binary_ready: bool,
    pub service_file_ready: bool,
}

fn find_bundled_hop(app: &AppHandle) -> Option<PathBuf> {
    if let Ok(explicit) = std::env::var("OPENCODE_HOP_BUNDLED") {
        let path = PathBuf::from(explicit);
        if path.is_file() {
            return Some(path);
        }
    }
    let mut candidates = Vec::new();
    if let Ok(resource_dir) = app.path().resource_dir() {
        candidates.push(resource_dir.join("opencode-hop.exe"));
        candidates.push(resource_dir.join("resources").join("opencode-hop.exe"));
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            candidates.push(dir.join("opencode-hop.exe"));
            candidates.push(dir.join("resources").join("opencode-hop.exe"));
        }
    }
    #[cfg(debug_assertions)]
    candidates.push(
        PathBuf::from(env!("CARGO_MANIFEST_DIR"))
            .join("resources")
            .join("opencode-hop.exe"),
    );
    candidates.into_iter().find(|path| path.is_file())
}

fn generate_password() -> String {
    format!("{}{}", Uuid::new_v4().simple(), Uuid::new_v4().simple())
}

pub fn provision(paths: &AppPaths, bundled: Option<&Path>) -> Result<HopProvision, AppError> {
    let mut installed_binary = false;
    let mut created_service_config = false;

    if let Some(source) = bundled.filter(|path| path.is_file()) {
        let needs_copy = !paths.hop_bin.is_file()
            || fs::metadata(&paths.hop_bin)
                .ok()
                .zip(fs::metadata(source).ok())
                .map(|(target, bundled_file)| target.len() != bundled_file.len())
                .unwrap_or(true);
        if needs_copy {
            if let Some(parent) = paths.hop_bin.parent() {
                fs::create_dir_all(parent)?;
            }
            match fs::copy(source, &paths.hop_bin) {
                Ok(_) => installed_binary = true,
                Err(err) if paths.hop_bin.is_file() => {
                    let _ = err;
                }
                Err(err) => return Err(err.into()),
            }
        }
    }

    if !paths.service_file.is_file() {
        if let Some(parent) = paths.service_file.parent() {
            fs::create_dir_all(parent)?;
        }
        let password = generate_password();
        let body = if cfg!(debug_assertions) {
            serde_json::json!({
                "password": password,
                "port": DEV_HOP_PORT,
                "url": format!("http://127.0.0.1:{DEV_HOP_PORT}")
            })
        } else {
            serde_json::json!({ "password": password })
        };
        let encoded = serde_json::to_string_pretty(&body)
            .map_err(|error| AppError::Invalid(error.to_string()))?;
        fs::write(&paths.service_file, encoded)?;
        created_service_config = true;
    }

    Ok(HopProvision {
        installed_binary,
        created_service_config,
        binary_ready: paths.hop_bin.is_file(),
        service_file_ready: paths.service_file.is_file(),
    })
}

#[tauri::command]
pub fn hop_ensure(app: AppHandle) -> Result<HopProvision, AppError> {
    let paths = AppPaths::resolve(&app)?;
    let bundled = find_bundled_hop(&app);
    provision(&paths, bundled.as_deref())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn temp_paths(tag: &str) -> AppPaths {
        let stamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or(0);
        let root = std::env::temp_dir().join(format!("opencode-todo-hop-{tag}-{stamp}"));
        let home = root.join("home");
        let config_dir = home.join(".config").join("opencode");
        let data_dir = home.join(".local").join("share").join("opencode");
        AppPaths {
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
            app_data_dir: root.join("app-data"),
        }
    }

    #[test]
    fn copies_bundled_binary_and_creates_service_config() {
        let paths = temp_paths("copy");
        let bundled = paths.home.join("bundle-opencode-hop.exe");
        fs::create_dir_all(paths.home.as_path()).unwrap();
        fs::write(&bundled, b"fake-hop").unwrap();

        let first = provision(&paths, Some(bundled.as_path())).unwrap();
        assert!(first.installed_binary);
        assert!(first.binary_ready);
        assert!(first.created_service_config);
        assert!(first.service_file_ready);
        assert_eq!(fs::read(&paths.hop_bin).unwrap(), b"fake-hop");

        let service: serde_json::Value =
            serde_json::from_str(&fs::read_to_string(&paths.service_file).unwrap()).unwrap();
        assert!(service["password"]
            .as_str()
            .is_some_and(|value| value.len() >= 32));

        let second = provision(&paths, None).unwrap();
        assert!(!second.installed_binary);
        assert!(!second.created_service_config);
        assert!(second.binary_ready);
        assert!(second.service_file_ready);

        let _ = fs::remove_dir_all(&paths.home);
    }

    #[test]
    fn reports_missing_binary_without_bundle() {
        let paths = temp_paths("missing");
        let result = provision(&paths, None).unwrap();
        assert!(!result.binary_ready);
        assert!(result.service_file_ready);
        let _ = fs::remove_dir_all(&paths.home);
    }
}
