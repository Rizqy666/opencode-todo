mod core;
mod modules;

use std::sync::Mutex;

use tauri::Manager;

use crate::core::state::AppState;
use crate::modules::todo::runner::QueueControl;

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let paths = core::paths::AppPaths::resolve(app.handle())?;
            let db_path = paths.app_data_dir.join("opencode-todo.db");
            let conn = core::db::open(&db_path)?;
            app.manage(AppState {
                db: Mutex::new(conn),
                queue: Mutex::new(QueueControl::default()),
            });
            core::stream::start(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            core::commands::app_info,
            modules::service::commands::service_status,
            modules::service::commands::service_action,
            modules::chat::commands::chat_list_sessions,
            modules::chat::commands::chat_messages,
            modules::chat::commands::chat_agents,
            modules::chat::commands::chat_create_session,
            modules::chat::commands::chat_set_agent,
            modules::chat::commands::chat_send,
            modules::chat::commands::chat_interrupt,
            modules::chat::commands::chat_commands,
            modules::chat::commands::chat_command,
            modules::chat::commands::chat_inbox,
            modules::chat::commands::chat_cancel_inbox,
            modules::chat::commands::chat_set_inbox_delivery,
            modules::chat::commands::chat_reorder_inbox,
            modules::chat::commands::chat_move_session,
            modules::chat::commands::chat_branch,
            modules::chat::commands::chat_rename,
            modules::chat::commands::chat_delete,
            modules::chat::commands::chat_pin,
            modules::chat::commands::chat_context_usage,
            modules::chat::commands::chat_active,
            modules::chat::commands::chat_diff,
            modules::farm::commands::farm_status,
            modules::workshops::commands::workshop_list,
            modules::workshops::commands::workshop_add,
            modules::workshops::commands::workshop_remove,
            modules::extensions::commands::extensions_status,
            modules::extensions::commands::extensions_toggle_skill,
            modules::extensions::commands::extensions_toggle_mcp,
            modules::todo::commands::todo_list,
            modules::todo::commands::todo_add,
            modules::todo::commands::todo_delete,
            modules::todo::commands::todo_reorder,
            modules::todo::commands::todo_retry,
            modules::todo::commands::todo_queue_start,
            modules::todo::commands::todo_queue_pause,
            modules::todo::commands::todo_queue_status
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
