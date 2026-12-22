use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use serde::Serialize;
use tauri::AppHandle;

use crate::core::paths::AppPaths;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GretongAccount {
    pub slot: String,
    pub masked: String,
    pub models: Vec<String>,
    pub active: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GretongAccounts {
    pub total: usize,
    pub active: usize,
    pub pool_bytes: u64,
    pub pool_updated_at: Option<u64>,
    pub accounts: Vec<GretongAccount>,
}

fn home(app: &AppHandle) -> Option<PathBuf> {
    let paths = AppPaths::resolve(app).ok()?;
    Some(paths.home.join(".gretong").join("store"))
}

fn mask_slot(slot: &str) -> String {
    let chars: Vec<char> = slot.chars().collect();
    if chars.len() <= 8 {
        return "****".to_string();
    }
    let head: String = chars[..6].iter().collect();
    let tail: String = chars[chars.len() - 4..].iter().collect();
    format!("{head}…{tail}")
}

fn read_slots(store: &Path) -> Vec<String> {
    let Ok(raw) = std::fs::read_to_string(store.join("slots.json")) else {
        return Vec::new();
    };
    let Ok(items) = serde_json::from_str::<Vec<String>>(&raw) else {
        return Vec::new();
    };
    items
}

fn read_catalog(store: &Path) -> Vec<(String, String)> {
    let Ok(raw) = std::fs::read_to_string(store.join("catalog.json")) else {
        return Vec::new();
    };
    let Ok(serde_json::Value::Object(map)) = serde_json::from_str::<serde_json::Value>(&raw) else {
        return Vec::new();
    };
    let mut pairs = Vec::new();
    for (model, offers) in map {
        let Some(items) = offers.as_array() else {
            continue;
        };
        for offer in items {
            let Some(slot) = offer.get("slot").and_then(|value| value.as_str()) else {
                continue;
            };
            pairs.push((slot.to_string(), model.clone()));
        }
    }
    pairs
}

pub fn collect(app: &AppHandle) -> GretongAccounts {
    let Some(store) = home(app) else {
        return GretongAccounts {
            total: 0,
            active: 0,
            pool_bytes: 0,
            pool_updated_at: None,
            accounts: Vec::new(),
        };
    };
    let mut slots = read_slots(&store);
    let catalog = read_catalog(&store);
    for (slot, _) in &catalog {
        if !slots.iter().any(|item| item == slot) {
            slots.push(slot.clone());
        }
    }
    let mut accounts: Vec<GretongAccount> = slots
        .into_iter()
        .map(|slot| {
            let mut models: Vec<String> = catalog
                .iter()
                .filter(|(owner, _)| owner == &slot)
                .map(|(_, model)| model.clone())
                .collect();
            models.sort();
            models.dedup();
            GretongAccount {
                masked: mask_slot(&slot),
                active: !models.is_empty(),
                slot,
                models,
            }
        })
        .collect();
    accounts.sort_by(|a, b| b.active.cmp(&a.active).then_with(|| a.slot.cmp(&b.slot)));
    let active = accounts.iter().filter(|item| item.active).count();
    let pool = store.join("pool.enc");
    let meta = std::fs::metadata(&pool).ok();
    let pool_bytes = meta.as_ref().map(|item| item.len()).unwrap_or(0);
    let pool_updated_at = meta
        .and_then(|item| item.modified().ok())
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|dur| dur.as_millis() as u64);
    GretongAccounts {
        total: accounts.len(),
        active,
        pool_bytes,
        pool_updated_at,
        accounts,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn masks_slot_but_keeps_edges() {
        assert_eq!(mask_slot("909df4df248a1005"), "909df4…1005");
        assert_eq!(mask_slot("short"), "****");
    }
}
