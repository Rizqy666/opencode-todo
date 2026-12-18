use serde_json::{json, Value};

use crate::core::error::AppError;
use crate::core::http::HopClient;
use crate::core::paths::AppPaths;
use crate::core::service_info::ServiceInfo;
use crate::modules::chat::models::{ChatAgent, ChatMessage, ChatSession};

const MAX_PROMPT_CHARS: usize = 20_000;

fn client(app: &tauri::AppHandle) -> Result<HopClient, AppError> {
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

fn parse_session(value: &Value) -> Option<ChatSession> {
    let id = value.get("id")?.as_str()?.to_string();
    let title = value
        .get("title")
        .and_then(|t| t.as_str())
        .filter(|t| !t.trim().is_empty())
        .unwrap_or("(tanpa judul)")
        .to_string();
    let agent = value
        .get("agent")
        .and_then(|a| a.as_str())
        .map(|s| s.to_string());
    let model = value.get("model").and_then(|m| {
        let id = m.get("id")?.as_str()?;
        let provider = m
            .get("providerID")
            .and_then(|p| p.as_str())
            .unwrap_or_default();
        Some(format!("{provider}/{id}"))
    });
    let time = value.get("time");
    let created = time
        .and_then(|t| t.get("created"))
        .and_then(|c| c.as_i64())
        .unwrap_or(0);
    let updated = time
        .and_then(|t| t.get("updated"))
        .and_then(|u| u.as_i64())
        .unwrap_or(created);
    Some(ChatSession {
        id,
        title,
        agent,
        model,
        created_at: created,
        updated_at: updated,
    })
}

fn parse_agent(value: &Value) -> Option<ChatAgent> {
    let id = value.get("id")?.as_str()?.to_string();
    let name = value
        .get("name")
        .and_then(|n| n.as_str())
        .unwrap_or(&id)
        .to_string();
    let description = value
        .get("description")
        .and_then(|d| d.as_str())
        .map(|s| s.to_string());
    let mode = value
        .get("mode")
        .and_then(|m| m.as_str())
        .map(|s| s.to_string());
    let hidden = value
        .get("hidden")
        .and_then(|h| h.as_bool())
        .unwrap_or(false);
    Some(ChatAgent {
        id,
        name,
        description,
        mode,
        hidden,
    })
}

fn parse_message(value: &Value) -> Option<ChatMessage> {
    let id = value.get("id")?.as_str()?.to_string();
    let role = value.get("type")?.as_str()?.to_string();
    let text = if role == "user" {
        value
            .get("text")
            .and_then(|t| t.as_str())
            .unwrap_or_default()
            .to_string()
    } else {
        extract_content_text(value)
    };
    let created_at = value
        .get("time")
        .and_then(|t| t.get("created"))
        .and_then(|c| c.as_i64())
        .unwrap_or(0);
    Some(ChatMessage {
        id,
        role,
        text,
        created_at,
    })
}

fn extract_content_text(value: &Value) -> String {
    if let Some(parts) = value.get("content").and_then(|c| c.as_array()) {
        let mut chunks: Vec<String> = parts
            .iter()
            .filter(|part| part.get("type").and_then(|t| t.as_str()) == Some("text"))
            .filter_map(|part| part.get("text").and_then(|t| t.as_str()))
            .map(|t| t.to_string())
            .collect();
        if chunks.is_empty() {
            chunks = parts
                .iter()
                .filter_map(|part| part.get("text").and_then(|t| t.as_str()))
                .map(|t| t.to_string())
                .collect();
        }
        return chunks.join("\n\n");
    }
    value
        .get("text")
        .and_then(|t| t.as_str())
        .unwrap_or_default()
        .to_string()
}

pub async fn list_sessions(
    app: &tauri::AppHandle,
    search: Option<String>,
) -> Result<Vec<ChatSession>, AppError> {
    let client = client(app)?;
    let mut query: Vec<(&str, &str)> = vec![("limit", "50")];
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

pub async fn list_messages(
    app: &tauri::AppHandle,
    session_id: &str,
) -> Result<Vec<ChatMessage>, AppError> {
    validate_session_id(session_id)?;
    let client = client(app)?;
    let path = format!("/api/session/{session_id}/message");
    let body = client
        .get_json(&path, &[("limit", "200"), ("order", "asc")])
        .await?;
    let items = body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default();
    Ok(items
        .iter()
        .filter_map(parse_message)
        .filter(|m| m.role == "user" || m.role == "assistant")
        .collect())
}

pub async fn list_agents(app: &tauri::AppHandle) -> Result<Vec<ChatAgent>, AppError> {
    let client = client(app)?;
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
    let client = client(app)?;
    let response = client
        .post_json("/api/session", &Value::Object(body))
        .await?;
    let data = response
        .get("data")
        .ok_or_else(|| AppError::Http("respons create session tanpa data".to_string()))?;
    parse_session(data)
        .ok_or_else(|| AppError::Http("respons create session tidak dikenal".to_string()))
}

pub async fn send_prompt(
    app: &tauri::AppHandle,
    session_id: &str,
    text: &str,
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
    let client = client(app)?;
    let path = format!("/api/session/{session_id}/prompt");
    client.post_json(&path, &json!({ "text": trimmed })).await?;
    Ok(())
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
    let client = client(app)?;
    let path = format!("/api/session/{session_id}/agent");
    client.post_json(&path, &json!({ "agent": agent })).await?;
    Ok(())
}

pub async fn interrupt(app: &tauri::AppHandle, session_id: &str) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let client = client(app)?;
    let path = format!("/api/session/{session_id}/interrupt");
    client.post_empty(&path).await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_session_ids() {
        assert!(validate_session_id("ses_d78ea6186ffelV3NFsnqmiQucs").is_ok());
        assert!(validate_session_id("../escape").is_err());
        assert!(validate_session_id("ses_x/../../y").is_err());
    }

    #[test]
    fn parses_assistant_content_text() {
        let raw: Value = serde_json::from_str(
            r#"{"id":"msg_1","type":"assistant","time":{"created":123},"content":[{"type":"reasoning","text":"thinking"},{"type":"text","text":"halo"},{"type":"text","text":"dunia"}]}"#,
        )
        .unwrap();
        let msg = parse_message(&raw).unwrap();
        assert_eq!(msg.role, "assistant");
        assert_eq!(msg.text, "halo\n\ndunia");
        assert_eq!(msg.created_at, 123);
    }
}
