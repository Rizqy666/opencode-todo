use std::collections::HashSet;

use tauri::{AppHandle, Manager};

use crate::core::error::AppError;
use crate::core::state::AppState;
use crate::modules::chat::models::{
    ChatAgent, ChatMessage, ChatSession, ContextUsage, FileAttachmentInput,
};
use crate::modules::chat::{ops, pinned, service};

fn pinned_set(app: &AppHandle) -> HashSet<String> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    pinned::list(&conn)
        .unwrap_or_default()
        .into_iter()
        .collect()
}

#[tauri::command]
pub async fn chat_list_sessions(
    app: AppHandle,
    search: Option<String>,
) -> Result<Vec<ChatSession>, AppError> {
    let sessions = service::list_sessions(&app, search).await?;
    let pinned_ids = pinned_set(&app);
    Ok(sessions
        .into_iter()
        .map(|mut session| {
            session.pinned = pinned_ids.contains(&session.id);
            session
        })
        .collect())
}

#[tauri::command]
pub async fn chat_messages(
    app: AppHandle,
    session_id: String,
) -> Result<Vec<ChatMessage>, AppError> {
    service::list_messages(&app, &session_id).await
}

#[tauri::command]
pub async fn chat_agents(app: AppHandle) -> Result<Vec<ChatAgent>, AppError> {
    service::list_agents(&app).await
}

#[tauri::command]
pub async fn chat_create_session(
    app: AppHandle,
    title: Option<String>,
    directory: Option<String>,
    agent: Option<String>,
) -> Result<ChatSession, AppError> {
    service::create_session(&app, title, directory, agent).await
}

#[tauri::command]
pub async fn chat_set_agent(
    app: AppHandle,
    session_id: String,
    agent: String,
) -> Result<(), AppError> {
    service::set_agent(&app, &session_id, &agent).await
}

#[tauri::command]
pub async fn chat_send(
    app: AppHandle,
    session_id: String,
    text: String,
    files: Option<Vec<FileAttachmentInput>>,
) -> Result<(), AppError> {
    service::send_prompt(&app, &session_id, &text, files).await
}

#[tauri::command]
pub async fn chat_interrupt(app: AppHandle, session_id: String) -> Result<(), AppError> {
    service::interrupt(&app, &session_id).await
}

#[tauri::command]
pub async fn chat_rename(
    app: AppHandle,
    session_id: String,
    title: String,
) -> Result<(), AppError> {
    ops::rename_session(&app, &session_id, &title).await
}

#[tauri::command]
pub async fn chat_delete(app: AppHandle, session_id: String) -> Result<(), AppError> {
    ops::delete_session(&app, &session_id).await?;
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    pinned::set(&conn, &session_id, false)?;
    Ok(())
}

#[tauri::command]
pub async fn chat_pin(app: AppHandle, session_id: String, pinned: bool) -> Result<(), AppError> {
    service::validate_session_id(&session_id)?;
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    pinned::set(&conn, &session_id, pinned)
}

#[tauri::command]
pub async fn chat_context_usage(
    app: AppHandle,
    session_id: String,
) -> Result<ContextUsage, AppError> {
    ops::context_usage(&app, &session_id).await
}

#[tauri::command]
pub async fn chat_active(app: AppHandle) -> Result<Vec<String>, AppError> {
    ops::active_sessions(&app).await
}

#[tauri::command]
pub async fn chat_diff(app: AppHandle, session_id: String) -> Result<serde_json::Value, AppError> {
    ops::session_diff(&app, &session_id).await
}
