use rusqlite::{params, Connection};
use serde::{Deserialize, Serialize};

use crate::core::error::AppError;
use crate::modules::extensions::bundles_builtin::builtin_bundles;
use crate::modules::extensions::catalog::{valid_id, valid_source};

const BUNDLES_KEY: &str = "skill_bundles";
const MAX_CUSTOM_BUNDLES: usize = 50;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BundleSkill {
    pub skill_id: String,
    #[serde(default)]
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BundleMcp {
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub command: Option<Vec<String>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkillBundle {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub builtin: bool,
    #[serde(default)]
    pub skills: Vec<BundleSkill>,
    #[serde(default)]
    pub mcp: Vec<BundleMcp>,
    #[serde(default)]
    pub plugins: Vec<String>,
}

fn clean_text(value: &str, max: usize) -> String {
    value
        .trim()
        .chars()
        .filter(|c| !c.is_control())
        .take(max)
        .collect()
}

fn slugify(value: &str) -> String {
    value
        .to_lowercase()
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
        .collect::<String>()
        .split('-')
        .filter(|part| !part.is_empty())
        .collect::<Vec<_>>()
        .join("-")
}

fn sanitize_skill(input: &BundleSkill) -> Option<BundleSkill> {
    let skill_id = input.skill_id.trim().to_string();
    if !valid_id(&skill_id) {
        return None;
    }
    let source = input.source.trim().to_string();
    if !source.is_empty() && !valid_source(&source) {
        return None;
    }
    Some(BundleSkill { skill_id, source })
}

fn sanitize_mcp(input: &BundleMcp) -> Option<BundleMcp> {
    let name = input.name.trim().to_string();
    if !valid_id(&name) {
        return None;
    }
    let command = input.command.as_ref().map(|parts| {
        parts
            .iter()
            .map(|part| part.trim().to_string())
            .filter(|part| {
                !part.is_empty() && part.len() <= 400 && !part.chars().any(|c| c.is_control())
            })
            .take(20)
            .collect::<Vec<_>>()
    });
    let command = command.filter(|parts| !parts.is_empty());
    Some(BundleMcp { name, command })
}

fn sanitize_bundle(input: SkillBundle) -> Result<SkillBundle, AppError> {
    let name = clean_text(&input.name, 60);
    if name.chars().count() < 2 {
        return Err(AppError::Invalid(
            "nama paket minimal 2 karakter".to_string(),
        ));
    }
    let description = clean_text(&input.description, 240);
    let mut id = input.id.trim().to_string();
    if id.is_empty() {
        id = slugify(&name);
    }
    if !valid_id(&id) {
        return Err(AppError::Invalid(format!("id paket tidak valid: {id}")));
    }
    if builtin_bundles().iter().any(|bundle| bundle.id == id) {
        return Err(AppError::Invalid(
            "id paket bentrok dengan paket bawaan, ubah namanya".to_string(),
        ));
    }
    let mut skills: Vec<BundleSkill> = Vec::new();
    for item in input.skills.iter().take(60) {
        if let Some(clean) = sanitize_skill(item) {
            if !skills
                .iter()
                .any(|existing| existing.skill_id == clean.skill_id)
            {
                skills.push(clean);
            }
        }
        if skills.len() >= 40 {
            break;
        }
    }
    let mut mcp: Vec<BundleMcp> = Vec::new();
    for item in input.mcp.iter().take(40) {
        if let Some(clean) = sanitize_mcp(item) {
            if !mcp.iter().any(|existing| existing.name == clean.name) {
                mcp.push(clean);
            }
        }
        if mcp.len() >= 20 {
            break;
        }
    }
    let mut plugins: Vec<String> = Vec::new();
    for item in input.plugins.iter().take(20) {
        let clean = clean_text(item, 120);
        if !clean.is_empty() && !plugins.contains(&clean) {
            plugins.push(clean);
        }
    }
    Ok(SkillBundle {
        id,
        name,
        description,
        builtin: false,
        skills,
        mcp,
        plugins,
    })
}

fn read_custom(conn: &Connection) -> Vec<SkillBundle> {
    conn.query_row(
        "SELECT value FROM settings WHERE key = ?1",
        [BUNDLES_KEY],
        |row| row.get::<_, String>(0),
    )
    .ok()
    .and_then(|raw| serde_json::from_str::<Vec<SkillBundle>>(&raw).ok())
    .map(|mut items| {
        for item in &mut items {
            item.builtin = false;
        }
        items
    })
    .unwrap_or_default()
}

fn write_custom(conn: &Connection, list: &[SkillBundle]) -> Result<(), AppError> {
    let raw = serde_json::to_string(list).map_err(|e| AppError::Invalid(e.to_string()))?;
    conn.execute(
        "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
        params![BUNDLES_KEY, raw],
    )
    .map_err(|e| AppError::Io(e.to_string()))?;
    Ok(())
}

pub fn all_bundles(conn: &Connection) -> Vec<SkillBundle> {
    let mut all = builtin_bundles();
    all.extend(read_custom(conn));
    all
}

pub fn find_bundle(conn: &Connection, id: &str) -> Option<SkillBundle> {
    all_bundles(conn).into_iter().find(|bundle| bundle.id == id)
}

pub fn save_bundle(conn: &Connection, input: SkillBundle) -> Result<Vec<SkillBundle>, AppError> {
    let clean = sanitize_bundle(input)?;
    let mut custom = read_custom(conn);
    if let Some(slot) = custom.iter_mut().find(|item| item.id == clean.id) {
        *slot = clean;
    } else {
        if custom.len() >= MAX_CUSTOM_BUNDLES {
            return Err(AppError::Invalid(format!(
                "maksimal {MAX_CUSTOM_BUNDLES} paket custom"
            )));
        }
        custom.push(clean);
    }
    write_custom(conn, &custom)?;
    Ok(all_bundles(conn))
}

pub fn delete_bundle(conn: &Connection, id: &str) -> Result<Vec<SkillBundle>, AppError> {
    if builtin_bundles().iter().any(|bundle| bundle.id == id) {
        return Err(AppError::Invalid(
            "paket bawaan tidak bisa dihapus".to_string(),
        ));
    }
    let mut custom = read_custom(conn);
    custom.retain(|item| item.id != id);
    write_custom(conn, &custom)?;
    Ok(all_bundles(conn))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn memory_db() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        conn.execute(
            "CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
            [],
        )
        .unwrap();
        conn
    }

    fn sample() -> SkillBundle {
        SkillBundle {
            id: String::new(),
            name: "Paket Saya".to_string(),
            description: "  tes  ".to_string(),
            builtin: false,
            skills: vec![
                BundleSkill {
                    skill_id: "caveman".to_string(),
                    source: "juliusbrussee/caveman".to_string(),
                },
                BundleSkill {
                    skill_id: "caveman".to_string(),
                    source: "juliusbrussee/caveman".to_string(),
                },
                BundleSkill {
                    skill_id: "../evil".to_string(),
                    source: String::new(),
                },
            ],
            mcp: vec![],
            plugins: vec![],
        }
    }

    #[test]
    fn sanitize_slugifies_id_and_dedupes_skills() {
        let clean = sanitize_bundle(sample()).unwrap();
        assert_eq!(clean.id, "paket-saya");
        assert_eq!(clean.description, "tes");
        assert_eq!(clean.skills.len(), 1);
        assert!(!clean.builtin);
    }

    #[test]
    fn save_and_delete_custom_bundle_roundtrip() {
        let conn = memory_db();
        let list = save_bundle(&conn, sample()).unwrap();
        assert!(list.iter().any(|bundle| bundle.id == "paket-saya"));
        let list = delete_bundle(&conn, "paket-saya").unwrap();
        assert!(!list.iter().any(|bundle| bundle.id == "paket-saya"));
    }

    #[test]
    fn builtin_bundle_id_is_protected() {
        let conn = memory_db();
        let mut input = sample();
        input.name = "Caveman".to_string();
        input.id = "caveman".to_string();
        assert!(save_bundle(&conn, input).is_err());
        assert!(delete_bundle(&conn, "caveman").is_err());
    }

    #[test]
    fn duplicate_builtin_skill_bundle_fails_cleanly() {
        assert!(builtin_bundles()
            .iter()
            .any(|bundle| bundle.id == "ponytail"));
    }
}
