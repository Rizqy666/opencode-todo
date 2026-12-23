mod core;
mod modules;

use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::sync::Mutex;
use std::time::Duration;

use tauri::menu::{IsMenuItem, Menu, MenuItem, Submenu};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{Emitter, Manager, WindowEvent};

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

fn show_main(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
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

            if let Some(icon) = app.default_window_icon().cloned() {
                let quick_item =
                    MenuItem::with_id(app, "quick-todo", "Tambah todo cepat", true, None::<&str>)?;
                let chat_item =
                    MenuItem::with_id(app, "open-chat", "Buka chat", true, None::<&str>)?;
                let show_item = MenuItem::with_id(app, "show", "Tampilkan", true, None::<&str>)?;
                let quit_item = MenuItem::with_id(app, "quit", "Keluar", true, None::<&str>)?;
                let recent = core::recent::recent_sessions(app.handle());
                let mut recent_items: Vec<MenuItem<tauri::Wry>> = Vec::new();
                for (id, title) in recent {
                    let label: String = title.chars().take(40).collect();
                    recent_items.push(MenuItem::with_id(
                        app,
                        format!("session:{id}"),
                        label,
                        true,
                        None::<&str>,
                    )?);
                }
                let recent_refs: Vec<&dyn IsMenuItem<tauri::Wry>> = recent_items
                    .iter()
                    .map(|item| item as &dyn IsMenuItem<tauri::Wry>)
                    .collect();
                let recent_menu = if recent_refs.is_empty() {
                    None
                } else {
                    Some(Submenu::with_items(
                        app,
                        "Sesi terbaru",
                        true,
                        &recent_refs,
                    )?)
                };
                let mut menu_items: Vec<&dyn IsMenuItem<tauri::Wry>> =
                    vec![&quick_item, &chat_item, &show_item, &quit_item];
                if let Some(submenu) = recent_menu.as_ref() {
                    menu_items.insert(2, submenu);
                }
                let menu = Menu::with_items(app, &menu_items)?;
                TrayIconBuilder::new()
                    .icon(icon)
                    .tooltip("opencode-todo")
                    .menu(&menu)
                    .on_menu_event(|app, event| {
                        let id = event.id.as_ref();
                        match id {
                            "show" => show_main(app),
                            "quit" => app.exit(0),
                            "quick-todo" => {
                                show_main(app);
                                let _ = app.emit("tray:quick-todo", ());
                            }
                            "open-chat" => {
                                show_main(app);
                                let _ = app.emit("tray:open-chat", ());
                            }
                            other if other.starts_with("session:") => {
                                show_main(app);
                                let _ = app.emit(
                                    "tray:open-session",
                                    other["session:".len()..].to_string(),
                                );
                            }
                            _ => {}
                        }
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
            #[cfg(target_os = "windows")]
            core::hotkeys::spawn(app.handle().clone());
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
            core::hop_provision::hop_ensure,
            core::commands::settings_get,
            core::commands::settings_set,
            core::backup::backup_export_file,
            core::backup::backup_import_file,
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
            modules::pool::commands::pool_auto_rotate,
            modules::pool::commands::pool_set_auto_rotate,
            modules::logs::commands::logs_tail,
            modules::logs::commands::logs_export,
            modules::cron::commands::cron_list,
            modules::cron::commands::cron_run,
            modules::cron::commands::cron_set_enabled,
            modules::cron::commands::cron_stop,
            modules::cron::commands::cron_log_tail,
            modules::memory::commands::memory_projects,
            modules::processes::commands::background_processes,
            modules::farm::commands::farm_log_tail,
            modules::farm::commands::farm_restart_runner,
            modules::farm::commands::farm_set_paused,
            modules::gretong::commands::gretong_status,
            modules::gretong::commands::gretong_start,
            modules::gretong::commands::gretong_stop,
            modules::gretong::commands::gretong_doctor,
            modules::gretong::commands::gretong_models,
            modules::gretong::commands::gretong_logs,
            modules::gretong::commands::gretong_accounts,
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
            modules::todo::commands::todo_queue_status,
            modules::git::commands::git_status,
            modules::git::commands::git_diff,
            modules::git::commands::git_stage,
            modules::git::commands::git_unstage,
            modules::git::commands::git_commit,
            modules::git::commands::git_restore,
            modules::files::commands::files_list,
            modules::files::commands::files_read,
            modules::files::commands::files_write,
            modules::terminal::commands::workspace_exec,
            modules::search::commands::chat_search_messages,
            modules::search::commands::chat_model_stats,
            modules::search::commands::chat_daily_cost,
            modules::prompts::commands::prompts_list,
            modules::prompts::commands::prompts_add,
            modules::prompts::commands::prompts_delete,
            modules::hooks::commands::hooks_list,
            modules::hooks::commands::hooks_save,
            modules::memory::commands::memory_docs,
            modules::memory::commands::memory_save,
            modules::memory::commands::memory_append,
            modules::capture::commands::capture_screen,
            modules::capture::commands::capture_voice,
            modules::capture::commands::ocr_image
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
