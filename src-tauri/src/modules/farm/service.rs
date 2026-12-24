use std::fs;

use serde::Serialize;
use serde_json::Value;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;
use crate::core::redact::redact_text;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RunnerInfo {
    pub pid: Option<i64>,
    pub running: bool,
    pub added: i64,
    pub pool_thk: i64,
    pub attempts: Option<i64>,
    pub updated_at: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FarmStatus {
    pub pool_total: usize,
    pub pool_thk: usize,
    pub pool_other: usize,
    pub harvest_total: usize,
    pub guard_bad: usize,
    pub runner: Option<RunnerInfo>,
    pub runner_age_seconds: Option<i64>,
    pub last_ingest_age_seconds: Option<i64>,
    pub last_activity_age_seconds: Option<i64>,
    pub paused: bool,
    pub pool_file: String,
    pub harvest_file: String,
}

fn count_lines(path: &std::path::Path) -> usize {
    fs::read_to_string(path)
        .map(|raw| raw.lines().filter(|line| !line.trim().is_empty()).count())
        .unwrap_or(0)
}

fn count_prefix(path: &std::path::Path, prefix: &str) -> usize {
    fs::read_to_string(path)
        .map(|raw| {
            raw.lines()
                .filter(|line| line.trim_start().starts_with(prefix))
                .count()
        })
        .unwrap_or(0)
}

fn count_guard(path: &std::path::Path) -> usize {
    fs::read_to_string(path)
        .ok()
        .and_then(|raw| serde_json::from_str::<Value>(&raw).ok())
        .and_then(|value| value.as_object().map(|obj| obj.len()))
        .unwrap_or(0)
}

fn ingest_line_age(app: &tauri::AppHandle) -> Option<i64> {
    let paths = AppPaths::resolve(app).ok()?;
    let log_path = paths
        .home
        .join(".opencode-registrar")
        .join("farm-runner.out.log");
    let raw = fs::read_to_string(log_path).ok()?;
    for line in raw.lines().rev() {
        if !line.contains("INGEST") {
            continue;
        }
        let stamp = line.strip_prefix('[')?.split(']').next()?;
        let parsed = chrono::DateTime::parse_from_rfc3339(stamp).ok()?;
        return Some((chrono::Utc::now() - parsed.with_timezone(&chrono::Utc)).num_seconds());
    }
    None
}

fn file_age_seconds(path: &std::path::Path) -> Option<i64> {
    let modified = fs::metadata(path).ok()?.modified().ok()?;
    let stamp: chrono::DateTime<chrono::Utc> = modified.into();
    Some((chrono::Utc::now() - stamp).num_seconds().max(0))
}

fn newest_age(candidates: impl IntoIterator<Item = Option<i64>>) -> Option<i64> {
    candidates.into_iter().flatten().min()
}

fn last_ingest_age(app: &tauri::AppHandle) -> Option<i64> {
    let paths = AppPaths::resolve(app).ok()?;
    newest_age([
        ingest_line_age(app),
        file_age_seconds(&paths.pool_file),
        file_age_seconds(&paths.harvest_file),
    ])
}

fn last_activity_age(app: &tauri::AppHandle) -> Option<i64> {
    let paths = AppPaths::resolve(app).ok()?;
    let worker_age = latest_worker_log(&paths).and_then(|path| file_age_seconds(&path));
    newest_age([
        worker_age,
        ingest_line_age(app),
        file_age_seconds(&paths.pool_file),
        file_age_seconds(&paths.harvest_file),
    ])
}

fn parse_runner(path: &std::path::Path) -> Option<(RunnerInfo, Option<i64>)> {
    let raw = fs::read_to_string(path).ok()?;
    let value: Value = serde_json::from_str(&raw).ok()?;
    let slots = value.get("slots").and_then(|s| s.as_array());
    let slot = slots.and_then(|items| items.first());
    let running = slot
        .and_then(|s| s.get("running"))
        .and_then(|r| r.as_bool())
        .unwrap_or(false);
    let updated_at = value
        .get("updatedAt")
        .and_then(|t| t.as_str())
        .map(|s| s.to_string());
    let age = updated_at.as_deref().and_then(|raw| {
        chrono::DateTime::parse_from_rfc3339(raw)
            .ok()
            .map(|dt| (chrono::Utc::now() - dt.with_timezone(&chrono::Utc)).num_seconds())
    });
    Some((
        RunnerInfo {
            pid: value.get("pid").and_then(|p| p.as_i64()),
            running,
            added: value.get("added").and_then(|a| a.as_i64()).unwrap_or(0),
            pool_thk: value.get("poolThk").and_then(|p| p.as_i64()).unwrap_or(0),
            attempts: slot
                .and_then(|s| s.get("attempts"))
                .and_then(|a| a.as_i64()),
            updated_at,
        },
        age,
    ))
}

pub fn status(app: &tauri::AppHandle) -> Result<FarmStatus, AppError> {
    let paths = AppPaths::resolve(app)?;
    let pool_total = count_lines(&paths.pool_file);
    let pool_thk = count_prefix(&paths.pool_file, "thk");
    let (runner, runner_age_seconds) = match parse_runner(&paths.farm_runner_file) {
        Some((info, age)) => (Some(info), age),
        None => (None, None),
    };
    Ok(FarmStatus {
        pool_total,
        pool_thk,
        pool_other: pool_total.saturating_sub(pool_thk),
        harvest_total: count_lines(&paths.harvest_file),
        guard_bad: count_guard(&paths.guard_bad_file),
        runner,
        runner_age_seconds,
        last_ingest_age_seconds: last_ingest_age(app),
        last_activity_age_seconds: last_activity_age(app),
        paused: crate::modules::farm::control::task_paused(),
        pool_file: paths.pool_file.to_string_lossy().to_string(),
        harvest_file: paths.harvest_file.to_string_lossy().to_string(),
    })
}

fn latest_worker_log(paths: &AppPaths) -> Option<std::path::PathBuf> {
    let dir = paths.home.join(".opencode-registrar").join("runs");
    fs::read_dir(dir)
        .ok()?
        .filter_map(|entry| entry.ok())
        .map(|entry| entry.path())
        .filter(|path| path.extension().and_then(|ext| ext.to_str()) == Some("log"))
        .max_by_key(|path| path.metadata().and_then(|meta| meta.modified()).ok())
}

fn tail_lines(path: &std::path::Path, take: usize) -> Vec<String> {
    let raw = fs::read_to_string(path).unwrap_or_default();
    let all: Vec<&str> = raw.lines().collect();
    let start = all.len().saturating_sub(take);
    all[start..].iter().map(|line| redact_text(line)).collect()
}

pub fn log_tail(app: &tauri::AppHandle, lines: Option<usize>) -> Result<Vec<String>, AppError> {
    let paths = AppPaths::resolve(app)?;
    let reg = paths.home.join(".opencode-registrar");
    let runner_log = reg.join("farm-runner.out.log");
    let total = lines.unwrap_or(120).clamp(2, 300);
    let worker_take = total.saturating_mul(2) / 3;
    let runner_take = total.saturating_sub(worker_take);
    let mut out: Vec<String> = Vec::new();
    if let Some(worker) = latest_worker_log(&paths) {
        let name = worker
            .file_name()
            .and_then(|value| value.to_str())
            .unwrap_or("run.log")
            .to_string();
        out.push(format!("== Worker farm terakhir ({name}) =="));
        out.extend(tail_lines(&worker, worker_take));
    } else {
        out.push("== Worker farm terakhir (belum ada log run) ==".to_string());
    }
    out.push(String::new());
    out.push("== Log runner ==".to_string());
    out.extend(tail_lines(&runner_log, runner_take));
    Ok(out)
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RestartResult {
    pub ok: bool,
    pub message: String,
}

pub async fn restart_runner() -> RestartResult {
    const SCRIPT: &str = r#"$ErrorActionPreference='SilentlyContinue'
$task = Get-ScheduledTask -TaskName 'opencode-hop-farm-runner'
if (-not $task) { Write-Error 'task opencode-hop-farm-runner tidak ditemukan'; exit 1 }
$targets = @()
$json = Join-Path $env:USERPROFILE '.opencode-registrar/farm-runner.json'
if (Test-Path $json) {
  $j = Get-Content $json -Raw | ConvertFrom-Json
  if ($j.pid) { $targets += [int]$j.pid }
  foreach ($s in $j.slots) { if ($s.pid) { $targets += [int]$s.pid } }
}
$pidFile = Join-Path $env:USERPROFILE '.opencode-registrar/farm-runner.pid'
if (Test-Path $pidFile) { $p = Get-Content $pidFile | Select-Object -First 1; if ($p) { $targets += [int]$p } }
foreach ($target in ($targets | Select-Object -Unique)) { & taskkill /PID $target /T /F | Out-Null }
Start-Sleep -Seconds 1
Start-ScheduledTask -TaskName 'opencode-hop-farm-runner'
Start-Sleep -Seconds 2
Write-Output 'restarted'"#;
    let output = tokio::time::timeout(
        std::time::Duration::from_secs(25),
        tokio::process::Command::new("powershell")
            .args(["-NoProfile", "-NonInteractive", "-Command", SCRIPT])
            .output(),
    )
    .await;
    match output {
        Err(_) => RestartResult {
            ok: false,
            message: "timeout restart runner".to_string(),
        },
        Ok(Err(e)) => RestartResult {
            ok: false,
            message: format!("gagal menjalankan powershell: {e}"),
        },
        Ok(Ok(out)) => {
            let ok = out.status.success();
            let stdout = String::from_utf8_lossy(&out.stdout).trim().to_string();
            let stderr = String::from_utf8_lossy(&out.stderr).trim().to_string();
            RestartResult {
                ok,
                message: if ok {
                    if stdout.is_empty() {
                        "runner direstart".to_string()
                    } else {
                        stdout
                    }
                } else {
                    format!("restart gagal: {stderr}")
                },
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn counts_lines_and_prefix() {
        let dir = std::env::temp_dir().join("opencode-todo-farm-test");
        fs::create_dir_all(&dir).unwrap();
        let file = dir.join("pool.txt");
        fs::write(&file, "thk abc\nthk def\ncf xyz\n\n").unwrap();
        assert_eq!(count_lines(&file), 3);
        assert_eq!(count_prefix(&file, "thk"), 2);
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn newest_age_picks_most_recent_signal() {
        assert_eq!(newest_age([None, None, None]), None);
        assert_eq!(newest_age([Some(900), None, Some(30)]), Some(30));
        assert_eq!(newest_age([Some(1200), Some(700), None]), Some(700));
    }
}
