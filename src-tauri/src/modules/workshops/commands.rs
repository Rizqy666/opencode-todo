use tauri::{AppHandle, Manager};

use crate::core::error::AppError;
use crate::core::state::AppState;
use crate::modules::workshops::service::{self, Workshop, WorkshopAdvanced};

#[tauri::command]
pub fn workshop_list(app: AppHandle) -> Result<Vec<Workshop>, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    service::list(&conn)
}

#[tauri::command]
pub fn workshop_add(
    app: AppHandle,
    name: String,
    path: String,
    advanced: Option<WorkshopAdvanced>,
) -> Result<Workshop, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    service::add(&conn, &name, &path, advanced)
}

#[tauri::command]
pub fn workshop_remove(app: AppHandle, id: String) -> Result<(), AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    service::remove(&conn, &id)
}
