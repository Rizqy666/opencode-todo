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
        let url = from_env_url
            .or_else(|| file.as_ref().and_then(|f| f.url.clone()))
            .unwrap_or_else(|| DEFAULT_URL.to_string());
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
