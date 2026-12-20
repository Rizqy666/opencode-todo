use std::fs;

use serde::Serialize;

use crate::core::error::AppError;
use crate::core::safe_path::{
    atomic_write, clean_relative, resolve_existing, resolve_for_write, root_dir,
};

const MAX_ENTRIES: usize = 500;
const MAX_READ_BYTES: u64 = 512 * 1024;
const MAX_WRITE_BYTES: usize = 1024 * 1024;
const SKIP_NAMES: [&str; 5] = [".git", "node_modules", "target", "dist", "release"];

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileEntry {
    pub name: String,
    pub path: String,
    pub is_dir: bool,
    pub size: u64,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileListing {
    pub path: String,
    pub entries: Vec<FileEntry>,
    pub truncated: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileContent {
    pub path: String,
    pub content: String,
    pub size: u64,
    pub truncated: bool,
}

fn list_dir(root: &str, relative: &str) -> Result<FileListing, AppError> {
    let target = if relative.trim().is_empty() {
        root_dir(root)?
    } else {
        let path = resolve_existing(root, relative)?;
        if !path.is_dir() {
            return Err(AppError::Invalid("bukan folder".to_string()));
        }
        path
    };
    let mut entries: Vec<FileEntry> = Vec::new();
    let mut truncated = false;
    for item in fs::read_dir(&target)? {
        let Ok(item) = item else { continue };
        let name = item.file_name().to_string_lossy().to_string();
        if name.starts_with('.') && name != ".env.example" {
            continue;
        }
        if SKIP_NAMES.contains(&name.as_str()) {
            continue;
        }
        let Ok(meta) = item.metadata() else { continue };
        let is_dir = meta.is_dir();
        let rel = match clean_relative(relative) {
            Ok(base) => base.join(&name).to_string_lossy().replace('\\', "/"),
            Err(_) => name.clone(),
        };
        if entries.len() >= MAX_ENTRIES {
            truncated = true;
            break;
        }
        entries.push(FileEntry {
            name,
            path: rel,
            is_dir,
            size: if is_dir { 0 } else { meta.len() },
        });
    }
    entries.sort_by(|a, b| {
        b.is_dir
            .cmp(&a.is_dir)
            .then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    let display = clean_relative(relative)
        .map(|p| p.to_string_lossy().replace('\\', "/"))
        .unwrap_or_default();
    Ok(FileListing {
        path: display,
        entries,
        truncated,
    })
}

pub fn list(root: &str, relative: &str) -> Result<FileListing, AppError> {
    list_dir(root, relative)
}

pub fn read(root: &str, relative: &str) -> Result<FileContent, AppError> {
    let path = resolve_existing(root, relative)?;
    if !path.is_file() {
        return Err(AppError::Invalid("bukan file".to_string()));
    }
    let size = fs::metadata(&path)?.len();
    let bytes = fs::read(&path)?;
    let slice = if bytes.len() > MAX_READ_BYTES as usize {
        &bytes[..MAX_READ_BYTES as usize]
    } else {
        &bytes[..]
    };
    if slice.contains(&0) {
        return Err(AppError::Invalid(
            "file biner tidak bisa ditampilkan".to_string(),
        ));
    }
    let content = String::from_utf8(slice.to_vec())
        .map_err(|_| AppError::Invalid("file bukan teks UTF-8".to_string()))?;
    Ok(FileContent {
        path: clean_relative(relative)?
            .to_string_lossy()
            .replace('\\', "/"),
        content,
        size,
        truncated: size > MAX_READ_BYTES,
    })
}

pub fn write(root: &str, relative: &str, content: &str) -> Result<String, AppError> {
    if content.len() > MAX_WRITE_BYTES {
        return Err(AppError::Invalid(
            "isi file terlalu besar (maks 1 MB)".to_string(),
        ));
    }
    let path = resolve_for_write(root, relative)?;
    atomic_write(&path, content.as_bytes())?;
    Ok(clean_relative(relative)?
        .to_string_lossy()
        .replace('\\', "/"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lists_and_reads_temp_workspace() {
        let dir = std::env::temp_dir().join(format!("opencode-todo-files-{}", std::process::id()));
        let _ = fs::create_dir_all(&dir);
        fs::write(dir.join("hello.txt"), "halo").unwrap();
        let root = dir.to_string_lossy().to_string();
        let listing = list(&root, "").unwrap();
        assert!(listing.entries.iter().any(|e| e.name == "hello.txt"));
        let content = read(&root, "hello.txt").unwrap();
        assert_eq!(content.content, "halo");
        write(&root, "sub/baru.txt", "isi").unwrap();
        assert!(dir.join("sub/baru.txt").is_file());
        assert!(read(&root, "../escape").is_err());
        let _ = fs::remove_dir_all(&dir);
    }
}
