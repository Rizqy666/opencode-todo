mod core;
mod modules;

use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::Mutex;
use std::time::Duration;

use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Manager, WindowEvent};

use crate::core::state::AppState;
use crate::modules::todo::runner::QueueControl;

const INSTANCE_ADDR: &str = "127.0.0.1:49517";
const INSTANCE_GREETING: &str = "opencode-todo";

fn claim_instance_or_signal_existing() -> Option<TcpListener> {
    match TcpListener::bind(INSTANCE_ADDR) {
        Ok(listener) => Some(listener),
        Err(_) => {
            let Ok(mut stream) = TcpStream::connect(INSTANCE_ADDR) else {
                return TcpListener::bind(INSTANCE_ADDR).ok();
            };
            let _ = stream.set_read_timeout(Some(Duration::from_millis(500)));
            let mut greeting = String::new();
            let greeting_ok = BufReader::new((&stream).take(64))
                .read_line(&mut greeting)
                .is_ok()
                && greeting.trim() == INSTANCE_GREETING;
            if greeting_ok {
                let _ = stream.write_all(b"show\n");
                let _ = stream.flush();
                None
            } else {
                TcpListener::bind(INSTANCE_ADDR).ok()
            }
        }
    }
}

pub fn run() {
    let Some(listener) = claim_instance_or_signal_existing() else {
        return;
    };
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .setup(|app| {
            let listener_app = app.handle().clone();
            std::thread::spawn(move || {
                for stream in listener.incoming() {
                    let Ok(mut stream) = stream else {
                        continue;
                    };
                    let _ = stream.set_read_timeout(Some(Duration::from_millis(800)));
                    let _ = stream.write_all(format!("{INSTANCE_GREETING}\n").as_bytes());
                    let _ = stream.flush();
                    let mut line = String::new();
                    let _ = BufReader::new((&stream).take(64)).read_line(&mut line);
                    if line.trim() == "show" {
                        if let Some(window) = listener_app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.unminimize();
                            let _ = window.set_focus();
                        }
                    }
                }
            });
            let paths = core::paths::AppPaths::resolve(app.handle())?;
            let db_path = paths.app_data_dir.join("opencode-todo.db");
            let conn = core::db::open(&db_path)?;
            app.manage(AppState {
                db: Mutex::new(conn),
                queue: Mutex::new(QueueControl::default()),
            });
            core::stream::start(app.handle().clone());

            let show_item = MenuItem::with_id(app, "show", "Show", true, None::<&str>)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show_item, &quit_item])?;
            if let Some(icon) = app.default_window_icon().cloned() {
                TrayIconBuilder::new()
                    .icon(icon)
                    .tooltip("opencode-todo")
                    .menu(&menu)
                    .on_menu_event(|app, event| match event.id.as_ref() {
                        "show" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        "quit" => app.exit(0),
                        _ => {}
                    })
                    .on_tray_icon_event(|tray, event| {
                        if let TrayIconEvent::Click {
                            button: MouseButton::Left,
                            button_state: MouseButtonState::Up,
                            ..
                        } = event
                        {
                            if let Some(window) = tray.app_handle().get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    })
                    .build(app)?;
            }
            if let Some(window) = app.get_webview_window("main") {
                let handle = window.clone();
                window.on_window_event(move |event| {
                    if let WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                        let _ = handle.hide();
                    }
                });
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            core::commands::app_info,
            core::commands::settings_get,
            core::commands::settings_set,
            core::backup::backup_export,
            core::backup::backup_import,
            core::backup::backup_daily,
            modules::service::commands::service_status,
            modules::service::commands::service_action,
            modules::chat::commands::chat_list_sessions,
            modules::chat::commands::chat_messages,
            modules::chat::commands::chat_messages_page,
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
            modules::chat::commands::chat_detach,
            modules::chat::commands::chat_branch,
            modules::chat::commands::chat_rename,
            modules::chat::commands::chat_delete,
            modules::chat::commands::chat_trash_list,
            modules::chat::commands::chat_trash_restore,
            modules::chat::commands::chat_trash_purge,
            modules::chat::commands::chat_compact,
            modules::chat::commands::chat_synthetic,
            modules::chat::commands::chat_permissions,
            modules::chat::commands::chat_permission_reply,
            modules::chat::commands::chat_models,
            modules::chat::commands::chat_set_model,
            modules::chat::commands::chat_fork,
            modules::chat::commands::chat_revert,
            modules::chat::commands::chat_forms,
            modules::chat::commands::chat_form_reply,
            modules::chat::commands::chat_export_json,
            modules::chat::commands::chat_import_json,
            modules::chat::commands::chat_pin,
            modules::chat::commands::chat_context_usage,
            core::commands::app_check_update,
            core::commands::github_token_status,
            core::commands::github_token_set,
            core::commands::github_token_clear,
            core::commands::app_update_install,
            core::commands::app_reveal_path,
            modules::chat::commands::chat_active,
            modules::chat::commands::chat_diff,
            modules::farm::commands::farm_status,
            modules::pool::commands::pool_status,
            modules::pool::commands::pool_force_rotate,
            modules::logs::commands::logs_tail,
            modules::logs::commands::logs_export,
            modules::cron::commands::cron_list,
            modules::cron::commands::cron_run,
            modules::cron::commands::cron_log_tail,
            modules::memory::commands::memory_projects,
            modules::processes::commands::background_processes,
            modules::farm::commands::farm_log_tail,
            modules::farm::commands::farm_restart_runner,
            modules::extensions::commands::extensions_status,
            modules::extensions::commands::extensions_toggle_skill,
            modules::extensions::commands::extensions_toggle_agent,
            modules::extensions::commands::extensions_toggle_command,
            modules::extensions::commands::extensions_toggle_mcp,
            modules::extensions::commands::extensions_search_skills,
            modules::extensions::commands::extensions_install_skill,
            modules::extensions::commands::extensions_trending_skills,
            modules::extensions::commands::extensions_add_mcp,
            modules::extensions::commands::extensions_toggle_plugin,
            modules::extensions::commands::extensions_skill_audit,
            modules::extensions::commands::extensions_audit_file,
            modules::extensions::commands::extensions_import_skill,
            modules::extensions::commands::extensions_import_config,
            modules::extensions::commands::extensions_bundles,
            modules::extensions::commands::extensions_save_bundle,
            modules::extensions::commands::extensions_delete_bundle,
            modules::extensions::commands::extensions_apply_bundle,
            modules::workshops::commands::workshop_list,
            modules::workshops::commands::workshop_add,
            modules::workshops::commands::workshop_update,
            modules::workshops::commands::workshop_apply_config,
            modules::workshops::commands::workshop_remove,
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
