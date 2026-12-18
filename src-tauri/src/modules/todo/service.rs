use chrono::Utc;
use rusqlite::{params, Connection, OptionalExtension};
use uuid::Uuid;

use crate::core::error::AppError;
use crate::modules::todo::models::{NewTodo, Todo};

const MAX_TITLE: usize = 200;
const MAX_PROMPT: usize = 20_000;

fn row_to_todo(row: &rusqlite::Row<'_>) -> rusqlite::Result<Todo> {
    Ok(Todo {
        id: row.get(0)?,
        title: row.get(1)?,
        prompt: row.get(2)?,
        project_dir: row.get(3)?,
        model: row.get(4)?,
        agent: row.get(5)?,
        status: row.get(6)?,
        sort_order: row.get(7)?,
        session_id: row.get(8)?,
        output_summary: row.get(9)?,
        error: row.get(10)?,
        created_at: row.get(11)?,
        started_at: row.get(12)?,
        finished_at: row.get(13)?,
        priority: row.get(14)?,
    })
}

const SELECT_COLS: &str = "id, title, prompt, project_dir, model, agent, status, sort_order, session_id, output_summary, error, created_at, started_at, finished_at, priority";

pub fn list(conn: &Connection) -> Result<Vec<Todo>, AppError> {
    let mut stmt = conn
        .prepare(&format!(
            "SELECT {SELECT_COLS} FROM todos ORDER BY sort_order ASC, created_at ASC"
        ))
        .map_err(|e| AppError::Io(e.to_string()))?;
    let rows = stmt
        .query_map([], row_to_todo)
        .map_err(|e| AppError::Io(e.to_string()))?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| AppError::Io(e.to_string()))
}

pub fn get(conn: &Connection, id: &str) -> Result<Option<Todo>, AppError> {
    conn.query_row(
        &format!("SELECT {SELECT_COLS} FROM todos WHERE id = ?1"),
        [id],
        row_to_todo,
    )
    .optional()
    .map_err(|e| AppError::Io(e.to_string()))
}

pub fn add(conn: &Connection, input: NewTodo) -> Result<Todo, AppError> {
    let title = input.title.trim().to_string();
    let prompt = input.prompt.trim().to_string();
    let project_dir = input.project_dir.trim().to_string();
    if title.is_empty() || title.chars().count() > MAX_TITLE {
        return Err(AppError::Invalid(format!(
            "title wajib diisi (maks {MAX_TITLE} karakter)"
        )));
    }
    if prompt.is_empty() || prompt.chars().count() > MAX_PROMPT {
        return Err(AppError::Invalid("prompt wajib diisi".to_string()));
    }
    if project_dir.is_empty() || !std::path::Path::new(&project_dir).is_dir() {
        return Err(AppError::Invalid(format!(
            "projectDir bukan folder yang ada: {project_dir}"
        )));
    }
    let next_order: i64 = conn
        .query_row(
            "SELECT COALESCE(MAX(sort_order), 0) + 1 FROM todos",
            [],
            |row| row.get(0),
        )
        .map_err(|e| AppError::Io(e.to_string()))?;
    let id = Uuid::new_v4().to_string();
    let now = Utc::now().to_rfc3339();
    let priority = input.priority.unwrap_or(1).clamp(0, 2);
    conn.execute(
        "INSERT INTO todos (id, title, prompt, project_dir, model, agent, status, sort_order, created_at, priority)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'pending', ?7, ?8, ?9)",
        params![id, title, prompt, project_dir, input.model, input.agent, next_order, now, priority],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    get(conn, &id)?.ok_or_else(|| AppError::Io("todo tidak ditemukan setelah insert".to_string()))
}

pub fn delete(conn: &Connection, id: &str) -> Result<(), AppError> {
    let Some(todo) = get(conn, id)? else {
        return Err(AppError::Invalid("todo tidak ditemukan".to_string()));
    };
    if todo.status == "running" {
        return Err(AppError::Invalid(
            "todo sedang berjalan; pause/cancel dulu".to_string(),
        ));
    }
    conn.execute("DELETE FROM todos WHERE id = ?1", [id])
        .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(())
}

pub fn reorder(conn: &mut Connection, ids: &[String]) -> Result<(), AppError> {
    let tx = conn
        .transaction()
        .map_err(|e| AppError::Io(e.to_string()))?;
    for (index, id) in ids.iter().enumerate() {
        tx.execute(
            "UPDATE todos SET sort_order = ?1 WHERE id = ?2",
            params![(index + 1) as i64, id],
        )
        .map_err(|e| AppError::Io(e.to_string()))?;
    }
    tx.commit().map_err(|e| AppError::Io(e.to_string()))
}

pub fn retry(conn: &Connection, id: &str) -> Result<(), AppError> {
    let Some(todo) = get(conn, id)? else {
        return Err(AppError::Invalid("todo tidak ditemukan".to_string()));
    };
    if !matches!(todo.status.as_str(), "failed" | "blocked" | "cancelled") {
        return Err(AppError::Invalid(format!(
            "status {} tidak bisa di-retry",
            todo.status
        )));
    }
    conn.execute(
        "UPDATE todos SET status = 'pending', error = NULL, started_at = NULL, finished_at = NULL WHERE id = ?1",
        [id],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(())
}

pub fn next_pending(conn: &Connection) -> Result<Option<Todo>, AppError> {
    conn.query_row(
        &format!(
            "SELECT {SELECT_COLS} FROM todos WHERE status = 'pending' ORDER BY priority DESC, sort_order ASC, created_at ASC LIMIT 1"
        ),
        [],
        row_to_todo,
    )
    .optional()
    .map_err(|e| AppError::Io(e.to_string()))
}

pub fn has_running(conn: &Connection) -> Result<bool, AppError> {
    let count: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM todos WHERE status = 'running'",
            [],
            |row| row.get(0),
        )
        .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(count > 0)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::core::db::SCHEMA_V1;

    fn mem() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute_batch(SCHEMA_V1).unwrap();
        conn
    }

    fn sample(title: &str) -> NewTodo {
        NewTodo {
            title: title.to_string(),
            prompt: "do something".to_string(),
            project_dir: std::env::temp_dir().to_string_lossy().to_string(),
            model: None,
            agent: None,
            priority: None,
        }
    }

    #[test]
    fn add_list_and_validate() {
        let conn = mem();
        let first = add(&conn, sample("first")).unwrap();
        let second = add(&conn, sample("second")).unwrap();
        assert_eq!(first.status, "pending");
        assert!(first.sort_order < second.sort_order);
        let all = list(&conn).unwrap();
        assert_eq!(all.len(), 2);

        let mut bad = sample("  ");
        bad.title = " ".to_string();
        assert!(add(&conn, bad).is_err());

        let mut missing_dir = sample("x");
        missing_dir.project_dir = "D:/definitely/not/here".to_string();
        assert!(add(&conn, missing_dir).is_err());
    }

    #[test]
    fn reorder_retry_and_pending_pick() {
        let mut conn = mem();
        let first = add(&conn, sample("first")).unwrap();
        let second = add(&conn, sample("second")).unwrap();
        reorder(&mut conn, &[second.id.clone(), first.id.clone()]).unwrap();
        let picked = next_pending(&conn).unwrap().unwrap();
        assert_eq!(picked.id, second.id);

        conn.execute(
            "UPDATE todos SET status = 'failed' WHERE id = ?1",
            [&first.id],
        )
        .unwrap();
        retry(&conn, &first.id).unwrap();
        assert_eq!(get(&conn, &first.id).unwrap().unwrap().status, "pending");

        conn.execute(
            "UPDATE todos SET status = 'running' WHERE id = ?1",
            [&first.id],
        )
        .unwrap();
        assert!(delete(&conn, &first.id).is_err());
    }
}
