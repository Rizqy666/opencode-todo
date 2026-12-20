use tauri::{AppHandle, Manager};

use crate::core::error::AppError;
use crate::core::state::AppState;
use crate::modules::prompts::service::{self, PromptItem};

#[tauri::command]
pub fn prompts_list(app: AppHandle) -> Result<Vec<PromptItem>, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    service::list(&conn)
}

#[tauri::command]
pub fn prompts_add(app: AppHandle, title: String, body: String) -> Result<PromptItem, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    service::add(&conn, &title, &body)
}

#[tauri::command]
pub fn prompts_delete(app: AppHandle, id: String) -> Result<(), AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    service::delete(&conn, &id)
}
