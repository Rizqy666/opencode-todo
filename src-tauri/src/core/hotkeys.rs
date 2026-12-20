use std::ffi::c_void;

use tauri::{AppHandle, Emitter};

#[repr(C)]
struct Point {
    x: i32,
    y: i32,
}

#[repr(C)]
struct Msg {
    hwnd: *mut c_void,
    message: u32,
    wparam: usize,
    lparam: isize,
    time: u32,
    pt: Point,
}

#[link(name = "user32")]
extern "system" {
    fn RegisterHotKey(hwnd: *mut c_void, id: i32, modifiers: u32, vk: u32) -> i32;
    fn GetMessageW(msg: *mut Msg, hwnd: *mut c_void, min: u32, max: u32) -> i32;
    fn TranslateMessage(msg: *const Msg) -> i32;
    fn DispatchMessageW(msg: *const Msg) -> isize;
}

const MOD_ALT: u32 = 0x0001;
const MOD_CONTROL: u32 = 0x0002;
const MOD_NOREPEAT: u32 = 0x4000;
const WM_HOTKEY: u32 = 0x0312;

pub fn spawn(app: AppHandle) {
    std::thread::spawn(move || unsafe {
        let modifiers = MOD_CONTROL | MOD_ALT | MOD_NOREPEAT;
        let todo_ok = RegisterHotKey(std::ptr::null_mut(), 1, modifiers, 0x54) != 0;
        let chat_ok = RegisterHotKey(std::ptr::null_mut(), 2, modifiers, 0x20) != 0;
        if !todo_ok && !chat_ok {
            return;
        }
        let mut msg: Msg = std::mem::zeroed();
        while GetMessageW(&mut msg, std::ptr::null_mut(), 0, 0) > 0 {
            if msg.message == WM_HOTKEY {
                let event = if msg.wparam == 1 {
                    "shortcut:quick-todo"
                } else {
                    "shortcut:chat"
                };
                let _ = app.emit(event, ());
            } else {
                TranslateMessage(&msg);
                DispatchMessageW(&msg);
            }
        }
    });
}
