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

mod catalog;
mod inbox_ops;
mod permissions;
mod prompt;
mod session_ops;
pub use catalog::*;
pub use inbox_ops::*;
pub use permissions::*;
pub use prompt::*;
pub use session_ops::*;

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
