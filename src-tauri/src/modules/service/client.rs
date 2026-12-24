use std::process::Stdio;
use std::time::Duration;

use serde::Serialize;
use serde_json::Value;
use tokio::process::Command;

use crate::core::http::HopClient;
use crate::core::redact::mask_key;
use crate::core::service_info::{normalize_base_url, ServiceInfo};

const CLI_TIMEOUT: Duration = Duration::from_secs(60);

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProviderInfo {
    pub id: String,
    pub name: String,
    pub activation: String,
    pub api_key_masked: String,
    pub base_url: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ServiceStatus {
    pub online: bool,
    pub url: String,
    pub providers: Vec<ProviderInfo>,
    pub error: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ActionResult {
    pub ok: bool,
    pub message: String,
}

pub async fn fetch_status(info: &ServiceInfo) -> ServiceStatus {
    let base = normalize_base_url(&info.url);
    let offline = |err: String| ServiceStatus {
        online: false,
        url: base.clone(),
        providers: Vec::new(),
        error: Some(err),
    };

    let client = match HopClient::new(info) {
        Ok(c) => c,
        Err(e) => return offline(e.to_string()),
    };
    let body = match client.get_json("/api/provider", &[]).await {
        Ok(v) => v,
        Err(e) => return offline(e.to_string()),
    };
    ServiceStatus {
        online: true,
        url: base,
        providers: parse_providers(&body),
        error: None,
    }
}

fn parse_providers(body: &Value) -> Vec<ProviderInfo> {
    let Some(items) = body.get("data").and_then(|d| d.as_array()) else {
        return Vec::new();
    };
    items
        .iter()
        .filter_map(|item| {
            let id = item.get("id")?.as_str()?.to_string();
            let name = item
                .get("name")
                .and_then(|n| n.as_str())
                .unwrap_or(&id)
                .to_string();
            let activation = item
                .get("activation")
                .and_then(|a| a.as_str())
                .unwrap_or("unknown")
                .to_string();
            let settings = item.get("settings");
            let api_key = settings
                .and_then(|s| s.get("apiKey"))
                .and_then(|k| k.as_str())
                .unwrap_or_default();
            let base_url = settings
                .and_then(|s| s.get("baseURL"))
                .and_then(|u| u.as_str())
                .unwrap_or_default()
                .to_string();
            Some(ProviderInfo {
                id,
                name,
                activation,
                api_key_masked: mask_key(api_key),
                base_url,
            })
        })
        .collect()
}

pub async fn run_service_action(
    hop_bin: &str,
    action: &str,
    envs: &[(String, String)],
) -> ActionResult {
    let allowed = matches!(action, "start" | "stop" | "restart");
    if !allowed {
        return ActionResult {
            ok: false,
            message: format!("aksi tidak dikenal: {action}"),
        };
    }
    let child = Command::new(hop_bin)
        .args(["service", action])
        .envs(
            envs.iter()
                .map(|(key, value)| (key.as_str(), value.as_str())),
        )
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .kill_on_drop(true)
        .output();

    match tokio::time::timeout(CLI_TIMEOUT, child).await {
        Err(_) => ActionResult {
            ok: false,
            message: format!(
                "timeout menjalankan service {action} ({}s)",
                CLI_TIMEOUT.as_secs()
            ),
        },
        Ok(Err(e)) => ActionResult {
            ok: false,
            message: format!("gagal menjalankan hop: {e}"),
        },
        Ok(Ok(output)) => {
            let ok = output.status.success();
            let stdout = String::from_utf8_lossy(&output.stdout).trim().to_string();
            let stderr = String::from_utf8_lossy(&output.stderr).trim().to_string();
            let detail = if ok { stdout } else { stderr };
            let message = if detail.is_empty() {
                if ok {
                    format!("service {action} selesai")
                } else {
                    format!(
                        "service {action} gagal (exit {})",
                        output.status.code().unwrap_or(-1)
                    )
                }
            } else {
                detail
            };
            ActionResult { ok, message }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_providers_and_masks_key() {
        let body: Value = serde_json::from_str(
            r#"{"data":[{"id":"tokenharbor","name":"TH","activation":"enabled","settings":{"apiKey":"thk_ABCDEFGHIJ1234567890abcd","baseURL":"https://tokenharbor.ai/v1"}}]}"#,
        )
        .unwrap();
        let providers = parse_providers(&body);
        assert_eq!(providers.len(), 1);
        assert_eq!(providers[0].id, "tokenharbor");
        assert_eq!(providers[0].activation, "enabled");
        assert_eq!(providers[0].api_key_masked, "…abcd");
        assert_eq!(providers[0].base_url, "https://tokenharbor.ai/v1");
    }

    #[test]
    fn rejects_unknown_service_action() {
        let rt = tokio::runtime::Builder::new_current_thread()
            .build()
            .unwrap();
        let result = rt.block_on(run_service_action("nonexistent.exe", "nuke", &[]));
        assert!(!result.ok);
    }
}
