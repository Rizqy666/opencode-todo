use std::collections::HashSet;

use tauri::{AppHandle, Manager};

use crate::core::error::AppError;
use crate::core::state::AppState;
use crate::modules::chat::models::{
    ChatAgent, ChatSession, CommandInfo, ContextUsage, FileAttachmentInput, FormInfo, InboxItem,
    MessagePage, ModelOption, PermissionRequest,
};
use crate::modules::chat::{detach, ops, pinned, service, trash};

fn pinned_set(app: &AppHandle) -> HashSet<String> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    pinned::list(&conn)
        .unwrap_or_default()
        .into_iter()
        .collect()
}

fn trash_set(app: &AppHandle) -> HashSet<String> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    trash::ids(&conn)
}

fn detached_set(app: &AppHandle) -> HashSet<String> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    detach::ids(&conn)
}

#[tauri::command]
pub async fn chat_list_sessions(
    app: AppHandle,
    search: Option<String>,
) -> Result<Vec<ChatSession>, AppError> {
    let sessions = service::list_sessions(&app, search).await?;
    let pinned_ids = pinned_set(&app);
    let trashed = trash_set(&app);
    let detached = detached_set(&app);
    Ok(sessions
        .into_iter()
        .filter(|session| !trashed.contains(&session.id))
        .map(|mut session| {
            session.pinned = pinned_ids.contains(&session.id);
            session.detached = detached.contains(&session.id);
            session
        })
        .collect())
}

#[tauri::command]
pub async fn chat_messages(app: AppHandle, session_id: String) -> Result<MessagePage, AppError> {
    service::list_messages_page(&app, &session_id, None).await
}

#[tauri::command]
pub async fn chat_messages_page(
    app: AppHandle,
    session_id: String,
    cursor: Option<String>,
) -> Result<MessagePage, AppError> {
    service::list_messages_page(&app, &session_id, cursor).await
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
    delivery: Option<String>,
    skills: Option<Vec<String>>,
) -> Result<(), AppError> {
    service::send_prompt(&app, &session_id, &text, files, delivery, skills).await
}

#[tauri::command]
pub async fn chat_commands(app: AppHandle) -> Result<Vec<CommandInfo>, AppError> {
    service::commands(&app).await
}

#[tauri::command]
pub async fn chat_command(
    app: AppHandle,
    session_id: String,
    name: String,
    text: String,
    files: Option<Vec<FileAttachmentInput>>,
    delivery: Option<String>,
    skills: Option<Vec<String>>,
) -> Result<(), AppError> {
    service::run_command(&app, &session_id, &name, &text, files, delivery, skills).await
}

#[tauri::command]
pub async fn chat_synthetic(
    app: AppHandle,
    session_id: String,
    text: String,
    description: Option<String>,
) -> Result<(), AppError> {
    service::send_synthetic(&app, &session_id, &text, description).await
}

#[tauri::command]
pub async fn chat_permissions(
    app: AppHandle,
    session_id: String,
) -> Result<Vec<PermissionRequest>, AppError> {
    service::list_permissions(&app, &session_id).await
}

#[tauri::command]
pub async fn chat_permission_reply(
    app: AppHandle,
    session_id: String,
    request_id: String,
    decision: String,
    message: Option<String>,
) -> Result<(), AppError> {
    service::reply_permission(&app, &session_id, &request_id, &decision, message).await
}

#[tauri::command]
pub async fn chat_forms(app: AppHandle, session_id: String) -> Result<Vec<FormInfo>, AppError> {
    service::list_forms(&app, &session_id).await
}

#[tauri::command]
pub async fn chat_form_reply(
    app: AppHandle,
    session_id: String,
    form_id: String,
    answer: serde_json::Value,
) -> Result<(), AppError> {
    service::reply_form(&app, &session_id, &form_id, answer).await
}

#[tauri::command]
pub async fn chat_export_json(app: AppHandle, session_id: String) -> Result<String, AppError> {
    let data = service::export_session(&app, &session_id).await?;
    serde_json::to_string_pretty(&data).map_err(|e| AppError::Io(e.to_string()))
}

#[tauri::command]
pub async fn chat_import_json(app: AppHandle, json_text: String) -> Result<ChatSession, AppError> {
    let data: serde_json::Value = serde_json::from_str(&json_text)
        .map_err(|e| AppError::Invalid(format!("JSON tidak valid: {e}")))?;
    let payload = data.get("data").cloned().unwrap_or(data);
    service::import_session(&app, payload).await
}

#[tauri::command]
pub async fn chat_models(app: AppHandle) -> Result<Vec<ModelOption>, AppError> {
    service::list_models(&app).await
}

#[tauri::command]
pub async fn chat_set_model(
    app: AppHandle,
    session_id: String,
    provider_id: String,
    model_id: String,
    variant: Option<String>,
) -> Result<(), AppError> {
    service::set_model(&app, &session_id, &provider_id, &model_id, variant).await
}

#[tauri::command]
pub async fn chat_fork(app: AppHandle, session_id: String) -> Result<ChatSession, AppError> {
    service::fork_session(&app, &session_id).await
}

#[tauri::command]
pub async fn chat_revert(
    app: AppHandle,
    session_id: String,
    message_id: String,
    files: Option<bool>,
) -> Result<(), AppError> {
    service::revert_session(&app, &session_id, &message_id, files.unwrap_or(false)).await
}

#[tauri::command]
pub async fn chat_interrupt(app: AppHandle, session_id: String) -> Result<(), AppError> {
    service::interrupt(&app, &session_id).await
}

#[tauri::command]
pub async fn chat_inbox(app: AppHandle, session_id: String) -> Result<Vec<InboxItem>, AppError> {
    service::inbox(&app, &session_id).await
}

#[tauri::command]
pub async fn chat_set_inbox_delivery(
    app: AppHandle,
    session_id: String,
    inbox_id: String,
    delivery: String,
) -> Result<(), AppError> {
    service::set_inbox_delivery(&app, &session_id, &inbox_id, &delivery).await
}

#[tauri::command]
pub async fn chat_reorder_inbox(
    app: AppHandle,
    session_id: String,
    ids: Vec<String>,
) -> Result<(), AppError> {
    service::reorder_inbox(&app, &session_id, &ids).await
}

#[tauri::command]
pub async fn chat_move_session(
    app: AppHandle,
    session_id: String,
    directory: String,
) -> Result<(), AppError> {
    service::move_session(&app, &session_id, &directory).await?;
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    let _ = detach::set(&conn, &session_id, false);
    Ok(())
}

#[tauri::command]
pub fn chat_detach(app: AppHandle, session_id: String, detached: bool) -> Result<(), AppError> {
    service::validate_session_id(&session_id)?;
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    detach::set(&conn, &session_id, detached)
}

#[tauri::command]
pub async fn chat_cancel_inbox(
    app: AppHandle,
    session_id: String,
    inbox_id: String,
) -> Result<(), AppError> {
    service::cancel_inbox(&app, &session_id, &inbox_id).await
}

#[tauri::command]
pub async fn chat_branch(directory: String) -> Result<String, AppError> {
    ops::git_branch(&directory).await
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
pub fn chat_delete(app: AppHandle, session_id: String) -> Result<(), AppError> {
    service::validate_session_id(&session_id)?;
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    trash::add(&conn, &session_id)?;
    let _ = pinned::set(&conn, &session_id, false);
    Ok(())
}

#[tauri::command]
pub async fn chat_trash_list(app: AppHandle) -> Result<Vec<ChatSession>, AppError> {
    let sessions = service::list_sessions(&app, None).await?;
    let pinned_ids = pinned_set(&app);
    let trashed = trash_set(&app);
    let detached = detached_set(&app);
    let mut items: Vec<ChatSession> = sessions
        .into_iter()
        .filter(|session| trashed.contains(&session.id))
        .map(|mut session| {
            session.pinned = pinned_ids.contains(&session.id);
            session.detached = detached.contains(&session.id);
            session
        })
        .collect();
    items.sort_by_key(|a| std::cmp::Reverse(a.updated_at));
    Ok(items)
}

#[tauri::command]
pub fn chat_trash_restore(app: AppHandle, session_id: String) -> Result<(), AppError> {
    service::validate_session_id(&session_id)?;
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    trash::remove(&conn, &session_id)
}

#[tauri::command]
pub async fn chat_trash_purge(app: AppHandle, session_id: String) -> Result<(), AppError> {
    service::validate_session_id(&session_id)?;
    ops::delete_session(&app, &session_id).await?;
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    let _ = pinned::set(&conn, &session_id, false);
    trash::remove(&conn, &session_id)
}

#[tauri::command]
pub async fn chat_compact(
    app: AppHandle,
    session_id: String,
    delivery: Option<String>,
) -> Result<(), AppError> {
    service::compact(&app, &session_id, delivery).await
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
pub async fn chat_diff(
    app: AppHandle,
    session_id: String,
    directory: Option<String>,
) -> Result<serde_json::Value, AppError> {
    ops::session_diff(&app, &session_id, directory).await
}
