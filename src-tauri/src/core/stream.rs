use std::time::Duration;

use futures_util::StreamExt;
use tauri::{AppHandle, Emitter};

use crate::core::error::AppError;
use crate::core::http::HopClient;
use crate::core::paths::AppPaths;
use crate::core::service_info::ServiceInfo;

pub fn start(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        loop {
            let _ = pump(&app).await;
            tokio::time::sleep(Duration::from_secs(3)).await;
        }
    });
}

async fn pump(app: &AppHandle) -> Result<(), AppError> {
    let paths = AppPaths::resolve(app)?;
    let info = ServiceInfo::load(&paths);
    let client = HopClient::new(&info)?;
    let response = client.stream("/api/event").await?;
    let mut body = response.bytes_stream();
    let mut buffer: Vec<u8> = Vec::new();

    while let Some(chunk) = body.next().await {
        let bytes = chunk.map_err(|e| AppError::Http(e.to_string()))?;
        buffer.extend_from_slice(&bytes);
        while let Some(position) = buffer.iter().position(|byte| *byte == b'\n') {
            let line: Vec<u8> = buffer.drain(..=position).collect();
            let text = String::from_utf8_lossy(&line);
            let trimmed = text.trim_end();
            if let Some(data) = trimmed.strip_prefix("data:") {
                let data = data.trim_start();
                if let Ok(value) = serde_json::from_str::<serde_json::Value>(data) {
                    let _ = app.emit("hop:event", value);
                }
            }
        }
    }
    Ok(())
}
