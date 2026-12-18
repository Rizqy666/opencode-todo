use std::sync::Mutex;

use rusqlite::Connection;

use crate::modules::todo::runner::QueueControl;

pub struct AppState {
    pub db: Mutex<Connection>,
    pub queue: Mutex<QueueControl>,
}
