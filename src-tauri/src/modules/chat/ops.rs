use serde_json::Value;

use crate::core::error::AppError;
use crate::modules::chat::models::ContextUsage;
use crate::modules::chat::service::{hop_client, validate_session_id};

pub async fn rename_session(
    app: &tauri::AppHandle,
    session_id: &str,
    title: &str,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let title = title.trim();
    if title.is_empty() || title.chars().count() > 200 {
        return Err(AppError::Invalid(
            "judul wajib diisi (maks 200 karakter)".to_string(),
        ));
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}");
    client
        .patch_json(&path, &serde_json::json!({ "title": title }))
        .await?;
    Ok(())
}

pub async fn delete_session(app: &tauri::AppHandle, session_id: &str) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}");
    client.delete(&path).await?;
    Ok(())
}

fn number(value: Option<&Value>) -> i64 {
    value.and_then(|v| v.as_i64()).unwrap_or(0)
}

pub async fn context_usage(
    app: &tauri::AppHandle,
    session_id: &str,
) -> Result<ContextUsage, AppError> {
    validate_session_id(session_id)?;
    let client = hop_client(app)?;
    let path = format!("/api/experimental/session/{session_id}/context/usage");
    let body = client.get_json(&path, &[]).await?;
    let data = body.get("data").cloned().unwrap_or(Value::Null);
    let window = data.get("window");
    let model = window.and_then(|w| w.get("model")).map(|m| {
        let id = m.get("id").and_then(|i| i.as_str()).unwrap_or_default();
        let provider = m
            .get("providerID")
            .and_then(|p| p.as_str())
            .unwrap_or_default();
        format!("{provider}/{id}")
    });
    Ok(ContextUsage {
        estimated_total: number(data.get("estimatedTotal")),
        measured: number(window.and_then(|w| w.get("measured"))),
        limit: number(window.and_then(|w| w.get("limit"))),
        model,
    })
}

pub async fn active_sessions(app: &tauri::AppHandle) -> Result<Vec<String>, AppError> {
    let client = hop_client(app)?;
    let body = client.get_json("/api/session/active", &[]).await?;
    let data = body.get("data").cloned().unwrap_or(Value::Null);
    let mut active = Vec::new();
    if let Some(map) = data.as_object() {
        for (id, info) in map {
            if info.get("type").and_then(|t| t.as_str()) == Some("running") {
                active.push(id.clone());
            }
        }
    }
    Ok(active)
}

pub async fn git_branch(directory: &str) -> Result<String, AppError> {
    let path = std::path::Path::new(directory);
    if !path.is_dir() {
        return Ok(String::new());
    }
    let output = tokio::process::Command::new("git")
        .args(["-C", directory, "rev-parse", "--abbrev-ref", "HEAD"])
        .output()
        .await
        .map_err(|e| AppError::Io(format!("gagal jalankan git: {e}")))?;
    if !output.status.success() {
        return Ok(String::new());
    }
    Ok(String::from_utf8_lossy(&output.stdout).trim().to_string())
}

pub async fn session_diff(
    app: &tauri::AppHandle,
    session_id: &str,
    directory: Option<String>,
) -> Result<Value, AppError> {
    validate_session_id(session_id)?;
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/diff");
    let body = client.get_json(&path, &[]).await?;
    let data = body.get("data").cloned().unwrap_or(Value::Null);
    let empty = data
        .as_array()
        .map(|items| items.is_empty())
        .unwrap_or(true);
    if !empty {
        return Ok(data);
    }
    if let Some(dir) = directory.filter(|dir| !dir.trim().is_empty()) {
        let vcs = client
            .get_json(
                "/api/vcs/diff",
                &[("mode", "working"), ("location[directory]", dir.trim())],
            )
            .await;
        if let Ok(body) = vcs {
            let vcs_data = body.get("data").cloned().unwrap_or(Value::Null);
            if vcs_data
                .as_array()
                .map(|items| !items.is_empty())
                .unwrap_or(false)
            {
                return Ok(vcs_data);
            }
        }
    }
    Ok(data)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn formats_usage_numbers() {
        let raw: Value = serde_json::json!({
            "estimatedTotal": 55271,
            "window": {
                "measured": 54724,
                "limit": 1048576,
                "model": {"id": "deepseek-v4.1-flash:free", "providerID": "tokenharbor"}
            }
        });
        assert_eq!(number(raw.get("estimatedTotal")), 55271);
        assert_eq!(
            number(raw.get("window").and_then(|w| w.get("limit"))),
            1048576
        );
    }
}
