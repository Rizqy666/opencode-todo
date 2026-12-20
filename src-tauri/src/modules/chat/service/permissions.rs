use super::*;

pub async fn list_permissions(
    app: &tauri::AppHandle,
    session_id: &str,
) -> Result<Vec<PermissionRequest>, AppError> {
    validate_session_id(session_id)?;
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/permission");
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
            let action = item
                .get("action")
                .and_then(|a| a.as_str())
                .unwrap_or("tool")
                .to_string();
            let resources = item
                .get("resources")
                .and_then(|r| r.as_array())
                .map(|list| {
                    list.iter()
                        .filter_map(|value| value.as_str().map(|s| s.to_string()))
                        .collect::<Vec<_>>()
                })
                .unwrap_or_default();
            let message = item
                .get("message")
                .and_then(|m| m.as_str())
                .map(|s| s.to_string());
            Some(PermissionRequest {
                id,
                action,
                resources,
                message,
            })
        })
        .collect())
}

pub async fn reply_permission(
    app: &tauri::AppHandle,
    session_id: &str,
    request_id: &str,
    decision: &str,
    message: Option<String>,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    if !matches!(decision, "once" | "always" | "reject") {
        return Err(AppError::Invalid(format!(
            "keputusan tidak dikenal: {decision}"
        )));
    }
    let valid = !request_id.is_empty()
        && request_id.len() <= 120
        && request_id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    if !valid {
        return Err(AppError::Invalid("request id tidak valid".to_string()));
    }
    let mut body = serde_json::Map::new();
    body.insert("decision".to_string(), json!(decision));
    if let Some(message) = message.filter(|m| !m.trim().is_empty()) {
        body.insert("message".to_string(), json!(message.trim()));
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/permission/{request_id}/reply");
    client.post_json(&path, &Value::Object(body)).await?;
    Ok(())
}

pub async fn list_forms(
    app: &tauri::AppHandle,
    session_id: &str,
) -> Result<Vec<FormInfo>, AppError> {
    validate_session_id(session_id)?;
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/form");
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
            let title = item
                .get("title")
                .and_then(|t| t.as_str())
                .unwrap_or("Form")
                .to_string();
            let fields = item
                .get("fields")
                .and_then(|f| f.as_array())
                .map(|list| {
                    list.iter()
                        .filter_map(|field| {
                            let key = field.get("key")?.as_str()?.to_string();
                            let options = field
                                .get("options")
                                .and_then(|o| o.as_array())
                                .map(|opts| {
                                    opts.iter()
                                        .filter_map(|option| {
                                            let value = option.get("value")?.as_str()?.to_string();
                                            let label = option
                                                .get("label")
                                                .and_then(|l| l.as_str())
                                                .unwrap_or(&value)
                                                .to_string();
                                            Some(FormOption { value, label })
                                        })
                                        .collect()
                                })
                                .unwrap_or_default();
                            Some(FormField {
                                key,
                                title: field
                                    .get("title")
                                    .and_then(|t| t.as_str())
                                    .map(|s| s.to_string()),
                                description: field
                                    .get("description")
                                    .and_then(|d| d.as_str())
                                    .map(|s| s.to_string()),
                                field_type: field
                                    .get("type")
                                    .and_then(|t| t.as_str())
                                    .unwrap_or("string")
                                    .to_string(),
                                required: field
                                    .get("required")
                                    .and_then(|r| r.as_bool())
                                    .unwrap_or(false),
                                options,
                                default: field.get("default").cloned(),
                            })
                        })
                        .collect()
                })
                .unwrap_or_default();
            Some(FormInfo { id, title, fields })
        })
        .collect())
}

pub async fn reply_form(
    app: &tauri::AppHandle,
    session_id: &str,
    form_id: &str,
    answer: Value,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let valid = !form_id.is_empty()
        && form_id.len() <= 120
        && form_id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    if !valid {
        return Err(AppError::Invalid("form id tidak valid".to_string()));
    }
    if !answer.is_object() {
        return Err(AppError::Invalid("jawaban form harus object".to_string()));
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/form/{form_id}/reply");
    client
        .post_json(&path, &json!({ "answer": answer }))
        .await?;
    Ok(())
}
