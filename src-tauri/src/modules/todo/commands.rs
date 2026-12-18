use tauri::{AppHandle, Emitter, Manager};

use crate::core::error::AppError;
use crate::core::state::AppState;
use crate::modules::todo::models::{NewTodo, QueueSnapshot, Todo};
use crate::modules::todo::{runner, service};

fn with_db<T>(
    app: &AppHandle,
    f: impl FnOnce(&rusqlite::Connection) -> Result<T, AppError>,
) -> Result<T, AppError> {
    let state = app.state::<AppState>();
    let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    f(&conn)
}

#[tauri::command]
pub fn todo_list(app: AppHandle) -> Result<Vec<Todo>, AppError> {
    with_db(&app, service::list)
}

#[tauri::command]
pub fn todo_add(app: AppHandle, input: NewTodo) -> Result<Todo, AppError> {
    let todo = with_db(&app, |conn| service::add(conn, input))?;
    let _ = app.emit("todo:changed", ());
    Ok(todo)
}

#[tauri::command]
pub fn todo_delete(app: AppHandle, id: String) -> Result<(), AppError> {
    with_db(&app, |conn| service::delete(conn, &id))?;
    let _ = app.emit("todo:changed", ());
    Ok(())
}

#[tauri::command]
pub fn todo_reorder(app: AppHandle, ids: Vec<String>) -> Result<(), AppError> {
    let state = app.state::<AppState>();
    let mut conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
    service::reorder(&mut conn, &ids)?;
    drop(conn);
    let _ = app.emit("todo:changed", ());
    Ok(())
}

#[tauri::command]
pub fn todo_retry(app: AppHandle, id: String) -> Result<(), AppError> {
    with_db(&app, |conn| service::retry(conn, &id))?;
    let _ = app.emit("todo:changed", ());
    Ok(())
}

#[tauri::command]
pub fn todo_queue_start(app: AppHandle) -> QueueSnapshot {
    runner::start(app.clone());
    let state = app.state::<AppState>();
    runner::snapshot(&state)
}

#[tauri::command]
pub fn todo_queue_pause(app: AppHandle) -> QueueSnapshot {
    runner::pause(&app);
    let state = app.state::<AppState>();
    runner::snapshot(&state)
}

#[tauri::command]
pub fn todo_queue_status(app: AppHandle) -> QueueSnapshot {
    let state = app.state::<AppState>();
    runner::snapshot(&state)
}
