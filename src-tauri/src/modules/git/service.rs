use std::time::Duration;

use serde::Serialize;
use tokio::process::Command;

use crate::core::error::AppError;
use crate::core::safe_path::{clean_relative, root_dir};

const MAX_DIFF_CHARS: usize = 200_000;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GitFile {
    pub path: String,
    pub status: String,
    pub staged: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GitStatus {
    pub is_repo: bool,
    pub branch: String,
    pub files: Vec<GitFile>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GitCommandResult {
    pub ok: bool,
    pub output: String,
}

async fn run_git(directory: &str, args: &[&str]) -> Result<(bool, String, String), AppError> {
    root_dir(directory)?;
    let mut command = Command::new("git");
    command.arg("-C").arg(directory).args(args);
    let output = tokio::time::timeout(Duration::from_secs(30), command.output())
        .await
        .map_err(|_| AppError::Io("git timeout".to_string()))?
        .map_err(|e| AppError::Io(format!("gagal jalankan git: {e}")))?;
    Ok((
        output.status.success(),
        String::from_utf8_lossy(&output.stdout).to_string(),
        String::from_utf8_lossy(&output.stderr).to_string(),
    ))
}

fn parse_status(text: &str) -> Vec<GitFile> {
    let mut files = Vec::new();
    for line in text.lines() {
        if line.len() < 4 || files.len() >= 500 {
            continue;
        }
        let code: String = line.chars().take(2).collect();
        let raw_path = line[3..].trim();
        let path = raw_path
            .rsplit_once(" -> ")
            .map(|(_, next)| next.to_string())
            .unwrap_or_else(|| raw_path.to_string());
        let trimmed_code = code.trim();
        let status = if matches!(trimmed_code, "" | "??") {
            "?".to_string()
        } else {
            trimmed_code.to_string()
        };
        let staged = code
            .chars()
            .next()
            .map(|c| c != ' ' && c != '?')
            .unwrap_or(false);
        files.push(GitFile {
            path,
            status,
            staged,
        });
    }
    files
}

pub async fn status(directory: &str) -> Result<GitStatus, AppError> {
    let (ok, stdout, _) = run_git(directory, &["rev-parse", "--is-inside-work-tree"]).await?;
    if !ok || stdout.trim() != "true" {
        return Ok(GitStatus {
            is_repo: false,
            branch: String::new(),
            files: Vec::new(),
        });
    }
    let (_, branch, _) = run_git(directory, &["rev-parse", "--abbrev-ref", "HEAD"]).await?;
    let (_, status_out, _) = run_git(directory, &["status", "--porcelain=v1"]).await?;
    Ok(GitStatus {
        is_repo: true,
        branch: branch.trim().to_string(),
        files: parse_status(&status_out),
    })
}

fn safe_paths(paths: &[String]) -> Result<Vec<String>, AppError> {
    let mut clean = Vec::new();
    for raw in paths {
        let normalized = clean_relative(raw)?.to_string_lossy().replace('\\', "/");
        if !clean.contains(&normalized) {
            clean.push(normalized);
        }
        if clean.len() >= 300 {
            break;
        }
    }
    if clean.is_empty() {
        return Err(AppError::Invalid("tidak ada file dipilih".to_string()));
    }
    Ok(clean)
}

async fn untracked_diff(directory: &str, clean: &str) -> Option<String> {
    let (tracked, _, _) = run_git(directory, &["ls-files", "--error-unmatch", "--", clean])
        .await
        .ok()?;
    if tracked {
        return None;
    }
    let full = root_dir(directory).ok()?.join(clean);
    if !full.is_file() {
        return None;
    }
    let raw = std::fs::read_to_string(full).ok()?;
    let lines: Vec<&str> = raw.lines().collect();
    let body = lines
        .iter()
        .map(|line| format!("+{line}"))
        .collect::<Vec<_>>()
        .join("\n");
    Some(format!(
        "diff --git a/{clean} b/{clean}\nnew file (belum di-stage)\n--- /dev/null\n+++ b/{clean}\n@@ -0,0 +1,{} @@\n{body}",
        lines.len()
    ))
}

pub async fn diff(directory: &str, path: &str, staged: bool) -> Result<String, AppError> {
    let mut args: Vec<String> = vec!["diff".to_string()];
    if staged {
        args.push("--cached".to_string());
    }
    let clean_path = if path.trim().is_empty() {
        String::new()
    } else {
        clean_relative(path)?.to_string_lossy().replace('\\', "/")
    };
    if !clean_path.is_empty() {
        args.push("--".to_string());
        args.push(clean_path.clone());
    }
    let refs: Vec<&str> = args.iter().map(|value| value.as_str()).collect();
    let (_, stdout, stderr) = run_git(directory, &refs).await?;
    let text = if stdout.is_empty() { stderr } else { stdout };
    if text.trim().is_empty() && !staged && !clean_path.is_empty() {
        if let Some(preview) = untracked_diff(directory, &clean_path).await {
            return Ok(preview.chars().take(MAX_DIFF_CHARS).collect());
        }
    }
    Ok(text.chars().take(MAX_DIFF_CHARS).collect())
}

pub async fn stage(directory: &str, paths: &[String]) -> Result<GitCommandResult, AppError> {
    let clean = safe_paths(paths)?;
    let mut args: Vec<String> = vec!["add".to_string(), "--".to_string()];
    args.extend(clean);
    let refs: Vec<&str> = args.iter().map(|value| value.as_str()).collect();
    let (ok, stdout, stderr) = run_git(directory, &refs).await?;
    Ok(GitCommandResult {
        ok,
        output: format!("{stdout}{stderr}").trim().to_string(),
    })
}

pub async fn unstage(directory: &str, paths: &[String]) -> Result<GitCommandResult, AppError> {
    let clean = safe_paths(paths)?;
    let mut args: Vec<String> = vec![
        "reset".to_string(),
        "-q".to_string(),
        "HEAD".to_string(),
        "--".to_string(),
    ];
    args.extend(clean);
    let refs: Vec<&str> = args.iter().map(|value| value.as_str()).collect();
    let (ok, stdout, stderr) = run_git(directory, &refs).await?;
    Ok(GitCommandResult {
        ok,
        output: format!("{stdout}{stderr}").trim().to_string(),
    })
}

pub async fn commit(directory: &str, message: &str) -> Result<GitCommandResult, AppError> {
    let trimmed = message.trim();
    if trimmed.is_empty() || trimmed.chars().count() > 5000 {
        return Err(AppError::Invalid(
            "pesan commit wajib diisi (maks 5000 karakter)".to_string(),
        ));
    }
    let (ok, stdout, stderr) = run_git(directory, &["commit", "-m", trimmed]).await?;
    Ok(GitCommandResult {
        ok,
        output: format!("{stdout}{stderr}").trim().to_string(),
    })
}

pub async fn restore(directory: &str, path: &str) -> Result<GitCommandResult, AppError> {
    let clean = clean_relative(path)?.to_string_lossy().replace('\\', "/");
    let (ok, stdout, stderr) = run_git(
        directory,
        &[
            "restore",
            "--source=HEAD",
            "--staged",
            "--worktree",
            "--",
            &clean,
        ],
    )
    .await?;
    Ok(GitCommandResult {
        ok,
        output: format!("{stdout}{stderr}").trim().to_string(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_porcelain_status() {
        let files = parse_status(" M src/a.ts\nM  src/b.ts\n?? baru.txt\nR  old.ts -> new.ts\n");
        assert_eq!(files.len(), 4);
        assert_eq!(files[0].path, "src/a.ts");
        assert!(!files[0].staged);
        assert!(files[1].staged);
        assert_eq!(files[2].status, "?");
        assert_eq!(files[3].path, "new.ts");
    }
}
