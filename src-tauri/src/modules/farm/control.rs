use std::fs;
use std::time::Duration;

use serde_json::Value;
use tauri::AppHandle;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::modules::farm::service::RestartResult;

const TASK_NAME: &str = "opencode-hop-farm-runner";

fn task_disabled(xml: &str) -> bool {
    xml.contains("<Enabled>false</Enabled>")
}

fn query_task_enabled() -> Option<bool> {
    let output = std::process::Command::new("schtasks")
        .args(["/Query", "/TN", TASK_NAME, "/XML"])
        .output()
        .ok()?;
    if !output.status.success() {
        return None;
    }
    let xml = String::from_utf8_lossy(&output.stdout);
    Some(!task_disabled(&xml))
}

pub fn task_paused() -> bool {
    matches!(query_task_enabled(), Some(false))
}

async fn run_schtasks(args: &[&str]) -> Result<String, AppError> {
    let output = tokio::time::timeout(
        Duration::from_secs(15),
        tokio::process::Command::new("schtasks").args(args).output(),
    )
    .await
    .map_err(|_| AppError::Io("schtasks timeout".to_string()))?
    .map_err(|err| AppError::Io(format!("schtasks gagal dijalankan: {err}")))?;
    let text = format!(
        "{}{}",
        String::from_utf8_lossy(&output.stdout),
        String::from_utf8_lossy(&output.stderr)
    );
    if output.status.success() {
        Ok(text)
    } else {
        Err(AppError::Invalid(format!(
            "schtasks gagal: {}",
            text.trim()
        )))
    }
}

fn runner_pids(paths: &AppPaths) -> Vec<u32> {
    let mut pids: Vec<u32> = Vec::new();
    if let Ok(raw) = fs::read_to_string(&paths.farm_runner_file) {
        if let Ok(value) = serde_json::from_str::<Value>(&raw) {
            if let Some(pid) = value.get("pid").and_then(|p| p.as_u64()) {
                pids.push(pid as u32);
            }
            if let Some(slots) = value.get("slots").and_then(|s| s.as_array()) {
                for slot in slots {
                    if let Some(pid) = slot.get("pid").and_then(|p| p.as_u64()) {
                        let pid = pid as u32;
                        if !pids.contains(&pid) {
                            pids.push(pid);
                        }
                    }
                }
            }
        }
    }
    let pid_file = paths
        .home
        .join(".opencode-registrar")
        .join("farm-runner.pid");
    if let Ok(raw) = fs::read_to_string(pid_file) {
        if let Ok(pid) = raw.trim().parse::<u32>() {
            if !pids.contains(&pid) {
                pids.push(pid);
            }
        }
    }
    pids
}

async fn kill_target(pid: u32) {
    let pid_text = pid.to_string();
    let _ = tokio::time::timeout(
        Duration::from_secs(10),
        tokio::process::Command::new("taskkill")
            .args(["/PID", &pid_text, "/T", "/F"])
            .output(),
    )
    .await;
}

pub async fn set_paused(app: &AppHandle, paused: bool) -> RestartResult {
    let paths = match AppPaths::resolve(app) {
        Ok(paths) => paths,
        Err(err) => {
            return RestartResult {
                ok: false,
                message: format!("gagal membaca path: {err}"),
            }
        }
    };
    let flag = if paused { "/DISABLE" } else { "/ENABLE" };
    if let Err(err) = run_schtasks(&["/Change", "/TN", TASK_NAME, flag]).await {
        return RestartResult {
            ok: false,
            message: format!("gagal ubah tugas terjadwal: {err}"),
        };
    }
    if paused {
        for pid in runner_pids(&paths) {
            kill_target(pid).await;
        }
        RestartResult {
            ok: true,
            message: "Farm dijeda: runner dihentikan dan watchdog dinonaktifkan.".to_string(),
        }
    } else {
        crate::modules::gretong::service::stop_quiet(app).await;
        if let Err(err) = run_schtasks(&["/Run", "/TN", TASK_NAME]).await {
            return RestartResult {
                ok: false,
                message: format!("tugas diaktifkan, tapi gagal dijalankan: {err}"),
            };
        }
        RestartResult {
            ok: true,
            message:
                "Farm TH dilanjutkan (Gretong dihentikan): watchdog aktif dan runner dijalankan."
                    .to_string(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_disabled_task_xml() {
        assert!(!task_disabled(
            "<Settings><Interval>PT5M</Interval></Settings>"
        ));
        assert!(task_disabled(
            "<Settings><Enabled>false</Enabled></Settings>"
        ));
    }
}
