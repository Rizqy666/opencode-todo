use tauri::{AppHandle, Manager};

use crate::core::error::AppError;
use crate::core::state::AppState;
use crate::modules::hooks::service::{self, Hook};

#[tauri::command]
pub fn hooks_list(app: AppHandle, workspace_id: String) -> Result<Vec<Hook>, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    service::list(&conn, &workspace_id)
}

#[tauri::command]
pub fn hooks_save(
    app: AppHandle,
    workspace_id: String,
    hooks: Vec<Hook>,
) -> Result<Vec<Hook>, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    service::save(&conn, &workspace_id, hooks)
}
