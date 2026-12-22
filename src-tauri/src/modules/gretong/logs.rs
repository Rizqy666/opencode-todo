use std::io::{Read, Seek, SeekFrom};
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use serde::Serialize;
use tauri::AppHandle;

use crate::core::paths::AppPaths;

const MAX_LOG_BYTES: u64 = 512 * 1024;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GretongLogs {
    pub updated_at: Option<u64>,
    pub text: String,
}

fn home(app: &AppHandle) -> Option<PathBuf> {
    let paths = AppPaths::resolve(app).ok()?;
    Some(paths.home.join(".gretong"))
}

fn redact(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut token = String::new();
    for ch in text.chars() {
        if ch.is_ascii_alphanumeric() || matches!(ch, '.' | '_' | '%' | '+' | '-' | '@') {
            token.push(ch);
            continue;
        }
        push_token(&mut out, &token);
        token.clear();
        out.push(ch);
    }
    push_token(&mut out, &token);
    out
}

fn push_token(out: &mut String, token: &str) {
    let at = token.find('@');
    if let Some(at) = at {
        let domain = &token[at + 1..];
        if domain.contains('.') && at > 0 {
            out.push_str("***@***");
            return;
        }
    }
    if token.starts_with("thk_") || token.starts_with("eyJ") || token.len() > 120 {
        out.push_str("***");
        return;
    }
    out.push_str(token);
}

fn read_tail(path: &Path, lines: usize) -> std::io::Result<(Vec<String>, Option<u64>)> {
    let mut file = std::fs::File::open(path)?;
    let meta = file.metadata()?;
    let updated_at = meta
        .modified()
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|dur| dur.as_millis() as u64);
    let len = meta.len();
    if len > MAX_LOG_BYTES {
        file.seek(SeekFrom::Start(len - MAX_LOG_BYTES))?;
    }
    let mut bytes = Vec::with_capacity(MAX_LOG_BYTES as usize);
    file.take(MAX_LOG_BYTES).read_to_end(&mut bytes)?;
    let text = String::from_utf8_lossy(&bytes);
    let all: Vec<String> = text.lines().map(redact).collect();
    let start = all.len().saturating_sub(lines);
    Ok((all[start..].to_vec(), updated_at))
}

fn newest_file(dir: &Path, prefix: &str, suffix: &str) -> Option<PathBuf> {
    std::fs::read_dir(dir)
        .ok()?
        .filter_map(|entry| entry.ok())
        .map(|entry| entry.path())
        .filter(|path| {
            path.file_name()
                .and_then(|name| name.to_str())
                .map(|name| name.starts_with(prefix) && name.ends_with(suffix))
                .unwrap_or(false)
        })
        .max_by_key(|path| path.metadata().and_then(|meta| meta.modified()).ok())
}

pub fn collect(app: &AppHandle, lines: usize) -> GretongLogs {
    let lines = lines.clamp(40, 400);
    let Some(home) = home(app) else {
        return GretongLogs {
            updated_at: None,
            text: String::new(),
        };
    };
    let dir = home.join("logs");
    let mut sections = Vec::new();
    let mut updated: Option<u64> = None;
    let append =
        |label: &str, path: &Path, sections: &mut Vec<String>, updated: &mut Option<u64>| {
            let Ok((tail, stamp)) = read_tail(path, lines) else {
                return;
            };
            if let Some(stamp) = stamp {
                *updated = Some(updated.map_or(stamp, |current| current.max(stamp)));
            }
            sections.push(format!(
                "== {label} ({} baris) ==
{}",
                tail.len(),
                tail.join(
                    "
"
                )
            ));
        };
    append(
        "model-calls.log",
        &dir.join("model-calls.log"),
        &mut sections,
        &mut updated,
    );
    append(
        "serve.out",
        &dir.join("serve.out"),
        &mut sections,
        &mut updated,
    );
    if let Some(diag) = newest_file(&dir, "diag-", ".log") {
        let label = format!(
            "diag {}",
            diag.file_name()
                .and_then(|name| name.to_str())
                .unwrap_or_default()
        );
        append(&label, &diag, &mut sections, &mut updated);
    }
    GretongLogs {
        updated_at: updated,
        text: sections.join(
            "

",
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn redacts_email_and_token() {
        let text = "mail ok@example.com key thk_abc123 token eyJhbGciOi";
        assert_eq!(redact(text), "mail ***@*** key *** token ***");
    }

    #[test]
    fn tail_keeps_last_lines() {
        let dir = std::env::temp_dir().join(format!("gretong-log-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("serve.out");
        std::fs::write(&path, "a\nb\nc\nd\n").unwrap();
        let (lines, updated) = read_tail(&path, 2).unwrap();
        assert_eq!(lines, vec!["c".to_string(), "d".to_string()]);
        assert!(updated.is_some());
        std::fs::remove_file(&path).unwrap();
        std::fs::remove_dir(&dir).unwrap();
    }
}
