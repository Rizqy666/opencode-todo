use serde::Serialize;
use tauri::AppHandle;

use crate::core::error::AppError;

const TASK_NAME: &str = "opencode-hop-guard";

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AutoRotateStatus {
    pub task: String,
    pub exists: bool,
    pub enabled: bool,
}

fn task_enabled(xml: &str) -> bool {
    !xml.contains("<Enabled>false</Enabled>")
}

async fn run_schtasks(args: &[&str]) -> Result<(bool, String), AppError> {
    let output = tokio::time::timeout(
        std::time::Duration::from_secs(15),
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
    Ok((output.status.success(), text))
}

pub async fn auto_rotate_status(_app: &AppHandle) -> Result<AutoRotateStatus, AppError> {
    let (ok, xml) = run_schtasks(&["/Query", "/TN", TASK_NAME, "/XML"]).await?;
    if !ok {
        return Ok(AutoRotateStatus {
            task: TASK_NAME.to_string(),
            exists: false,
            enabled: false,
        });
    }
    Ok(AutoRotateStatus {
        task: TASK_NAME.to_string(),
        exists: true,
        enabled: task_enabled(&xml),
    })
}

pub async fn set_auto_rotate(app: &AppHandle, enabled: bool) -> Result<AutoRotateStatus, AppError> {
    let current = auto_rotate_status(app).await?;
    if !current.exists {
        return Err(AppError::Invalid(format!(
            "tugas terjadwal {TASK_NAME} tidak ditemukan"
        )));
    }
    let flag = if enabled { "/ENABLE" } else { "/DISABLE" };
    let (ok, text) = run_schtasks(&["/Change", "/TN", TASK_NAME, flag]).await?;
    if !ok {
        return Err(AppError::Invalid(format!(
            "gagal mengubah rotasi otomatis: {}",
            text.trim()
        )));
    }
    auto_rotate_status(app).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_disabled_task_xml() {
        assert!(task_enabled(
            "<Settings><Interval>PT2M</Interval></Settings>"
        ));
        assert!(!task_enabled(
            "<Settings><Enabled>false</Enabled></Settings>"
        ));
    }
}
