use super::*;

const MAX_PROMPT_CHARS: usize = 20_000;

pub async fn send_prompt(
    app: &tauri::AppHandle,
    session_id: &str,
    text: &str,
    files: Option<Vec<FileAttachmentInput>>,
    delivery: Option<String>,
    skills: Option<Vec<String>>,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let trimmed = text.trim();
    if trimmed.is_empty() {
        return Err(AppError::Invalid("pesan tidak boleh kosong".to_string()));
    }
    if trimmed.chars().count() > MAX_PROMPT_CHARS {
        return Err(AppError::Invalid(format!(
            "pesan terlalu panjang (maks {MAX_PROMPT_CHARS} karakter)"
        )));
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/prompt");
    let mut body = serde_json::Map::new();
    body.insert("text".to_string(), json!(trimmed));
    if let Some(delivery) = delivery {
        let delivery = delivery.trim();
        if !matches!(delivery, "steer" | "queue") {
            return Err(AppError::Invalid(format!(
                "delivery tidak dikenal: {delivery}"
            )));
        }
        body.insert("delivery".to_string(), json!(delivery));
    }
    if let Some(files) = files.filter(|list| !list.is_empty()) {
        let payload: Vec<Value> = files
            .into_iter()
            .filter(|file| !file.uri.trim().is_empty())
            .map(|file| {
                let mut item = serde_json::Map::new();
                item.insert("uri".to_string(), json!(file.uri));
                if let Some(name) = file.name.filter(|n| !n.trim().is_empty()) {
                    item.insert("name".to_string(), json!(name));
                }
                Value::Object(item)
            })
            .collect();
        if !payload.is_empty() {
            body.insert("files".to_string(), json!(payload));
        }
    }
    if let Some(skills) = skills.filter(|list| !list.is_empty()) {
        let payload: Vec<Value> = skills
            .into_iter()
            .map(|skill| skill.trim().to_string())
            .filter(|skill| !skill.is_empty() && skill.len() <= 120)
            .map(|skill| json!({ "id": skill }))
            .collect();
        if !payload.is_empty() {
            body.insert("skills".to_string(), json!(payload));
        }
    }
    client.post_json(&path, &Value::Object(body)).await?;
    Ok(())
}

pub async fn commands(app: &tauri::AppHandle) -> Result<Vec<CommandInfo>, AppError> {
    let client = hop_client(app)?;
    let body = client.get_json("/api/command", &[]).await?;
    let items = body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default();
    Ok(items
        .iter()
        .filter_map(|item| {
            let name = item.get("name")?.as_str()?.to_string();
            Some(CommandInfo {
                name,
                description: item
                    .get("description")
                    .and_then(|d| d.as_str())
                    .map(|d| d.to_string()),
            })
        })
        .collect())
}

pub async fn run_command(
    app: &tauri::AppHandle,
    session_id: &str,
    name: &str,
    text: &str,
    files: Option<Vec<FileAttachmentInput>>,
    delivery: Option<String>,
    skills: Option<Vec<String>>,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let name = name.trim().trim_start_matches('/');
    if name.is_empty() {
        return Err(AppError::Invalid("nama command kosong".to_string()));
    }
    let mut body = serde_json::Map::new();
    body.insert("name".to_string(), json!(name));
    body.insert("text".to_string(), json!(text.trim()));
    if let Some(delivery) = delivery.filter(|d| matches!(d.as_str(), "steer" | "queue")) {
        body.insert("delivery".to_string(), json!(delivery));
    }
    if let Some(files) = files.filter(|list| !list.is_empty()) {
        let payload: Vec<Value> = files
            .into_iter()
            .filter(|file| !file.uri.trim().is_empty())
            .map(|file| {
                let mut item = serde_json::Map::new();
                item.insert("uri".to_string(), json!(file.uri));
                if let Some(name) = file.name.filter(|n| !n.trim().is_empty()) {
                    item.insert("name".to_string(), json!(name));
                }
                Value::Object(item)
            })
            .collect();
        if !payload.is_empty() {
            body.insert("files".to_string(), json!(payload));
        }
    }
    if let Some(skills) = skills.filter(|list| !list.is_empty()) {
        let payload: Vec<Value> = skills
            .into_iter()
            .map(|skill| skill.trim().to_string())
            .filter(|skill| !skill.is_empty() && skill.len() <= 120)
            .map(|skill| json!({ "id": skill }))
            .collect();
        if !payload.is_empty() {
            body.insert("skills".to_string(), json!(payload));
        }
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/command");
    client.post_json(&path, &Value::Object(body)).await?;
    Ok(())
}

pub async fn send_synthetic(
    app: &tauri::AppHandle,
    session_id: &str,
    text: &str,
    description: Option<String>,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let trimmed = text.trim();
    if trimmed.is_empty() || trimmed.chars().count() > 8_000 {
        return Err(AppError::Invalid("teks synthetic tidak valid".to_string()));
    }
    let mut body = serde_json::Map::new();
    body.insert("text".to_string(), json!(trimmed));
    body.insert("resume".to_string(), json!(false));
    if let Some(description) = description.filter(|d| !d.trim().is_empty()) {
        body.insert(
            "description".to_string(),
            json!(crate::modules::chat::parse::truncate_chars(
                description.trim(),
                120
            )),
        );
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/synthetic");
    client.post_json(&path, &Value::Object(body)).await?;
    Ok(())
}
