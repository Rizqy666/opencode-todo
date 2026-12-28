use tauri::AppHandle;

use crate::core::error::AppError;
use crate::modules::gretong::accounts::{self, GretongAccounts};
use crate::modules::gretong::proxies::{self, ProxyState};
use crate::modules::gretong::service::{self, GretongStatus};

#[tauri::command]
pub async fn gretong_status(app: AppHandle) -> Result<GretongStatus, AppError> {
    service::status(&app).await
}

#[tauri::command]
pub async fn gretong_doctor(app: AppHandle) -> Result<String, AppError> {
    service::doctor(&app).await
}

#[tauri::command]
pub fn gretong_accounts(app: AppHandle) -> GretongAccounts {
    accounts::collect(&app)
}

#[tauri::command]
pub fn gretong_proxy_state(app: AppHandle) -> Result<ProxyState, AppError> {
    proxies::state(&app)
}

#[tauri::command]
pub fn gretong_proxy_add(
    app: AppHandle,
    pool: Option<String>,
    proxy: String,
) -> Result<ProxyState, AppError> {
    proxies::add(&app, pool, proxy)
}

#[tauri::command]
pub fn gretong_proxy_add_bulk(
    app: AppHandle,
    pool: Option<String>,
    text: String,
) -> Result<ProxyState, AppError> {
    proxies::add_bulk(&app, pool, text)
}

#[tauri::command]
pub fn gretong_proxy_remove(app: AppHandle, index: usize) -> Result<ProxyState, AppError> {
    proxies::remove(&app, index)
}

#[tauri::command]
pub fn gretong_proxy_use(app: AppHandle, pool: String) -> Result<ProxyState, AppError> {
    proxies::use_pool(&app, pool)
}
