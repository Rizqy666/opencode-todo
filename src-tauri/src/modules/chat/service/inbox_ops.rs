use super::*;

pub async fn inbox(app: &tauri::AppHandle, session_id: &str) -> Result<Vec<InboxItem>, AppError> {
    validate_session_id(session_id)?;
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/inbox");
    let body = client.get_json(&path, &[]).await?;
    let items = body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default();
    Ok(items
        .iter()
        .filter_map(|item| {
            let id = item.get("id")?.as_str()?.to_string();
            let text = item
                .get("payload")
                .and_then(|p| p.get("text"))
                .and_then(|t| t.as_str())
                .unwrap_or_default()
                .to_string();
            let delivery = item
                .get("delivery")
                .and_then(|d| d.as_str())
                .unwrap_or("queue")
                .to_string();
            let created_at = item
                .get("time")
                .and_then(|t| t.get("created"))
                .and_then(|c| c.as_i64())
                .unwrap_or(0);
            Some(InboxItem {
                id,
                text,
                delivery,
                created_at,
            })
        })
        .collect())
}

pub async fn cancel_inbox(
    app: &tauri::AppHandle,
    session_id: &str,
    inbox_id: &str,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let valid = inbox_id.len() <= 80
        && inbox_id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    if !valid {
        return Err(AppError::Invalid("inbox id tidak valid".to_string()));
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/inbox/{inbox_id}");
    client.delete(&path).await?;
    Ok(())
}

pub async fn set_inbox_delivery(
    app: &tauri::AppHandle,
    session_id: &str,
    inbox_id: &str,
    delivery: &str,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    if !matches!(delivery, "steer" | "queue") {
        return Err(AppError::Invalid(format!(
            "delivery tidak dikenal: {delivery}"
        )));
    }
    let valid = inbox_id.len() <= 80
        && inbox_id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    if !valid {
        return Err(AppError::Invalid("inbox id tidak valid".to_string()));
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/inbox/{inbox_id}");
    client
        .patch_json(&path, &json!({ "delivery": delivery }))
        .await?;
    Ok(())
}

pub async fn reorder_inbox(
    app: &tauri::AppHandle,
    session_id: &str,
    ids: &[String],
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/inbox");
    let body = client.get_json(&path, &[]).await?;
    let items = body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default();
    if items.len() < 2 {
        return Ok(());
    }
    let mut ordered: Vec<Value> = Vec::new();
    for id in ids {
        if let Some(item) = items
            .iter()
            .find(|item| item.get("id").and_then(|v| v.as_str()) == Some(id.as_str()))
        {
            ordered.push(item.clone());
        }
    }
    for item in &items {
        let id = item.get("id").and_then(|v| v.as_str()).unwrap_or_default();
        if !ordered
            .iter()
            .any(|existing| existing.get("id").and_then(|v| v.as_str()) == Some(id))
        {
            ordered.push(item.clone());
        }
    }
    for item in &items {
        if let Some(id) = item.get("id").and_then(|v| v.as_str()) {
            let _ = client
                .delete(&format!("/api/session/{session_id}/inbox/{id}"))
                .await;
        }
    }
    let prompt_path = format!("/api/session/{session_id}/prompt");
    for item in ordered {
        let Some(payload) = item.get("payload") else {
            continue;
        };
        let mut post = serde_json::Map::new();
        if let Some(text) = payload.get("text").and_then(|t| t.as_str()) {
            post.insert("text".to_string(), json!(text));
        } else {
            continue;
        }
        if let Some(files) = payload.get("files").and_then(|f| f.as_array()) {
            if !files.is_empty() {
                post.insert("files".to_string(), json!(files));
            }
        }
        post.insert("delivery".to_string(), json!("queue"));
        post.insert("resume".to_string(), json!(false));
        client.post_json(&prompt_path, &Value::Object(post)).await?;
    }
    Ok(())
}
