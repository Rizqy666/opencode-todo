use std::process::Stdio;
use std::time::Duration;

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::core::error::AppError;
use crate::core::redact::redact_text;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CronAction {
    pub execute: Option<String>,
    pub arguments: Option<String>,
    pub working_directory: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CronTrigger {
    pub kind: Option<String>,
    pub start_boundary: Option<String>,
    pub enabled: Option<bool>,
    pub interval: Option<String>,
    pub duration: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CronTask {
    pub name: String,
    pub path: String,
    pub state: String,
    pub description: Option<String>,
    pub actions: Vec<CronAction>,
    pub triggers: Vec<CronTrigger>,
    pub last_run_time: Option<String>,
    pub next_run_time: Option<String>,
    pub last_task_result: Option<i64>,
    pub missed_runs: Option<i64>,
}

const LIST_SCRIPT: &str = r#"
$ErrorActionPreference = 'SilentlyContinue'
$items = @()
foreach ($t in (Get-ScheduledTask | Where-Object { $_.TaskPath -notlike '\Microsoft\*' })) {
  $i = Get-ScheduledTaskInfo -TaskName $t.TaskName -TaskPath $t.TaskPath
  $actions = @($t.Actions | ForEach-Object { @{ execute = $_.Execute; arguments = $_.Arguments; workingDirectory = $_.WorkingDirectory } })
  $triggers = @($t.Triggers | ForEach-Object {
    $rep = $_.Repetition
    $kind = ''
    if ($_.CimClass -and $_.CimClass.CimClassName) { $kind = $_.CimClass.CimClassName }
    @{ kind = $kind; startBoundary = [string]$_.StartBoundary; enabled = [bool]$_.Enabled; interval = if ($rep) { [string]$rep.Interval } else { '' }; duration = if ($rep) { [string]$rep.Duration } else { '' } }
  })
  $last = ''
  if ($i.LastRunTime -and $i.LastRunTime.Year -gt 2000) { $last = $i.LastRunTime.ToString('o') }
  $next = ''
  if ($i.NextRunTime -and $i.NextRunTime.Year -gt 2000) { $next = $i.NextRunTime.ToString('o') }
  $items += @{
    name = [string]$t.TaskName
    path = [string]$t.TaskPath
    state = [string]$t.State
    description = [string]$t.Description
    actions = $actions
    triggers = $triggers
    lastRunTime = $last
    nextRunTime = $next
    lastTaskResult = [int64]$i.LastTaskResult
    missedRuns = [int64]$i.NumberOfMissedRuns
  }
}
$items | ConvertTo-Json -Depth 6 -Compress
"#;

pub async fn list_tasks() -> Result<Vec<CronTask>, AppError> {
    let mut cmd = tokio::process::Command::new("powershell");
    cmd.args([
        "-NoProfile",
        "-NonInteractive",
        "-ExecutionPolicy",
        "Bypass",
        "-Command",
        LIST_SCRIPT,
    ])
    .stdin(Stdio::null())
    .stdout(Stdio::piped())
    .stderr(Stdio::null())
    .kill_on_drop(true);
    let output = tokio::time::timeout(Duration::from_secs(25), cmd.output())
        .await
        .map_err(|_| AppError::Http("query scheduled task timeout".to_string()))?
        .map_err(|e| AppError::Io(format!("gagal menjalankan powershell: {e}")))?;
    if !output.status.success() {
        return Err(AppError::Io(format!(
            "Get-ScheduledTask gagal (exit {:?})",
            output.status.code()
        )));
    }
    let text = String::from_utf8_lossy(&output.stdout);
    let trimmed = text.trim();
    if trimmed.is_empty() {
        return Ok(Vec::new());
    }
    let value: Value = serde_json::from_str(trimmed)
        .map_err(|e| AppError::Invalid(format!("output task tidak valid: {e}")))?;
    let list = match value {
        Value::Array(items) => items,
        other => vec![other],
    };
    let mut tasks: Vec<CronTask> = list
        .into_iter()
        .filter_map(|item| serde_json::from_value::<CronTask>(item).ok())
        .collect();
    tasks.sort_by(|a, b| a.path.cmp(&b.path).then(a.name.cmp(&b.name)));
    Ok(tasks)
}

fn valid_task_part(value: &str, max: usize) -> bool {
    !value.is_empty()
        && value.len() <= max
        && value.chars().all(|c| {
            c.is_ascii_alphanumeric() || matches!(c, ' ' | '_' | '.' | '-' | '(' | ')' | '\\')
        })
}

fn validate_task<'a>(name: &'a str, path: &'a str) -> Result<(&'a str, &'a str), AppError> {
    let name = name.trim();
    let path = path.trim();
    if !valid_task_part(name, 200)
        || !valid_task_part(path, 300)
        || !path.starts_with('\\')
        || name.contains('\\')
        || name.contains("..")
        || path.contains("..")
    {
        return Err(AppError::Invalid("nama/path task tidak valid".to_string()));
    }
    Ok((name, path))
}

async fn task_verb(name: &str, path: &str, verb: &str, label: &str) -> Result<String, AppError> {
    let (name, path) = validate_task(name, path)?;
    let script = format!(
        "{verb} -TaskName '{}' -TaskPath '{}'",
        name.replace('\'', "''"),
        path.replace('\'', "''")
    );
    let mut cmd = tokio::process::Command::new("powershell");
    cmd.args([
        "-NoProfile",
        "-NonInteractive",
        "-ExecutionPolicy",
        "Bypass",
        "-Command",
        &script,
    ])
    .stdin(Stdio::null())
    .stdout(Stdio::piped())
    .stderr(Stdio::piped())
    .kill_on_drop(true);
    let output = tokio::time::timeout(Duration::from_secs(20), cmd.output())
        .await
        .map_err(|_| AppError::Http(format!("{label} timeout")))?
        .map_err(|e| AppError::Io(format!("gagal {label}: {e}")))?;
    if !output.status.success() {
        let err = String::from_utf8_lossy(&output.stderr).trim().to_string();
        return Err(AppError::Invalid(format!(
            "gagal {label}: {}",
            redact_text(&err)
        )));
    }
    Ok(format!("Task {name}: {label}"))
}

pub async fn run_task(name: &str, path: &str) -> Result<String, AppError> {
    let (name, path) = validate_task(name, path)?;
    task_verb(name, path, "Start-ScheduledTask", "dijalankan").await
}

pub async fn set_task_enabled(name: &str, path: &str, enabled: bool) -> Result<String, AppError> {
    let verb = if enabled {
        "Enable-ScheduledTask"
    } else {
        "Disable-ScheduledTask"
    };
    let label = if enabled { "dilanjutkan" } else { "dijeda" };
    task_verb(name, path, verb, label).await
}

pub async fn stop_task(name: &str, path: &str) -> Result<String, AppError> {
    let (name, path) = validate_task(name, path)?;
    task_verb(name, path, "Stop-ScheduledTask", "dihentikan").await
}

pub fn log_tail(source: Option<&str>, lines: Option<usize>) -> Result<Vec<String>, AppError> {
    let home = dirs_home()?;
    let file = match source.unwrap_or("cron") {
        "cron" => home.join(".oci").join("cron.log"),
        "night-apply" => home.join(".oci").join("night-apply.log"),
        other => {
            return Err(AppError::Invalid(format!(
                "sumber log cron tidak dikenal: {other}"
            )))
        }
    };
    let raw = std::fs::read_to_string(&file).unwrap_or_default();
    let all: Vec<&str> = raw.lines().collect();
    let take = lines.unwrap_or(120).clamp(1, 500);
    let start = all.len().saturating_sub(take);
    Ok(all[start..].iter().map(|line| redact_text(line)).collect())
}

fn dirs_home() -> Result<std::path::PathBuf, AppError> {
    std::env::var("USERPROFILE")
        .map(std::path::PathBuf::from)
        .map_err(|_| AppError::Io("USERPROFILE tidak ditemukan".to_string()))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_task_parts() {
        assert!(valid_task_part("oci-night-apply", 200));
        assert!(valid_task_part("\\", 300));
        assert!(!valid_task_part("task'; calc", 200));
        assert!(!valid_task_part("", 200));
    }
}
