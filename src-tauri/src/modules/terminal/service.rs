use std::process::Stdio;
use std::time::Duration;

use serde::Serialize;
use tokio::process::Command;

use crate::core::error::AppError;
use crate::core::redact::redact_text;
use crate::core::safe_path::root_dir;

const MAX_OUTPUT_CHARS: usize = 200_000;
const MAX_TIMEOUT_SECS: u64 = 300;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExecResult {
    pub ok: bool,
    pub exit_code: Option<i32>,
    pub output: String,
    pub timed_out: bool,
}

pub fn split_command_line(line: &str) -> Result<Vec<String>, AppError> {
    let trimmed = line.trim();
    if trimmed.is_empty() {
        return Err(AppError::Invalid("perintah kosong".to_string()));
    }
    if trimmed.len() > 4000 {
        return Err(AppError::Invalid("perintah terlalu panjang".to_string()));
    }
    if trimmed.chars().any(|c| c.is_control()) {
        return Err(AppError::Invalid(
            "perintah tidak boleh berisi karakter kontrol".to_string(),
        ));
    }
    let mut parts: Vec<String> = Vec::new();
    let mut current = String::new();
    let mut quote: Option<char> = None;
    let mut has_token = false;
    for ch in trimmed.chars() {
        match quote {
            Some(q) => {
                if ch == q {
                    quote = None;
                } else {
                    current.push(ch);
                }
            }
            None => {
                if ch == '"' || ch == '\'' {
                    quote = Some(ch);
                    has_token = true;
                } else if ch.is_whitespace() {
                    if has_token {
                        parts.push(std::mem::take(&mut current));
                        has_token = false;
                    }
                } else if matches!(ch, '|' | '&' | '>' | '<' | ';') {
                    return Err(AppError::Invalid(
                        "operator shell (| & > < ;) tidak didukung; jalankan program langsung"
                            .to_string(),
                    ));
                } else {
                    current.push(ch);
                    has_token = true;
                }
            }
        }
    }
    if quote.is_some() {
        return Err(AppError::Invalid("tanda kutip tidak ditutup".to_string()));
    }
    if has_token {
        parts.push(current);
    }
    if parts.is_empty() || parts.len() > 200 {
        return Err(AppError::Invalid("perintah tidak valid".to_string()));
    }
    Ok(parts)
}

pub async fn exec(
    directory: &str,
    line: &str,
    timeout_secs: Option<u64>,
) -> Result<ExecResult, AppError> {
    root_dir(directory)?;
    let parts = split_command_line(line)?;
    let program = &parts[0];
    let args = &parts[1..];
    let timeout = timeout_secs.unwrap_or(120).clamp(1, MAX_TIMEOUT_SECS);
    let mut command = Command::new(program);
    command
        .args(args)
        .current_dir(directory)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true);
    let child = command
        .spawn()
        .map_err(|e| AppError::Io(format!("gagal menjalankan {program}: {e}")))?;
    let output =
        match tokio::time::timeout(Duration::from_secs(timeout), child.wait_with_output()).await {
            Err(_) => {
                return Ok(ExecResult {
                    ok: false,
                    exit_code: None,
                    output: format!("timeout setelah {timeout} detik"),
                    timed_out: true,
                })
            }
            Ok(Err(e)) => return Err(AppError::Io(e.to_string())),
            Ok(Ok(output)) => output,
        };
    let stdout = String::from_utf8_lossy(&output.stdout);
    let stderr = String::from_utf8_lossy(&output.stderr);
    let combined = if stderr.trim().is_empty() {
        stdout.to_string()
    } else if stdout.trim().is_empty() {
        stderr.to_string()
    } else {
        format!("{stdout}\n{stderr}")
    };
    let redacted = redact_text(&combined);
    Ok(ExecResult {
        ok: output.status.success(),
        exit_code: output.status.code(),
        output: redacted.chars().take(MAX_OUTPUT_CHARS).collect(),
        timed_out: false,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn splits_quoted_arguments() {
        assert_eq!(
            split_command_line("git status --short").unwrap(),
            vec!["git", "status", "--short"]
        );
        assert_eq!(
            split_command_line("node -e \"console.log(1)\"").unwrap(),
            vec!["node", "-e", "console.log(1)"]
        );
        assert!(split_command_line("echo a | more").is_err());
        assert!(split_command_line("   ").is_err());
    }
}
