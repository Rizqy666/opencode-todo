use std::fs;

use base64::Engine;
use serde::Deserialize;

use crate::core::{error::AppError, paths::AppPaths};

pub const DEFAULT_URL: &str = "http://127.0.0.1:20672";

#[derive(Debug, Clone)]
pub struct ServiceInfo {
    pub url: String,
    pub password: Option<String>,
}

#[derive(Debug, Deserialize)]
struct ServiceFile {
    password: Option<String>,
    url: Option<String>,
}

impl ServiceInfo {
    pub fn load(paths: &AppPaths) -> Self {
        let from_env_url = std::env::var("OPENCODE_HOP_URL")
            .ok()
            .filter(|s| !s.is_empty());
        let from_env_pw = std::env::var("OPENCODE_PASSWORD")
            .ok()
            .filter(|s| !s.is_empty());
        let file = fs::read_to_string(&paths.service_file)
            .ok()
            .and_then(|raw| serde_json::from_str::<ServiceFile>(&raw).ok());
        let candidate = from_env_url
            .or_else(|| file.as_ref().and_then(|f| f.url.clone()))
            .unwrap_or_else(|| DEFAULT_URL.to_string());
        let url = safe_loopback_url(&candidate).unwrap_or_else(|| DEFAULT_URL.to_string());
        let password = from_env_pw.or_else(|| file.and_then(|f| f.password));
        Self { url, password }
    }

    pub fn auth_header(&self) -> Result<Option<String>, AppError> {
        let Some(password) = &self.password else {
            return Ok(None);
        };
        let token =
            base64::engine::general_purpose::STANDARD.encode(format!("opencode:{password}"));
        Ok(Some(format!("Basic {token}")))
    }
}

pub fn normalize_base_url(url: &str) -> String {
    url.trim().trim_end_matches('/').to_string()
}

fn safe_loopback_url(url: &str) -> Option<String> {
    let normalized = normalize_base_url(url);
    let parsed = reqwest::Url::parse(&normalized).ok()?;
    if parsed.scheme() != "http" && parsed.scheme() != "https" {
        return None;
    }
    let host = parsed.host_str()?;
    let is_loopback = host.eq_ignore_ascii_case("localhost")
        || host
            .parse::<std::net::IpAddr>()
            .map(|ip| ip.is_loopback())
            .unwrap_or(false);
    if !is_loopback {
        return None;
    }
    Some(normalized)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_allows_loopback_hop_urls() {
        assert_eq!(
            safe_loopback_url("http://127.0.0.1:20672/").as_deref(),
            Some("http://127.0.0.1:20672")
        );
        assert_eq!(
            safe_loopback_url("http://localhost:20672").as_deref(),
            Some("http://localhost:20672")
        );
        assert!(safe_loopback_url("http://evil.example").is_none());
        assert!(safe_loopback_url("file:///etc/passwd").is_none());
        assert!(safe_loopback_url("http://10.0.0.5:20672").is_none());
    }
}
