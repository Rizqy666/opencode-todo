use tauri::AppHandle;

use crate::core::paths::AppPaths;

pub fn recent_sessions(app: &AppHandle) -> Vec<(String, String)> {
    let Ok(paths) = AppPaths::resolve(app) else {
        return Vec::new();
    };
    let Ok(conn) = rusqlite::Connection::open_with_flags(
        &paths.hop_db,
        rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY,
    ) else {
        return Vec::new();
    };
    let Ok(mut stmt) = conn.prepare(
        "SELECT id, COALESCE(title, id) FROM session_v2 ORDER BY time_updated DESC LIMIT 5",
    ) else {
        return Vec::new();
    };
    let rows = stmt.query_map([], |row| {
        Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
    });
    rows.map(|items| items.flatten().collect())
        .unwrap_or_default()
}
