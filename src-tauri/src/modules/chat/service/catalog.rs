use super::*;

pub async fn list_models(app: &tauri::AppHandle) -> Result<Vec<ModelOption>, AppError> {
    let client = hop_client(app)?;
    let body = client.get_json("/api/model", &[]).await?;
    let items = body
        .get("data")
        .and_then(|d| d.as_array())
        .cloned()
        .unwrap_or_default();
    Ok(items
        .iter()
        .filter_map(|item| {
            let id = item.get("id")?.as_str()?.to_string();
            let name = item
                .get("name")
                .and_then(|n| n.as_str())
                .unwrap_or(&id)
                .to_string();
            let provider_id = item
                .get("providerID")
                .and_then(|p| p.as_str())
                .unwrap_or_default()
                .to_string();
            let model_id = item
                .get("modelID")
                .and_then(|m| m.as_str())
                .unwrap_or_default()
                .to_string();
            let context_limit = item
                .get("limit")
                .and_then(|l| l.get("context"))
                .and_then(|c| c.as_i64())
                .unwrap_or(0);
            let enabled = item
                .get("enabled")
                .and_then(|e| e.as_bool())
                .unwrap_or(true);
            let variants = item
                .get("variants")
                .and_then(|v| v.as_array())
                .map(|list| {
                    list.iter()
                        .filter_map(|variant| {
                            variant
                                .get("id")
                                .and_then(|id| id.as_str())
                                .map(|s| s.to_string())
                        })
                        .collect()
                })
                .unwrap_or_default();
            Some(ModelOption {
                id,
                name,
                provider_id,
                model_id,
                context_limit,
                enabled,
                variants,
            })
        })
        .collect())
}

pub async fn set_model(
    app: &tauri::AppHandle,
    session_id: &str,
    provider_id: &str,
    model_id: &str,
    variant: Option<String>,
) -> Result<(), AppError> {
    validate_session_id(session_id)?;
    let valid = |value: &str| {
        !value.is_empty()
            && value.len() <= 160
            && value.chars().all(|c| {
                c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.' | ':' | '/' | '@')
            })
    };
    if !valid(provider_id) || !valid(model_id) {
        return Err(AppError::Invalid("provider/model tidak valid".to_string()));
    }
    let mut model = serde_json::Map::new();
    model.insert("id".to_string(), json!(model_id));
    model.insert("providerID".to_string(), json!(provider_id));
    if let Some(variant) = variant.filter(|v| !v.trim().is_empty()) {
        if variant.len() > 80 || variant.chars().any(|c| c.is_control()) {
            return Err(AppError::Invalid("variant tidak valid".to_string()));
        }
        model.insert("variant".to_string(), json!(variant.trim()));
    }
    let client = hop_client(app)?;
    let path = format!("/api/session/{session_id}/model");
    client
        .post_json(&path, &json!({ "model": Value::Object(model) }))
        .await?;
    Ok(())
}
