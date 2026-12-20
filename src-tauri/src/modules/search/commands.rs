use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::search::service::{self, ModelStat, SearchHit};

#[tauri::command]
pub fn chat_search_messages(
    app: AppHandle,
    query: String,
    limit: Option<usize>,
) -> Result<Vec<SearchHit>, AppError> {
    service::search_messages(&app, &query, limit)
}

#[tauri::command]
pub fn chat_model_stats(app: AppHandle) -> Result<Vec<ModelStat>, AppError> {
    service::model_stats(&app)
}

#[tauri::command]
pub fn chat_daily_cost(app: AppHandle) -> Result<f64, AppError> {
    service::daily_cost(&app)
}
