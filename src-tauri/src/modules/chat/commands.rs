use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::chat::models::{ChatAgent, ChatMessage, ChatSession};
use crate::modules::chat::service;

#[tauri::command]
pub async fn chat_list_sessions(
    app: AppHandle,
    search: Option<String>,
) -> Result<Vec<ChatSession>, AppError> {
    service::list_sessions(&app, search).await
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
pub async fn chat_send(app: AppHandle, session_id: String, text: String) -> Result<(), AppError> {
    service::send_prompt(&app, &session_id, &text).await
}

#[tauri::command]
pub async fn chat_interrupt(app: AppHandle, session_id: String) -> Result<(), AppError> {
    service::interrupt(&app, &session_id).await
}
