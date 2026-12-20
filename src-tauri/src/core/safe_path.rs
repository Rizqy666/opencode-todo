use std::path::{Component, Path, PathBuf};

use crate::core::error::AppError;

pub fn clean_relative(relative: &str) -> Result<PathBuf, AppError> {
    let normalized = relative.trim().replace('\\', "/");
    if normalized.is_empty() {
        return Err(AppError::Invalid("path tidak boleh kosong".to_string()));
    }
    if normalized.len() > 512 {
        return Err(AppError::Invalid("path terlalu panjang".to_string()));
    }
    let path = Path::new(&normalized);
    if path.is_absolute() {
        return Err(AppError::Invalid(
            "path harus relatif di dalam workspace".to_string(),
        ));
    }
    let mut out = PathBuf::new();
    for component in path.components() {
        match component {
            Component::Normal(segment) => out.push(segment),
            Component::CurDir => {}
            _ => {
                return Err(AppError::Invalid(
                    "path tidak boleh keluar dari workspace".to_string(),
                ))
            }
        }
    }
    if out.as_os_str().is_empty() {
        return Err(AppError::Invalid("path tidak valid".to_string()));
    }
    Ok(out)
}

pub fn root_dir(root: &str) -> Result<PathBuf, AppError> {
    let path = Path::new(root.trim());
    if root.trim().is_empty() || !path.is_dir() {
        return Err(AppError::Invalid(format!(
            "folder workspace tidak ditemukan: {}",
            root.trim()
        )));
    }
    path.canonicalize()
        .map_err(|e| AppError::Io(format!("gagal membaca folder workspace: {e}")))
}

pub fn resolve_existing(root: &str, relative: &str) -> Result<PathBuf, AppError> {
    let root_canon = root_dir(root)?;
    let rel = clean_relative(relative)?;
    let candidate = root_canon.join(rel);
    let canon = candidate
        .canonicalize()
        .map_err(|e| AppError::Io(format!("file tidak ditemukan: {e}")))?;
    if !canon.starts_with(&root_canon) {
        return Err(AppError::Invalid(
            "path keluar dari folder workspace".to_string(),
        ));
    }
    Ok(canon)
}

pub fn resolve_for_write(root: &str, relative: &str) -> Result<PathBuf, AppError> {
    let root_canon = root_dir(root)?;
    let rel = clean_relative(relative)?;
    if rel
        .components()
        .any(|component| matches!(component, Component::Normal(seg) if seg == ".git"))
    {
        return Err(AppError::Invalid(
            "menulis ke folder .git tidak diizinkan".to_string(),
        ));
    }
    let mut current = root_canon.clone();
    for component in rel.components() {
        current.push(component);
        if current.exists() {
            let canon = current
                .canonicalize()
                .map_err(|e| AppError::Io(e.to_string()))?;
            if !canon.starts_with(&root_canon) {
                return Err(AppError::Invalid(
                    "path keluar dari folder workspace".to_string(),
                ));
            }
        } else {
            break;
        }
    }
    Ok(root_canon.join(rel))
}

pub fn atomic_write(path: &Path, bytes: &[u8]) -> Result<(), AppError> {
    if let Some(parent) = path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let stamp = std::process::id();
    let temp = path.with_extension(format!(
        "{}.tmp-{stamp}",
        path.extension()
            .map(|value| value.to_string_lossy().to_string())
            .unwrap_or_else(|| "tmp".to_string())
    ));
    std::fs::write(&temp, bytes)?;
    std::fs::rename(&temp, path).map_err(|e| AppError::Io(format!("gagal menyimpan file: {e}")))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rejects_escaping_paths() {
        assert!(clean_relative("../secret").is_err());
        assert!(clean_relative("a/../../b").is_err());
        assert!(clean_relative("C:/Windows/win.ini").is_err());
        assert!(clean_relative("").is_err());
        assert_eq!(
            clean_relative("src/app.ts").unwrap(),
            PathBuf::from("src/app.ts")
        );
        assert_eq!(
            clean_relative("./a\\b.txt").unwrap(),
            PathBuf::from("a/b.txt")
        );
    }
}
