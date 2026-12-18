pub fn redact_text(input: &str) -> String {
    input
        .split_inclusive(char::is_whitespace)
        .map(|chunk| {
            let trimmed = chunk.trim_end();
            let suffix = &chunk[trimmed.len()..];
            let looks_secret = trimmed.len() >= 24
                && trimmed.chars().any(|c| c.is_ascii_digit())
                && trimmed.chars().any(|c| c.is_ascii_alphabetic());
            if looks_secret {
                format!("{}{suffix}", mask_key(trimmed))
            } else {
                chunk.to_string()
            }
        })
        .collect()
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
}
