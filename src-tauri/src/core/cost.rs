use chrono::{Local, TimeZone};
use rusqlite::{Connection, OpenFlags};
use tauri::{AppHandle, Manager};

use crate::core::db;
use crate::core::paths::AppPaths;
use crate::core::state::AppState;

pub fn daily_cost(paths: &AppPaths) -> f64 {
    let Ok(conn) = Connection::open_with_flags(&paths.hop_db, OpenFlags::SQLITE_OPEN_READ_ONLY)
    else {
        return 0.0;
    };
    let start = Local::now()
        .date_naive()
        .and_hms_opt(0, 0, 0)
        .and_then(|naive| Local.from_local_datetime(&naive).single())
        .map(|dt| dt.timestamp_millis())
        .unwrap_or(0);
    conn.query_row(
        "SELECT COALESCE(SUM(cost), 0) FROM session_v2 WHERE time_updated >= ?1",
        [start],
        |row| row.get::<_, f64>(0),
    )
    .unwrap_or(0.0)
}

pub fn budget_exceeded(app: &AppHandle) -> Option<f64> {
    let state = app.state::<AppState>();
    let limit = {
        let conn = state.db.lock().unwrap_or_else(|poison| poison.into_inner());
        db::get_setting(&conn, "budget.dailyUsd")
            .and_then(|value| value.trim().parse::<f64>().ok())
            .filter(|value| *value > 0.0)
    }?;
    let paths = AppPaths::resolve(app).ok()?;
    let spent = daily_cost(&paths);
    if spent >= limit {
        Some(spent)
    } else {
        None
    }
}
