use serde_json::{json, Value};

use crate::core::error::AppError;
use crate::core::http::HopClient;
use crate::core::paths::AppPaths;
use crate::core::service_info::ServiceInfo;
use crate::modules::chat::models::{
    ChatAgent, ChatSession, CommandInfo, FileAttachmentInput, FormField, FormInfo, FormOption,
    InboxItem, MessagePage, ModelOption, PermissionRequest,
};
use crate::modules::chat::parse::{parse_agent, parse_message, parse_session};

const MAX_PROMPT_CHARS: usize = 20_000;

pub(crate) fn hop_client(app: &tauri::AppHandle) -> Result<HopClient, AppError> {
    let paths = AppPaths::resolve(app)?;
    let info = ServiceInfo::load(&paths);
    HopClient::new(&info)
}

pub fn validate_session_id(id: &str) -> Result<(), AppError> {
    let valid = id.starts_with("ses")
        && id.len() <= 80
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    if valid {
        Ok(())
    } else {
        Err(AppError::Invalid(format!("session id tidak valid: {id}")))
    }
}

pub async fn list_sessions(
    app: &tauri::AppHandle,
    search: Option<String>,
) -> Result<Vec<ChatSession>, AppError> {
    let client = hop_client(app)?;
    let mut query: Vec<(&str, &str)> = vec![("limit", "100")];
    let search_ref = search.unwrap_or_default();
    let trimmed = search_ref.trim();
    if !trimmed.is_empty() {
        query.push(("search", trimmed));
    }
    let body = client.get_json("/api/session", &query).await?;
    let items = body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default();
    Ok(items.iter().filter_map(parse_session).collect())
}

pub async fn list_messages_page(
    app: &tauri::AppHandle,
    session_id: &str,
    cursor: Option<String>,
) -> Result<MessagePage, AppError> {
    validate_session_id(session_id)?;
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/message");
    let cursor_value = cursor.filter(|value| !value.trim().is_empty());
    let body = if let Some(cursor) = cursor_value.as_deref() {
        client
            .get_json(&path, &[("limit", "100"), ("cursor", cursor)])
            .await?
    } else {
        client
            .get_json(&path, &[("limit", "100"), ("order", "desc")])
            .await?
    };
    let mut items = body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default();
    items.reverse();
    let messages = items
        .iter()
        .filter_map(parse_message)
        .filter(|m| m.role == "user" || m.role == "assistant" || m.role == "compaction")
        .collect();
    let cursor_obj = body.get("cursor");
    let read_cursor = |key: &str| {
        cursor_obj
            .and_then(|c| c.get(key))
            .and_then(|v| v.as_str())
            .map(|s| s.to_string())
    };
    Ok(MessagePage {
        messages,
        previous_cursor: read_cursor("previous"),
        next_cursor: read_cursor("next"),
    })
}

pub async fn list_agents(app: &tauri::AppHandle) -> Result<Vec<ChatAgent>, AppError> {
    let client = hop_client(app)?;
    let body = client.get_json("/api/agent", &[]).await?;
    let items = body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default();
    Ok(items.iter().filter_map(parse_agent).collect())
}

pub async fn create_session(
    app: &tauri::AppHandle,
    title: Option<String>,
    directory: Option<String>,
    agent: Option<String>,
) -> Result<ChatSession, AppError> {
    let mut body = serde_json::Map::new();
    if let Some(agent) = agent
        .map(|a| a.trim().to_string())
        .filter(|a| !a.is_empty())
    {
        body.insert("agent".to_string(), json!(agent));
    }
    if let Some(title) = title
        .map(|t| t.trim().to_string())
        .filter(|t| !t.is_empty())
    {
        body.insert("title".to_string(), json!(title));
    }
    if let Some(dir) = directory
        .map(|d| d.trim().to_string())
        .filter(|d| !d.is_empty())
    {
        if !std::path::Path::new(&dir).is_dir() {
            return Err(AppError::Invalid(format!(
                "directory bukan folder yang ada: {dir}"
            )));
        }
        body.insert("location".to_string(), json!({ "directory": dir }));
    }
    let client = hop_client(app)?;
    let response = client
        .post_json("/api/session", &Value::Object(body))
        .await?;
    let data = response
        .get("data")
        .ok_or_else(|| AppError::Http("respons create session tanpa data".to_string()))?;
    parse_session(data)
        .ok_or_else(|| AppError::Http("respons create session tidak dikenal".to_string()))
}

pub async fn set_agent(
    app: &tauri::AppHandle,
    session_id: &str,
    agent: &str,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let agent = agent.trim();
    if agent.is_empty() {
        return Err(AppError::Invalid("agent tidak boleh kosong".to_string()));
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/agent");
    client.post_json(&path, &json!({ "agent": agent })).await?;
    Ok(())
}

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

pub async fn list_models(app: &tauri::AppHandle) -> Result<Vec<ModelOption>, AppError> {
    let client = hop_client(app)?;
    let body = client.get_json("/api/model", &[]).await?;
    let items = body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default();
    Ok(items
        .iter()
        .filter_map(|item| {
            let id = item.get("id")?.as_str()?.to_string();
            let name = item
                .get("name")
                .and_then(|n| n.as_str())
                .unwrap_or(&id)
                .to_string();
            let provider_id = item
                .get("providerID")
                .and_then(|p| p.as_str())
                .unwrap_or_default()
                .to_string();
            let model_id = item
                .get("modelID")
                .and_then(|m| m.as_str())
                .unwrap_or_default()
                .to_string();
            let context_limit = item
                .get("limit")
                .and_then(|l| l.get("context"))
                .and_then(|c| c.as_i64())
                .unwrap_or(0);
            let enabled = item
                .get("enabled")
                .and_then(|e| e.as_bool())
                .unwrap_or(true);
            let variants = item
                .get("variants")
                .and_then(|v| v.as_array())
                .map(|list| {
                    list.iter()
                        .filter_map(|variant| {
                            variant
                                .get("id")
                                .and_then(|id| id.as_str())
                                .map(|s| s.to_string())
                        })
                        .collect()
                })
                .unwrap_or_default();
            Some(ModelOption {
                id,
                name,
                provider_id,
                model_id,
                context_limit,
                enabled,
                variants,
            })
        })
        .collect())
}

pub async fn set_model(
    app: &tauri::AppHandle,
    session_id: &str,
    provider_id: &str,
    model_id: &str,
    variant: Option<String>,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let valid = |value: &str| {
        !value.is_empty()
            && value.len() <= 160
            && value
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.' | ':' | '/'))
    };
    if !valid(provider_id) || !valid(model_id) {
        return Err(AppError::Invalid("provider/model tidak valid".to_string()));
    }
    let mut model = serde_json::Map::new();
    model.insert("id".to_string(), json!(model_id));
    model.insert("providerID".to_string(), json!(provider_id));
    if let Some(variant) = variant.filter(|v| !v.trim().is_empty()) {
        if variant.len() > 80 || variant.chars().any(|c| c.is_control()) {
            return Err(AppError::Invalid("variant tidak valid".to_string()));
        }
        model.insert("variant".to_string(), json!(variant.trim()));
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/model");
    client
        .post_json(&path, &json!({ "model": Value::Object(model) }))
        .await?;
    Ok(())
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

#[cfg(test)]
mod tests {
    use super::*;
    use crate::modules::chat::parse;

    #[test]
    fn validates_session_ids() {
        assert!(validate_session_id("ses_d78ea6186ffelV3NFsnqmiQucs").is_ok());
        assert!(validate_session_id("../escape").is_err());
        assert!(validate_session_id("ses_x/../../y").is_err());
    }

    #[test]
    fn parses_assistant_parts() {
        let raw: Value = serde_json::from_str(
            r#"{"id":"msg_1","type":"assistant","time":{"created":123},"content":[{"type":"reasoning","text":"thinking"},{"type":"text","text":"halo"},{"type":"tool","name":"execute","state":{"status":"completed","input":{"code":"1+1"},"content":[{"type":"text","text":"2"}]}}]}"#,
        )
        .unwrap();
        let msg = parse::parse_message(&raw).unwrap();
        assert_eq!(msg.role, "assistant");
        assert_eq!(msg.parts.len(), 3);
        assert_eq!(msg.parts[0].kind, "reasoning");
        assert_eq!(msg.parts[1].text.as_deref(), Some("halo"));
        assert_eq!(msg.parts[2].name.as_deref(), Some("execute"));
        assert_eq!(msg.parts[2].status.as_deref(), Some("completed"));
    }
}
