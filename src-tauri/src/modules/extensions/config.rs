use std::fs;
use std::path::PathBuf;
use std::time::Duration;

use serde_json::Value;
use tauri::Manager;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::core::redact::redact_text;
use crate::core::state::AppState;
use crate::modules::extensions::models::PluginConfigEntry;

const DISABLED_PLUGINS_KEY: &str = "disabled_plugins";

fn config_path(app: &tauri::AppHandle) -> Result<PathBuf, AppError> {
    Ok(AppPaths::resolve(app)?.config_dir.join("opencode.json"))
}

fn read_config(path: &PathBuf) -> Result<Value, AppError> {
    let raw = fs::read_to_string(path)
        .map_err(|e| AppError::Io(format!("gagal membaca config hop: {e}")))?;
    serde_json::from_str::<Value>(&raw)
        .map_err(|e| AppError::Invalid(format!("config hop bukan JSON valid: {e}")))
}

fn plugin_package(entry: &Value) -> Option<String> {
    entry.as_str().map(|s| s.to_string()).or_else(|| {
        entry
            .get("package")
            .and_then(|p| p.as_str())
            .map(|s| s.to_string())
    })
}

fn disabled_list(app: &tauri::AppHandle) -> Vec<Value> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    let raw: Option<String> = conn
        .query_row(
            "SELECT value FROM settings WHERE key = ?1",
            [DISABLED_PLUGINS_KEY],
            |row| row.get(0),
        )
        .ok();
    raw.and_then(|text| serde_json::from_str::<Vec<Value>>(&text).ok())
        .unwrap_or_default()
}

fn save_disabled_list(app: &tauri::AppHandle, list: &[Value]) -> Result<(), AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    conn.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
        [
            DISABLED_PLUGINS_KEY,
            &serde_json::to_string(list).unwrap_or_default(),
        ],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(())
}

fn write_config_atomic(path: &PathBuf, config: &Value) -> Result<String, AppError> {
    let stamp = chrono::Utc::now().timestamp();
    let backup = path.with_file_name(format!("opencode.json.bak-{stamp}"));
    if path.exists() {
        fs::copy(path, &backup).map_err(|e| AppError::Io(format!("backup config gagal: {e}")))?;
    }
    let pretty = serde_json::to_string_pretty(config)
        .map_err(|e| AppError::Invalid(format!("gagal serialisasi config: {e}")))?;
    let temp = path.with_file_name(format!("opencode.json.tmp-{stamp}"));
    fs::write(&temp, pretty).map_err(|e| AppError::Io(format!("gagal tulis config: {e}")))?;
    fs::rename(&temp, path).map_err(|e| AppError::Io(format!("gagal ganti config: {e}")))?;
    Ok(backup.to_string_lossy().to_string())
}

pub fn plugin_config(app: &tauri::AppHandle) -> Result<Vec<PluginConfigEntry>, AppError> {
    let path = config_path(app)?;
    let mut entries = Vec::new();
    if path.exists() {
        let config = read_config(&path)?;
        if let Some(items) = config.get("plugins").and_then(|p| p.as_array()) {
            for item in items {
                if let Some(package) = plugin_package(item) {
                    entries.push(PluginConfigEntry {
                        package,
                        enabled: true,
                    });
                }
            }
        }
    }
    for item in disabled_list(app) {
        if let Some(package) = plugin_package(&item) {
            entries.push(PluginConfigEntry {
                package,
                enabled: false,
            });
        }
    }
    Ok(entries)
}

pub fn toggle_plugin(app: &tauri::AppHandle, package: &str, enabled: bool) -> Result<(), AppError> {
    let package = package.trim();
    if package.is_empty() || package.len() > 300 || package.chars().any(|c| c.is_control()) {
        return Err(AppError::Invalid("package plugin tidak valid".to_string()));
    }
    let path = config_path(app)?;
    let mut config = read_config(&path)?;
    let obj = config
        .as_object_mut()
        .ok_or_else(|| AppError::Invalid("config hop harus object JSON".to_string()))?;
    let mut plugins = obj
        .get("plugins")
        .and_then(|p| p.as_array())
        .cloned()
        .unwrap_or_default();
    let mut disabled = disabled_list(app);
    if enabled {
        let Some(index) = disabled
            .iter()
            .position(|item| plugin_package(item).as_deref() == Some(package))
        else {
            return Err(AppError::Invalid(format!(
                "plugin tidak ditemukan: {package}"
            )));
        };
        let entry = disabled.remove(index);
        if !plugins
            .iter()
            .any(|item| plugin_package(item).as_deref() == Some(package))
        {
            plugins.push(entry);
        }
        obj.insert("plugins".to_string(), Value::Array(plugins));
    } else {
        let Some(index) = plugins
            .iter()
            .position(|item| plugin_package(item).as_deref() == Some(package))
        else {
            return Err(AppError::Invalid(format!(
                "plugin tidak ada di config: {package}"
            )));
        };
        let entry = plugins.remove(index);
        if !disabled
            .iter()
            .any(|item| plugin_package(item).as_deref() == Some(package))
        {
            disabled.push(entry);
        }
        if plugins.is_empty() {
            obj.remove("plugins");
        } else {
            obj.insert("plugins".to_string(), Value::Array(plugins));
        }
    }
    write_config_atomic(&path, &config)?;
    save_disabled_list(app, &disabled)?;
    Ok(())
}

fn valid_flag_values(values: &[String], label: &str) -> Result<(), AppError> {
    for value in values {
        if value.len() > 400
            || value.chars().any(|c| c.is_control())
            || !value.contains('=')
            || value.starts_with('=')
        {
            return Err(AppError::Invalid(format!(
                "format {label} harus key=value (maks 400 karakter)"
            )));
        }
    }
    Ok(())
}

pub async fn add_mcp(
    app: &tauri::AppHandle,
    name: &str,
    url: Option<String>,
    command: Option<Vec<String>>,
    env: Option<Vec<String>>,
    headers: Option<Vec<String>>,
) -> Result<String, AppError> {
    let name = name.trim();
    if !super::catalog::valid_id(name) {
        return Err(AppError::Invalid(format!("nama MCP tidak valid: {name}")));
    }
    let url = url.map(|u| u.trim().to_string()).filter(|u| !u.is_empty());
    let command: Vec<String> = command
        .unwrap_or_default()
        .into_iter()
        .map(|c| c.trim().to_string())
        .filter(|c| !c.is_empty())
        .collect();
    if url.is_none() && command.is_empty() {
        return Err(AppError::Invalid(
            "isi URL (MCP remote) atau command (MCP lokal)".to_string(),
        ));
    }
    if let Some(ref target) = url {
        if !(target.starts_with("http://") || target.starts_with("https://"))
            || target.len() > 500
            || target.chars().any(|c| c.is_control() || c.is_whitespace())
        {
            return Err(AppError::Invalid("URL MCP harus http/https".to_string()));
        }
    }
    if command.len() > 20
        || command
            .iter()
            .any(|c| c.len() > 400 || c.chars().any(|ch| ch.is_control()))
    {
        return Err(AppError::Invalid("command MCP tidak valid".to_string()));
    }
    let env = env.unwrap_or_default();
    let headers = headers.unwrap_or_default();
    valid_flag_values(&env, "env")?;
    valid_flag_values(&headers, "header")?;
    let paths = AppPaths::resolve(app)?;
    let mut cmd = tokio::process::Command::new(&paths.hop_bin);
    cmd.envs(paths.hop_envs());
    cmd.arg("mcp").arg("add").arg("--global").arg(name);
    if let Some(ref target) = url {
        cmd.arg("--url").arg(target);
    }
    for item in &env {
        cmd.arg("--env").arg(item);
    }
    for item in &headers {
        cmd.arg("--header").arg(item);
    }
    if !command.is_empty() {
        cmd.arg("--");
        for part in &command {
            cmd.arg(part);
        }
    }
    let output = tokio::time::timeout(Duration::from_secs(30), cmd.output())
        .await
        .map_err(|_| AppError::Http("opencode-hop mcp add timeout".to_string()))?
        .map_err(|e| AppError::Io(format!("gagal menjalankan opencode-hop: {e}")))?;
    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        let stdout = String::from_utf8_lossy(&output.stdout);
        let detail = if stderr.trim().is_empty() {
            stdout
        } else {
            stderr
        };
        return Err(AppError::Invalid(format!(
            "mcp add gagal: {}",
            redact_text(detail.trim())
        )));
    }
    Ok(format!("MCP {name} ditambahkan ke config global"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn reads_plugin_package_from_string_or_object() {
        assert_eq!(plugin_package(&json!("pkg-a")).as_deref(), Some("pkg-a"));
        assert_eq!(
            plugin_package(&json!({ "package": "pkg-b", "options": {} })).as_deref(),
            Some("pkg-b")
        );
        assert_eq!(plugin_package(&json!({ "options": {} })), None);
    }

    #[test]
    fn rejects_bad_flag_values() {
        assert!(valid_flag_values(&["A=1".to_string()], "env").is_ok());
        assert!(valid_flag_values(&["NOEQUALS".to_string()], "env").is_err());
        assert!(valid_flag_values(&["=1".to_string()], "env").is_err());
    }
}
