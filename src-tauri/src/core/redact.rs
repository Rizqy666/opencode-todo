pub fn redact_text(input: &str) -> String {
    input
        .split_inclusive(char::is_whitespace)
        .map(|chunk| {
            let trimmed = chunk.trim_end();
            let suffix = &chunk[trimmed.len()..];
            format!("{}{suffix}", redact_token(trimmed))
        })
        .collect()
}

fn redact_token(token: &str) -> String {
    let lower = token.to_lowercase();
    let key_like = [
        "password",
        "passwd",
        "secret",
        "token",
        "api_key",
        "apikey",
        "authorization",
        "bearer",
    ]
    .iter()
    .any(|key| lower.contains(key));
    if key_like {
        if let Some(index) = token.find([':', '=']) {
            let (head, rest) = token.split_at(index + 1);
            let value_start = rest.len() - rest.trim_start_matches(['"', '\'']).len();
            let leading = &rest[..value_start];
            let after_lead = &rest[value_start..];
            let value_end = after_lead
                .find(|c: char| {
                    !(c.is_ascii_alphanumeric()
                        || matches!(c, '-' | '_' | '.' | '~' | '+' | '/' | '='))
                })
                .unwrap_or(after_lead.len());
            let value = &after_lead[..value_end];
            if value.len() >= 4 {
                let masked = mask_key(value);
                return format!("{head}{leading}{masked}{}", &after_lead[value_end..]);
            }
        }
        if token.len() >= 8 {
            return mask_key(token);
        }
    }
    let core =
        token.trim_matches(|c: char| !(c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '.')));
    let looks_secret = core.len() >= 24
        && core.chars().any(|c| c.is_ascii_alphabetic())
        && (core.chars().any(|c| c.is_ascii_digit()) || core.len() >= 32);
    if looks_secret {
        return token.replace(core, &mask_key(core));
    }
    token.to_string()
}

pub fn mask_key(key: &str) -> String {
    let chars: Vec<char> = key.chars().collect();
    if chars.is_empty() {
        return String::new();
    }
    if chars.len() <= 4 {
        return "…".to_string();
    }
    let tail: String = chars[chars.len() - 4..].iter().collect();
    format!("…{tail}")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn masks_key_tail_only() {
        assert_eq!(mask_key("sk-1234567890abcd"), "…abcd");
        assert_eq!(mask_key("abc"), "…");
        assert_eq!(mask_key(""), "");
    }

    #[test]
    fn redacts_long_alnum_tokens_only() {
        let key = "thk_ABCDEFGHIJ1234567890abcd";
        let line = format!("using key {key} ok");
        assert_eq!(redact_text(&line), "using key …abcd ok");
        assert_eq!(redact_text("hello world"), "hello world");
    }

    #[test]
    fn redacts_key_value_secrets() {
        let line = "password=supersecretpassword apiKey:\"abcdefghijklmnopqrstuvwxyz\"";
        let out = redact_text(line);
        assert!(!out.contains("supersecretpassword"));
        assert!(!out.contains("abcdefghijklmnopqrstuvwxyz"));
        assert!(out.contains("password=…word"));
        assert!(out.contains("apiKey:\"…wxyz\""));
    }
}
