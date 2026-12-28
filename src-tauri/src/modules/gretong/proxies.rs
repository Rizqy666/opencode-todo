use std::fs;
use std::path::{Path, PathBuf};

use serde::Serialize;
use tauri::AppHandle;

use crate::core::error::AppError;
use crate::core::paths::AppPaths;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProxyPool {
    pub name: String,
    pub count: usize,
    pub active: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProxyEntry {
    pub index: usize,
    pub masked: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProxyState {
    pub active_pool: String,
    pub pools: Vec<ProxyPool>,
    pub proxies: Vec<ProxyEntry>,
}

fn gretong_dir(app: &AppHandle) -> Result<PathBuf, AppError> {
    Ok(AppPaths::resolve(app)?.home.join(".gretong"))
}

fn pools_dir(dir: &Path) -> PathBuf {
    dir.join("pools")
}

fn active_path(dir: &Path) -> PathBuf {
    dir.join("proxies.txt")
}

fn marker_path(dir: &Path) -> PathBuf {
    dir.join("active-pool.txt")
}

fn is_proxy_line(line: &str) -> bool {
    let trimmed = line.trim();
    trimmed.starts_with("http://")
        || trimmed.starts_with("https://")
        || trimmed.starts_with("socks5://")
        || trimmed.starts_with("socks5h://")
}

fn proxy_lines(raw: &str) -> Vec<String> {
    raw.lines()
        .map(str::trim)
        .filter(|line| is_proxy_line(line))
        .map(ToString::to_string)
        .collect()
}

fn mask_proxy(proxy: &str) -> String {
    if let Some((scheme, rest)) = proxy.split_once("://") {
        if let Some((_, host)) = rest.rsplit_once('@') {
            return format!("{scheme}://***@{host}");
        }
    }
    proxy.to_string()
}

fn valid_pool_name(name: &str) -> bool {
    let name = name.trim();
    !name.is_empty()
        && name.len() <= 40
        && name
            .chars()
            .all(|ch| ch.is_ascii_alphanumeric() || matches!(ch, '.' | '_' | '-'))
}

fn normalize_proxy(input: &str) -> Result<String, AppError> {
    let trimmed = input.trim();
    if trimmed.len() < 8
        || trimmed.len() > 500
        || trimmed
            .chars()
            .any(|ch| ch.is_whitespace() || ch.is_control())
    {
        return Err(AppError::Invalid("format proxy tidak valid".to_string()));
    }
    let normalized = if trimmed.contains("://") {
        trimmed.to_string()
    } else {
        format!("http://{trimmed}")
    };
    let (scheme, rest) = normalized
        .split_once("://")
        .ok_or_else(|| AppError::Invalid("format proxy tidak valid".to_string()))?;
    if !matches!(scheme, "http" | "https" | "socks5" | "socks5h") {
        return Err(AppError::Invalid(
            "skema proxy harus http/https/socks5/socks5h".to_string(),
        ));
    }
    let authority = rest.split('/').next().unwrap_or("");
    let host_port = authority.rsplit('@').next().unwrap_or("");
    let (host, port) = host_port
        .rsplit_once(':')
        .ok_or_else(|| AppError::Invalid("proxy harus punya host:port".to_string()))?;
    if host.is_empty() || port.parse::<u16>().map(|value| value == 0).unwrap_or(true) {
        return Err(AppError::Invalid(
            "proxy harus punya host:port valid".to_string(),
        ));
    }
    Ok(normalized)
}

fn active_pool(dir: &Path) -> String {
    if let Ok(name) = fs::read_to_string(marker_path(dir)) {
        let trimmed = name.trim();
        if valid_pool_name(trimmed) {
            return trimmed.to_string();
        }
    }
    let active = fs::read_to_string(active_path(dir)).unwrap_or_default();
    let active_set = proxy_lines(&active);
    if let Ok(entries) = fs::read_dir(pools_dir(dir)) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|ext| ext.to_str()) != Some("txt") {
                continue;
            }
            let content = fs::read_to_string(&path).unwrap_or_default();
            if proxy_lines(&content) == active_set {
                if let Some(stem) = path.file_stem().and_then(|name| name.to_str()) {
                    return stem.to_string();
                }
            }
        }
    }
    "warp".to_string()
}

fn pool_path(dir: &Path, name: &str) -> Result<PathBuf, AppError> {
    if !valid_pool_name(name) {
        return Err(AppError::Invalid("nama pool tidak valid".to_string()));
    }
    Ok(pools_dir(dir).join(format!("{}.txt", name.trim())))
}

fn write_active_from_pool(dir: &Path, name: &str) -> Result<(), AppError> {
    let pool = pool_path(dir, name)?;
    let content = fs::read_to_string(&pool)
        .map_err(|_| AppError::Invalid(format!("pool tidak ditemukan: {name}")))?;
    fs::create_dir_all(dir)?;
    fs::write(active_path(dir), content)?;
    fs::write(marker_path(dir), name.trim())?;
    Ok(())
}

pub fn state(app: &AppHandle) -> Result<ProxyState, AppError> {
    let dir = gretong_dir(app)?;
    let active_name = active_pool(&dir);
    let active_content = fs::read_to_string(active_path(&dir)).unwrap_or_default();
    let proxies = proxy_lines(&active_content)
        .into_iter()
        .enumerate()
        .map(|(index, proxy)| ProxyEntry {
            index,
            masked: mask_proxy(&proxy),
        })
        .collect();
    let mut pools = Vec::new();
    if let Ok(entries) = fs::read_dir(pools_dir(&dir)) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.extension().and_then(|ext| ext.to_str()) != Some("txt") {
                continue;
            }
            let Some(name) = path.file_stem().and_then(|name| name.to_str()) else {
                continue;
            };
            if !valid_pool_name(name) {
                continue;
            }
            let count = proxy_lines(&fs::read_to_string(&path).unwrap_or_default()).len();
            pools.push(ProxyPool {
                name: name.to_string(),
                count,
                active: name == active_name,
            });
        }
    }
    pools.sort_by(|a, b| b.active.cmp(&a.active).then_with(|| a.name.cmp(&b.name)));
    Ok(ProxyState {
        active_pool: active_name,
        pools,
        proxies,
    })
}

fn append_to_pool(dir: &Path, pool: Option<String>, items: Vec<String>) -> Result<(), AppError> {
    if items.is_empty() {
        return Err(AppError::Invalid("tidak ada proxy valid".to_string()));
    }
    let pool_name = pool
        .map(|value| value.trim().to_string())
        .filter(|value| !value.is_empty())
        .unwrap_or_else(|| active_pool(dir));
    let path = pool_path(dir, &pool_name)?;
    fs::create_dir_all(pools_dir(dir))?;
    let current = fs::read_to_string(&path).unwrap_or_default();
    let mut lines: Vec<String> = current.lines().map(ToString::to_string).collect();
    let existing: Vec<String> = proxy_lines(&current);
    for item in items {
        if existing.iter().any(|line| line == &item) || lines.iter().any(|line| line == &item) {
            continue;
        }
        lines.push(item);
    }
    let mut body = lines.join("\n");
    body.push('\n');
    fs::write(&path, body)?;
    if pool_name == active_pool(dir) || !active_path(dir).is_file() {
        write_active_from_pool(dir, &pool_name)?;
    }
    Ok(())
}

fn parse_bulk(text: &str) -> Result<Vec<String>, AppError> {
    let mut items: Vec<String> = Vec::new();
    for (idx, raw) in text.lines().enumerate() {
        let trimmed = raw.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') {
            continue;
        }
        let normalized = normalize_proxy(trimmed)
            .map_err(|err| AppError::Invalid(format!("baris {}: {err}", idx + 1)))?;
        if !items.iter().any(|item| item == &normalized) {
            items.push(normalized);
        }
    }
    Ok(items)
}

pub fn add(app: &AppHandle, pool: Option<String>, proxy: String) -> Result<ProxyState, AppError> {
    let dir = gretong_dir(app)?;
    let normalized = normalize_proxy(&proxy)?;
    append_to_pool(&dir, pool, vec![normalized])?;
    state(app)
}

pub fn add_bulk(
    app: &AppHandle,
    pool: Option<String>,
    text: String,
) -> Result<ProxyState, AppError> {
    let dir = gretong_dir(app)?;
    let items = parse_bulk(&text)?;
    append_to_pool(&dir, pool, items)?;
    state(app)
}

pub fn remove(app: &AppHandle, index: usize) -> Result<ProxyState, AppError> {
    let dir = gretong_dir(app)?;
    let active_name = active_pool(&dir);
    let active_file = active_path(&dir);
    let current = fs::read_to_string(&active_file).unwrap_or_default();
    let mut raw_lines: Vec<String> = current.lines().map(ToString::to_string).collect();
    let target_line = raw_lines
        .iter()
        .enumerate()
        .filter(|(_, line)| is_proxy_line(line))
        .nth(index)
        .map(|(line_index, _)| line_index)
        .ok_or_else(|| AppError::Invalid("proxy tidak ditemukan".to_string()))?;
    raw_lines.remove(target_line);
    let mut body = raw_lines.join("\n");
    if !body.is_empty() {
        body.push('\n');
    }
    fs::write(&active_file, &body)?;
    let pool = pool_path(&dir, &active_name)?;
    fs::create_dir_all(pools_dir(&dir))?;
    fs::write(pool, body)?;
    state(app)
}

pub fn use_pool(app: &AppHandle, pool: String) -> Result<ProxyState, AppError> {
    let dir = gretong_dir(app)?;
    write_active_from_pool(&dir, &pool)?;
    state(app)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn masks_proxy_credentials() {
        assert_eq!(
            mask_proxy("http://user:pass@proxy.example:8000"),
            "http://***@proxy.example:8000"
        );
        assert_eq!(
            mask_proxy("socks5h://127.0.0.1:50201"),
            "socks5h://127.0.0.1:50201"
        );
    }

    #[test]
    fn parses_bulk_lines_and_rejects_bad_line() {
        let parsed =
            parse_bulk("user:pass@a.example:8000\n# comment\nsocks5://127.0.0.1:1080\n").unwrap();
        assert_eq!(parsed.len(), 2);
        assert!(parse_bulk("ok:pass@a.example:8000\nbad").is_err());
    }

    #[test]
    fn validates_proxy_format() {
        assert!(normalize_proxy("user:pass@proxy.example:8000").is_ok());
        assert!(normalize_proxy("socks5://127.0.0.1:1080").is_ok());
        assert!(normalize_proxy("ftp://127.0.0.1:21").is_err());
        assert!(normalize_proxy("bad").is_err());
        assert!(normalize_proxy("http://proxy.example").is_err());
    }
}
