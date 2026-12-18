use std::time::Duration;

use crate::core::error::AppError;
use crate::modules::extensions::models::SkillAudit;

fn between<'a>(text: &'a str, start: &str, end: &str) -> Option<&'a str> {
    let index = text.find(start)?;
    let rest = &text[index + start.len()..];
    let stop = rest.find(end)?;
    Some(rest[..stop].trim())
}

pub fn parse_audits(html: &str) -> Vec<SkillAudit> {
    let Some(anchor) = html.find("Security Audits") else {
        return Vec::new();
    };
    let end = html.len().min(anchor + 20_000);
    let mut rest = &html[anchor..end];
    let mut audits = Vec::new();
    while let Some(index) = rest.find("/security/") {
        let after = &rest[index + "/security/".len()..];
        let Some(block_end) = after.find("</a>") else {
            break;
        };
        let block = &after[..block_end];
        rest = &after[block_end..];
        let Some(provider) = between(block, "truncate\">", "</span>") else {
            continue;
        };
        let status = between(block, "uppercase px-2 py-1 rounded", ">")
            .and_then(|_| {
                let marker = block.find("uppercase px-2 py-1 rounded")?;
                let tail = &block[marker..];
                let open = tail.find('>')?;
                let value = &tail[open + 1..];
                let close = value.find('<')?;
                Some(value[..close].trim().to_string())
            })
            .filter(|value| !value.is_empty())
            .unwrap_or_else(|| "unknown".to_string());
        if provider.is_empty() {
            continue;
        }
        audits.push(SkillAudit {
            provider: provider.to_string(),
            status,
        });
    }
    audits
}

pub async fn skill_audit(source: &str, skill_id: &str) -> Result<Vec<SkillAudit>, AppError> {
    if !super::catalog::valid_source(source) || !super::catalog::valid_id(skill_id) {
        return Err(AppError::Invalid("source/skill tidak valid".to_string()));
    }
    let client = reqwest::Client::builder()
        .timeout(Duration::from_secs(20))
        .build()
        .map_err(|e| AppError::Http(e.to_string()))?;
    let url = format!("https://skills.sh/{source}/{skill_id}");
    let response = client
        .get(&url)
        .header("Accept", "text/html")
        .send()
        .await
        .map_err(|e| AppError::Http(format!("tidak bisa menghubungi skills.sh: {e}")))?;
    if !response.status().is_success() {
        return Err(AppError::Http(format!(
            "skills.sh membalas HTTP {}",
            response.status().as_u16()
        )));
    }
    let html = response
        .text()
        .await
        .map_err(|e| AppError::Http(format!("gagal membaca halaman skill: {e}")))?;
    Ok(parse_audits(&html))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_security_audits_block() {
        let html = r#"<div>Security Audits</div><a href="/a/b/security/agent-trust-hub"><div><span class="text-sm font-medium text-foreground truncate">Gen Agent Trust Hub</span><span class="text-xs font-mono uppercase px-2 py-1 rounded bg-green-500/10 text-green-500">Pass</span></div></a><a href="/a/b/security/snyk"><div><span class="text-sm font-medium text-foreground truncate">Snyk</span><span class="text-xs font-mono uppercase px-2 py-1 rounded bg-red-500/10 text-red-500">Fail</span></div></a>"#;
        let audits = parse_audits(html);
        assert_eq!(audits.len(), 2);
        assert_eq!(audits[0].provider, "Gen Agent Trust Hub");
        assert_eq!(audits[0].status, "Pass");
        assert_eq!(audits[1].provider, "Snyk");
        assert_eq!(audits[1].status, "Fail");
    }

    #[test]
    fn returns_empty_when_no_audits() {
        assert!(parse_audits("<html><body>nothing</body></html>").is_empty());
    }
}
