use rusqlite::{Connection, OpenFlags};
use serde::Serialize;

use crate::core::cost;
use crate::core::error::AppError;
use crate::core::paths::AppPaths;

const MAX_QUERY_CHARS: usize = 100;
const MAX_HITS: usize = 60;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchHit {
    pub session_id: String,
    pub session_title: String,
    pub message_id: String,
    pub role: String,
    pub snippet: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModelStat {
    pub model: String,
    pub sessions: i64,
    pub cost: f64,
    pub tokens_input: i64,
    pub tokens_output: i64,
    pub tokens_cache_read: i64,
    pub last_used: i64,
}

fn open_hop(app: &tauri::AppHandle) -> Result<Connection, AppError> {
    let paths = AppPaths::resolve(app)?;
    Connection::open_with_flags(&paths.hop_db, OpenFlags::SQLITE_OPEN_READ_ONLY)
        .map_err(|e| AppError::Io(format!("gagal membuka DB hop: {e}")))
}

fn escape_like(value: &str) -> String {
    value
        .replace('\\', "\\\\")
        .replace('%', "\\%")
        .replace('_', "\\_")
}

fn snippet(text: &str, needle_lower: &str) -> String {
    let lower = text.to_lowercase();
    let Some(index) = lower.find(needle_lower) else {
        return text.chars().take(160).collect();
    };
    let chars: Vec<char> = text.chars().collect();
    let prefix_chars = text[..index].chars().count();
    let start = prefix_chars.saturating_sub(60);
    let end = (prefix_chars + needle_lower.chars().count() + 90).min(chars.len());
    let mut out = String::new();
    if start > 0 {
        out.push('…');
    }
    out.extend(chars[start..end].iter());
    if end < chars.len() {
        out.push('…');
    }
    out.replace(['\n', '\r', '\t'], " ")
}

pub fn search_messages(
    app: &tauri::AppHandle,
    query: &str,
    limit: Option<usize>,
) -> Result<Vec<SearchHit>, AppError> {
    let trimmed = query.trim();
    if trimmed.chars().count() < 2 || trimmed.chars().count() > MAX_QUERY_CHARS {
        return Err(AppError::Invalid(
            "kata pencarian harus 2–100 karakter".to_string(),
        ));
    }
    let conn = open_hop(app)?;
    let pattern = format!("%{}%", escape_like(trimmed));
    let limit = limit.unwrap_or(30).clamp(1, MAX_HITS) as i64;
    let lowered = trimmed.to_lowercase();
    let mut hits: Vec<SearchHit> = Vec::new();
    let mut seen: Vec<String> = Vec::new();

    let user_sql = "SELECT m.id, m.session_id, COALESCE(s.title, ''), m.time_created, \
        COALESCE(json_extract(m.data, '$.text'), '') \
        FROM session_message m LEFT JOIN session_v2 s ON s.id = m.session_id \
        WHERE m.type = 'user' AND COALESCE(json_extract(m.data, '$.text'), '') LIKE ?1 ESCAPE '\\' \
        ORDER BY m.time_created DESC LIMIT 120";
    if let Ok(mut stmt) = conn.prepare(user_sql) {
        if let Ok(rows) = stmt.query_map([&pattern], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, String>(2)?,
                row.get::<_, i64>(3)?,
                row.get::<_, String>(4)?,
            ))
        }) {
            for row in rows.flatten() {
                if hits.len() >= limit as usize {
                    break;
                }
                let key = format!("{}:{}", row.1, row.0);
                if seen.contains(&key) || row.4.is_empty() {
                    continue;
                }
                seen.push(key);
                hits.push(SearchHit {
                    session_id: row.1,
                    session_title: row.2,
                    message_id: row.0,
                    role: "user".to_string(),
                    snippet: snippet(&row.4, &lowered),
                    created_at: row.3,
                });
            }
        }
    }

    let part_sql = "SELECT p.message_id, p.session_id, COALESCE(s.title, ''), p.time_created, \
        COALESCE(json_extract(p.data, '$.text'), '') \
        FROM session_part p LEFT JOIN session_v2 s ON s.id = p.session_id \
        WHERE p.type IN ('text', 'reasoning') \
          AND COALESCE(json_extract(p.data, '$.text'), '') LIKE ?1 ESCAPE '\\' \
        ORDER BY p.time_created DESC LIMIT 120";
    if let Ok(mut stmt) = conn.prepare(part_sql) {
        if let Ok(rows) = stmt.query_map([&pattern], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, String>(2)?,
                row.get::<_, i64>(3)?,
                row.get::<_, String>(4)?,
            ))
        }) {
            for row in rows.flatten() {
                if hits.len() >= limit as usize {
                    break;
                }
                let key = format!("{}:{}", row.1, row.0);
                if seen.contains(&key) || row.4.is_empty() {
                    continue;
                }
                seen.push(key);
                hits.push(SearchHit {
                    session_id: row.1,
                    session_title: row.2,
                    message_id: row.0,
                    role: "assistant".to_string(),
                    snippet: snippet(&row.4, &lowered),
                    created_at: row.3,
                });
            }
        }
    }
    hits.sort_by_key(|hit| std::cmp::Reverse(hit.created_at));
    hits.truncate(limit as usize);
    Ok(hits)
}

pub fn model_stats(app: &tauri::AppHandle) -> Result<Vec<ModelStat>, AppError> {
    let conn = open_hop(app)?;
    let mut stmt = conn
        .prepare(
            "SELECT COALESCE(json_extract(model, '$.providerID'), '') || '/' || \
                    COALESCE(json_extract(model, '$.id'), '') AS m, \
                    COUNT(*), COALESCE(SUM(cost), 0), COALESCE(SUM(tokens_input), 0), \
                    COALESCE(SUM(tokens_output), 0), COALESCE(SUM(tokens_cache_read), 0), \
                    COALESCE(MAX(time_updated), 0) \
             FROM session_v2 WHERE model IS NOT NULL AND model <> '' \
             GROUP BY m ORDER BY SUM(tokens_input + tokens_output) DESC LIMIT 60",
        )
        .map_err(|e| AppError::Io(e.to_string()))?;
    let rows = stmt
        .query_map([], |row| {
            Ok(ModelStat {
                model: row.get(0)?,
                sessions: row.get(1)?,
                cost: row.get(2)?,
                tokens_input: row.get(3)?,
                tokens_output: row.get(4)?,
                tokens_cache_read: row.get(5)?,
                last_used: row.get(6)?,
            })
        })
        .map_err(|e| AppError::Io(e.to_string()))?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| AppError::Io(e.to_string()))
}

pub fn daily_cost(app: &tauri::AppHandle) -> Result<f64, AppError> {
    let paths = AppPaths::resolve(app)?;
    Ok(cost::daily_cost(&paths))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn escapes_like_and_builds_snippet() {
        assert_eq!(escape_like("50%_x"), "50\\%\\_x");
        let text = "a".repeat(100) + "NEEDLE" + &"b".repeat(100);
        let s = snippet(&text, "needle");
        assert!(s.contains("NEEDLE"));
    }
}
