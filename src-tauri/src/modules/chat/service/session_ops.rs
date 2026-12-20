use super::*;

pub async fn export_session(app: &tauri::AppHandle, session_id: &str) -> Result<Value, AppError> {
    validate_session_id(session_id)?;
    let client = hop_client(app)?;
    let path = format!("/api/experimental/session/{session_id}/export");
    let body = client.get_json(&path, &[]).await?;
    Ok(body.get("data").cloned().unwrap_or(Value::Null))
}

pub async fn import_session(app: &tauri::AppHandle, data: Value) -> Result<ChatSession, AppError> {
    if !data.is_object() || data.get("info").is_none() || data.get("messages").is_none() {
        return Err(AppError::Invalid(
            "JSON sesi harus punya field info dan messages".to_string(),
        ));
    }
    let client = hop_client(app)?;
    let response = client
        .post_json("/api/experimental/session/import", &data)
        .await?;
    if let Some(session) = response.get("data").and_then(parse_session) {
        return Ok(session);
    }
    if let Some(session) = parse_session(&data.get("info").cloned().unwrap_or(Value::Null)) {
        return Ok(session);
    }
    Err(AppError::Http("respons import tidak dikenal".to_string()))
}

pub async fn fork_session(
    app: &tauri::AppHandle,
    session_id: &str,
) -> Result<ChatSession, AppError> {
    validate_session_id(session_id)?;
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/fork");
    let response = client.post_json(&path, &json!({})).await?;
    let data = response
        .get("data")
        .ok_or_else(|| AppError::Http("respons fork tanpa data".to_string()))?;
    parse_session(data).ok_or_else(|| AppError::Http("respons fork tidak dikenal".to_string()))
}

pub async fn revert_session(
    app: &tauri::AppHandle,
    session_id: &str,
    message_id: &str,
    files: bool,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let valid = !message_id.is_empty()
        && message_id.len() <= 100
        && message_id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    if !valid {
        return Err(AppError::Invalid("message id tidak valid".to_string()));
    }
    let client = hop_client(app)?;
    let stage = format!("/api/session/{session_id}/revert/stage");
    client
        .post_json(&stage, &json!({ "messageID": message_id, "files": files }))
        .await?;
    let commit = format!("/api/session/{session_id}/revert/commit");
    client.post_empty(&commit).await?;
    Ok(())
}

pub async fn compact(
    app: &tauri::AppHandle,
    session_id: &str,
    delivery: Option<String>,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let mut body = serde_json::Map::new();
    if let Some(delivery) = delivery.filter(|d| matches!(d.as_str(), "steer" | "queue")) {
        body.insert("delivery".to_string(), json!(delivery));
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/compact");
    client.post_json(&path, &Value::Object(body)).await?;
    Ok(())
}

pub async fn move_session(
    app: &tauri::AppHandle,
    session_id: &str,
    directory: &str,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let directory = directory.trim();
    if directory.is_empty() || !std::path::Path::new(directory).is_dir() {
        return Err(AppError::Invalid(format!(
            "folder workspace tidak ditemukan: {directory}"
        )));
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/move");
    client
        .post_json(&path, &json!({ "directory": directory }))
        .await?;
    Ok(())
}

pub async fn interrupt(app: &tauri::AppHandle, session_id: &str) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/interrupt");
    client.post_empty(&path).await?;
    Ok(())
}
