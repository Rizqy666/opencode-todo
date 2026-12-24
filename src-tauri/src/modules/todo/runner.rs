use std::process::Stdio;
use std::time::Duration;

use chrono::Utc;
use rusqlite::params;
use tauri::{AppHandle, Emitter, Manager};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;

use crate::core::db;
use crate::core::paths::AppPaths;
use crate::core::redact::redact_text;
use crate::core::service_info::ServiceInfo;
use crate::core::state::AppState;
use crate::modules::todo::models::{ProgressEvent, QueueSnapshot, Todo};
use crate::modules::todo::service as todo_service;

const MAX_SUMMARY_CHARS: usize = 8_000;
const MAX_ERROR_CHARS: usize = 500;
const BLOCKED_HINTS: [&str; 5] = [
    "allowance",
    "rate limit",
    "rate-limit",
    "too many requests",
    "quota",
];

#[derive(Debug, Default)]
pub struct QueueControl {
    pub running: bool,
    pub paused: bool,
    pub current: Option<String>,
}

pub fn snapshot(state: &AppState) -> QueueSnapshot {
    let q = state
        .queue
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    QueueSnapshot {
        running: q.running,
        paused: q.paused,
        current: q.current.clone(),
    }
}

pub fn start(app: AppHandle) {
    let state = app.state::<AppState>();
    {
        let mut q = state
            .queue
            .lock()
            .unwrap_or_else(|poison| poison.into_inner());
        if q.running {
            return;
        }
        q.running = true;
        q.paused = false;
    }
    tauri::async_runtime::spawn(async move {
        run_queue(app.clone()).await;
        let state = app.state::<AppState>();
        let mut q = state
            .queue
            .lock()
            .unwrap_or_else(|poison| poison.into_inner());
        q.running = false;
        q.current = None;
        let _ = app.emit("todo:changed", ());
    });
}

pub fn pause(app: &AppHandle) {
    let state = app.state::<AppState>();
    let mut q = state
        .queue
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    if q.running {
        q.paused = true;
    }
}

fn should_stop(state: &AppState) -> bool {
    let q = state
        .queue
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    q.paused
}

async fn run_queue(app: AppHandle) {
    while let Ok(Some(todo)) = take_next(&app) {
        if should_stop(&app.state::<AppState>()) {
            reset_to_pending(&app, &todo.id);
            break;
        }
        if let Some(spent) = crate::core::cost::budget_exceeded(&app) {
            reset_to_pending(&app, &todo.id);
            pause(&app);
            let _ = app.emit("todo:budget", spent);
            break;
        }
        run_one(&app, todo).await;
        let _ = app.emit("todo:changed", ());
    }
}

fn take_next(app: &AppHandle) -> Result<Option<Todo>, ()> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    if todo_service::has_running(&conn).unwrap_or(false) {
        return Err(());
    }
    let Ok(Some(todo)) = todo_service::next_pending(&conn) else {
        return Ok(None);
    };
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "UPDATE todos SET status = 'running', started_at = ?1, error = NULL, finished_at = NULL WHERE id = ?2",
        params![now, todo.id],
    )
    .map_err(|_| ())?;
    drop(conn);
    let mut q = state
        .queue
        .lock()
        .unwrap_or_else(|poison| poison.into_inner());
    q.current = Some(todo.id.clone());
    let _ = app.emit("todo:changed", ());
    Ok(Some(Todo {
        status: "running".to_string(),
        started_at: Some(now),
        error: None,
        finished_at: None,
        ..todo
    }))
}

fn reset_to_pending(app: &AppHandle, id: &str) {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    let _ = conn.execute(
        "UPDATE todos SET status = 'pending', started_at = NULL, finished_at = NULL WHERE id = ?1 AND status = 'running'",
        [id],
    );
}

async fn run_one(app: &AppHandle, todo: Todo) {
    let Ok(paths) = AppPaths::resolve(app) else {
        finalize(
            app,
            &todo.id,
            "failed",
            None,
            Some("gagal resolve path"),
            None,
        );
        return;
    };
    let timeout_minutes = read_timeout_minutes(app);
    let duration = Duration::from_secs(timeout_minutes * 60);
    let mut cmd = Command::new(&paths.hop_bin);
    cmd.envs(paths.hop_envs());
    cmd.arg("run")
        .arg("--format")
        .arg("json")
        .arg("--title")
        .arg(&todo.title);
    if let Some(model) = todo.model.as_deref().filter(|m| !m.is_empty()) {
        cmd.arg("--model").arg(model);
    }
    if let Some(agent) = todo.agent.as_deref().filter(|a| !a.is_empty()) {
        cmd.arg("--agent").arg(agent);
    }
    cmd.arg(&todo.prompt)
        .current_dir(&todo.project_dir)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);
    let info = ServiceInfo::load(&paths);
    if let Some(password) = info.password {
        cmd.env("OPENCODE_PASSWORD", password);
    }

    let collected = tokio::time::timeout(duration, collect_output(app, &todo.id, cmd)).await;
    match collected {
        Err(_) => {
            finalize(
                app,
                &todo.id,
                "failed",
                None,
                Some(&format!("timeout setelah {timeout_minutes} menit")),
                None,
            );
        }
        Ok(Err(err)) => finalize(app, &todo.id, "failed", None, Some(&err), None),
        Ok(Ok(result)) => {
            let lowered = result.stdout.to_lowercase();
            let blocked =
                !result.status_ok && BLOCKED_HINTS.iter().any(|hint| lowered.contains(hint));
            let status = if result.status_ok {
                "done"
            } else if blocked {
                "blocked"
            } else {
                "failed"
            };
            let error = if result.status_ok {
                None
            } else {
                Some(truncate(&result.tail, MAX_ERROR_CHARS))
            };
            let session_id = extract_session_id(&result.stdout);
            finalize(
                app,
                &todo.id,
                status,
                Some(&result.stdout),
                error.as_deref(),
                session_id.as_deref(),
            );
        }
    }
}

struct Collected {
    status_ok: bool,
    stdout: String,
    tail: String,
}

async fn collect_output(
    app: &AppHandle,
    todo_id: &str,
    mut cmd: Command,
) -> Result<Collected, String> {
    let mut child = cmd.spawn().map_err(|e| format!("gagal spawn hop: {e}"))?;
    let stdout = child.stdout.take().ok_or("stdout tidak tersedia")?;
    let stderr = child.stderr.take().ok_or("stderr tidak tersedia")?;
    let mut out_reader = BufReader::new(stdout).lines();
    let mut err_reader = BufReader::new(stderr).lines();
    let mut lines: Vec<String> = Vec::new();
    let mut tail_lines: Vec<String> = Vec::new();
    let mut stdout_open = true;
    let mut stderr_open = true;
    let mut linked_session: Option<String> = None;

    while stdout_open || stderr_open {
        tokio::select! {
            line = out_reader.next_line(), if stdout_open => match line {
                Ok(Some(text)) => {
                    let redacted = redact_text(&text);
                    if linked_session.is_none() {
                        if let Some(session_id) = extract_session_id(&text) {
                            linked_session = Some(session_id.clone());
                            link_session(app, todo_id, &session_id);
                        }
                    }
                    let _ = app.emit("todo:progress", ProgressEvent { id: todo_id.to_string(), line: redacted.clone() });
                    lines.push(redacted);
                }
                _ => stdout_open = false,
            },
            line = err_reader.next_line(), if stderr_open => match line {
                Ok(Some(text)) => {
                    let redacted = redact_text(&text);
                    tail_lines.push(redacted.clone());
                    let _ = app.emit("todo:progress", ProgressEvent { id: todo_id.to_string(), line: redacted });
                }
                _ => stderr_open = false,
            },
        }
    }
    let status = child.wait().await.map_err(|e| e.to_string())?;
    tail_lines.extend(lines.iter().rev().take(3).cloned().collect::<Vec<_>>());
    Ok(Collected {
        status_ok: status.success(),
        stdout: truncate(&lines.join("\n"), MAX_SUMMARY_CHARS),
        tail: tail_lines.join("\n"),
    })
}

fn extract_session_id(text: &str) -> Option<String> {
    for key in ["\"sessionID\":\"", "\"sessionId\":\"", "\"session_id\":\""] {
        if let Some(index) = text.find(key) {
            let rest = &text[index + key.len()..];
            let end = rest.find('"')?;
            let value = &rest[..end];
            if value.starts_with("ses") && value.len() <= 80 {
                return Some(value.to_string());
            }
        }
    }
    None
}

fn link_session(app: &AppHandle, todo_id: &str, session_id: &str) {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    let changed = conn
        .execute(
            "UPDATE todos SET session_id = ?1 WHERE id = ?2 AND (session_id IS NULL OR session_id <> ?1)",
            params![session_id, todo_id],
        )
        .unwrap_or(0);
    drop(conn);
    if changed > 0 {
        let _ = app.emit("todo:changed", ());
    }
}

fn finalize(
    app: &AppHandle,
    id: &str,
    status: &str,
    summary: Option<&str>,
    error: Option<&str>,
    session_id: Option<&str>,
) {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    let now = Utc::now().to_rfc3339();
    let _ = conn.execute(
        "UPDATE todos SET status = ?1, output_summary = ?2, error = ?3, finished_at = ?4, session_id = COALESCE(?6, session_id) WHERE id = ?5",
        params![status, summary, error, now, id, session_id],
    );
}

fn read_timeout_minutes(app: &AppHandle) -> u64 {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    db::get_setting(&conn, "todo.timeoutMinutes")
        .and_then(|v| v.trim().parse::<u64>().ok())
        .filter(|v| *v > 0)
        .unwrap_or(30)
}

fn truncate(text: &str, max_chars: usize) -> String {
    text.chars().take(max_chars).collect()
}
