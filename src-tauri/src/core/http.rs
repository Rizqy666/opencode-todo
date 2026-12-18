use std::time::Duration;

use reqwest::header::{HeaderMap, HeaderValue, ACCEPT, AUTHORIZATION};
use reqwest::Client;
use serde_json::Value;

use crate::core::error::AppError;
use crate::core::service_info::{normalize_base_url, ServiceInfo};

pub struct HopClient {
    base: String,
    headers: HeaderMap,
    client: Client,
}

impl HopClient {
    pub fn new(info: &ServiceInfo) -> Result<Self, AppError> {
        let mut headers = HeaderMap::new();
        headers.insert(ACCEPT, HeaderValue::from_static("application/json"));
        if let Some(header) = info.auth_header()? {
            let value =
                HeaderValue::from_str(&header).map_err(|e| AppError::Invalid(e.to_string()))?;
            headers.insert(AUTHORIZATION, value);
        }
        let client = Client::builder()
            .timeout(Duration::from_secs(60))
            .build()
            .map_err(|e| AppError::Http(e.to_string()))?;
        Ok(Self {
            base: normalize_base_url(&info.url),
            headers,
            client,
        })
    }

    fn url(&self, path: &str) -> String {
        format!("{}{}", self.base, path)
    }

    pub async fn get_json(&self, path: &str, query: &[(&str, &str)]) -> Result<Value, AppError> {
        let mut request = self
            .client
            .get(self.url(path))
            .headers(self.headers.clone());
        if !query.is_empty() {
            request = request.query(query);
        }
        let response = request
            .send()
            .await
            .map_err(|e| AppError::Http(format!("tidak bisa menghubungi service: {e}")))?;
        json_from_response(response).await
    }

    pub async fn post_json(&self, path: &str, body: &Value) -> Result<Value, AppError> {
        let response = self
            .client
            .post(self.url(path))
            .headers(self.headers.clone())
            .json(body)
            .send()
            .await
            .map_err(|e| AppError::Http(format!("tidak bisa menghubungi service: {e}")))?;
        json_from_response(response).await
    }

    pub async fn patch_json(&self, path: &str, body: &Value) -> Result<Value, AppError> {
        let response = self
            .client
            .patch(self.url(path))
            .headers(self.headers.clone())
            .json(body)
            .send()
            .await
            .map_err(|e| AppError::Http(format!("tidak bisa menghubungi service: {e}")))?;
        json_from_response(response).await
    }

    pub async fn stream(&self, path: &str) -> Result<reqwest::Response, AppError> {
        let response = self
            .client
            .get(self.url(path))
            .headers(self.headers.clone())
            .send()
            .await
            .map_err(|e| AppError::Http(format!("tidak bisa menghubungi service: {e}")))?;
        if !response.status().is_success() {
            return Err(AppError::Http(format!(
                "stream dibalas HTTP {}",
                response.status().as_u16()
            )));
        }
        Ok(response)
    }

    pub async fn delete(&self, path: &str) -> Result<Value, AppError> {
        let response = self
            .client
            .delete(self.url(path))
            .headers(self.headers.clone())
            .send()
            .await
            .map_err(|e| AppError::Http(format!("tidak bisa menghubungi service: {e}")))?;
        json_from_response(response).await
    }

    pub async fn post_empty(&self, path: &str) -> Result<Value, AppError> {
        let response = self
            .client
            .post(self.url(path))
            .headers(self.headers.clone())
            .send()
            .await
            .map_err(|e| AppError::Http(format!("tidak bisa menghubungi service: {e}")))?;
        json_from_response(response).await
    }
}

async fn json_from_response(response: reqwest::Response) -> Result<Value, AppError> {
    let status = response.status();
    let text = response
        .text()
        .await
        .map_err(|e| AppError::Http(e.to_string()))?;
    if !status.is_success() {
        let snippet: String = text.chars().take(200).collect();
        return Err(AppError::Http(format!(
            "service membalas HTTP {}: {snippet}",
            status.as_u16()
        )));
    }
    if text.trim().is_empty() {
        return Ok(Value::Null);
    }
    serde_json::from_str(&text).map_err(|e| AppError::Http(format!("respons tidak valid: {e}")))
}
