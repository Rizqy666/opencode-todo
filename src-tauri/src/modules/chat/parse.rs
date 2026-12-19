use serde_json::Value;

use crate::modules::chat::models::{ChatAgent, ChatMessage, ChatSession, MessagePart};

fn as_i64(value: Option<&Value>) -> i64 {
    value.and_then(|v| v.as_i64()).unwrap_or(0)
}

pub fn truncate_chars(text: &str, max: usize) -> String {
    if text.chars().count() <= max {
        text.to_string()
    } else {
        text.chars().take(max).collect::<String>() + "…"
    }
}

pub fn parse_session(value: &Value) -> Option<ChatSession> {
    let id = value.get("id")?.as_str()?.to_string();
    let title = value
        .get("title")
        .and_then(|t| t.as_str())
        .filter(|t| !t.trim().is_empty())
        .unwrap_or("(tanpa judul)")
        .to_string();
    let agent = value
        .get("agent")
        .and_then(|a| a.as_str())
        .map(|s| s.to_string());
    let model = value.get("model").and_then(|m| {
        let id = m.get("id")?.as_str()?;
        let provider = m
            .get("providerID")
            .and_then(|p| p.as_str())
            .unwrap_or_default();
        Some(format!("{provider}/{id}"))
    });
    let time = value.get("time");
    let created = as_i64(time.and_then(|t| t.get("created")));
    let updated = time
        .and_then(|t| t.get("updated"))
        .map(|v| as_i64(Some(v)))
        .filter(|v| *v > 0)
        .unwrap_or(created);
    let directory = value
        .get("location")
        .and_then(|location| location.get("directory"))
        .and_then(|dir| dir.as_str())
        .map(|dir| dir.to_string());
    let cost = value.get("cost").and_then(|c| c.as_f64()).unwrap_or(0.0);
    let tokens = value.get("tokens");
    let tokens_input = tokens
        .and_then(|t| t.get("input"))
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    let tokens_output = tokens
        .and_then(|t| t.get("output"))
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    let tokens_cache_read = tokens
        .and_then(|t| t.get("cache"))
        .and_then(|c| c.get("read"))
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    Some(ChatSession {
        id,
        title,
        directory,
        agent,
        model,
        created_at: created,
        updated_at: updated,
        pinned: false,
        cost,
        tokens_input,
        tokens_output,
        tokens_cache_read,
        detached: false,
    })
}

pub fn parse_agent(value: &Value) -> Option<ChatAgent> {
    let id = value.get("id")?.as_str()?.to_string();
    let name = value
        .get("name")
        .and_then(|n| n.as_str())
        .unwrap_or(&id)
        .to_string();
    let description = value
        .get("description")
        .and_then(|d| d.as_str())
        .map(|s| s.to_string());
    let mode = value
        .get("mode")
        .and_then(|m| m.as_str())
        .map(|s| s.to_string());
    let hidden = value
        .get("hidden")
        .and_then(|h| h.as_bool())
        .unwrap_or(false);
    Some(ChatAgent {
        id,
        name,
        description,
        mode,
        hidden,
    })
}

fn parse_parts(value: &Value) -> Vec<MessagePart> {
    let Some(parts) = value.get("content").and_then(|c| c.as_array()) else {
        return Vec::new();
    };
    let mut result = Vec::new();
    for part in parts {
        if let Some(main) = parse_part(part) {
            result.push(main);
        }
        result.extend(parse_patches(part));
        result.extend(parse_nested_tools(part));
    }
    result
}

fn nested_summary(tool: &str, input: &Value) -> String {
    let text = |key: &str| {
        input
            .get(key)
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .to_string()
    };
    match tool {
        "read" => {
            let path = text("path");
            let offset = input.get("offset").and_then(|v| v.as_i64()).unwrap_or(0);
            let limit = input.get("limit").and_then(|v| v.as_i64()).unwrap_or(0);
            if limit > 0 {
                format!("{path} · {offset}+{limit}")
            } else {
                path
            }
        }
        "shell" | "bash" => text("command"),
        "fetch" => text("url"),
        "websearch" => text("query"),
        "grep" => format!("{} di {}", text("pattern"), text("path")),
        "glob" => format!("{} di {}", text("pattern"), text("path")),
        "skill" => text("id"),
        _ => {
            let raw = input.to_string();
            truncate_chars(&raw, 200)
        }
    }
}

fn parse_nested_tools(part: &Value) -> Vec<MessagePart> {
    let Some(calls) = part
        .get("state")
        .and_then(|state| state.get("metadata"))
        .and_then(|meta| meta.get("toolCalls"))
        .and_then(|calls| calls.as_array())
    else {
        return Vec::new();
    };
    calls
        .iter()
        .filter_map(|call| {
            let tool = call.get("tool")?.as_str()?;
            if matches!(tool, "edit" | "write" | "patch" | "apply_patch") {
                return None;
            }
            let input = call.get("input").cloned().unwrap_or(Value::Null);
            let status = call
                .get("status")
                .and_then(|s| s.as_str())
                .map(|s| s.to_string());
            Some(MessagePart {
                kind: "toolcall".to_string(),
                text: Some(truncate_chars(&nested_summary(tool, &input), 400)),
                name: Some(tool.to_string()),
                status,
                input: Some(truncate_chars(&input.to_string(), 2_000)),
                output: None,
                duration_ms: None,
            })
        })
        .collect()
}

fn parse_patches(part: &Value) -> Vec<MessagePart> {
    let Some(calls) = part
        .get("state")
        .and_then(|state| state.get("metadata"))
        .and_then(|meta| meta.get("toolCalls"))
        .and_then(|calls| calls.as_array())
    else {
        return Vec::new();
    };
    calls
        .iter()
        .filter_map(|call| {
            let tool = call.get("tool")?.as_str()?;
            if !matches!(tool, "edit" | "write" | "patch" | "apply_patch") {
                return None;
            }
            let input = call.get("input").cloned().unwrap_or(Value::Null);
            let path = input
                .get("path")
                .or_else(|| input.get("filePath"))
                .and_then(|p| p.as_str())
                .unwrap_or("(unknown file)");
            let old = input
                .get("oldString")
                .or_else(|| input.get("old_string"))
                .and_then(|v| v.as_str())
                .map(|s| truncate_chars(s, 6_000));
            let new = input
                .get("newString")
                .or_else(|| input.get("new_string"))
                .or_else(|| input.get("content"))
                .and_then(|v| v.as_str())
                .map(|s| truncate_chars(s, 8_000));
            let status = call
                .get("status")
                .and_then(|s| s.as_str())
                .map(|s| s.to_string());
            Some(MessagePart {
                kind: "patch".to_string(),
                text: Some(path.to_string()),
                name: Some(tool.to_string()),
                status,
                input: old,
                output: new,
                duration_ms: None,
            })
        })
        .collect()
}

fn part_duration(part: &Value) -> Option<i64> {
    let time = part.get("time")?;
    let created = time.get("created").and_then(|v| v.as_i64())?;
    let finished = time
        .get("completed")
        .and_then(|v| v.as_i64())
        .or_else(|| time.get("ran").and_then(|v| v.as_i64()))?;
    let duration = finished - created;
    (duration >= 0).then_some(duration)
}

fn parse_part(part: &Value) -> Option<MessagePart> {
    let kind = part.get("type")?.as_str()?;
    let duration_ms = part_duration(part);
    match kind {
        "text" => Some(MessagePart {
            kind: "text".to_string(),
            text: part
                .get("text")
                .and_then(|t| t.as_str())
                .map(|s| s.to_string()),
            name: None,
            status: None,
            input: None,
            output: None,
            duration_ms,
        }),
        "reasoning" => Some(MessagePart {
            kind: "reasoning".to_string(),
            text: part
                .get("text")
                .and_then(|t| t.as_str())
                .map(|s| truncate_chars(s, 50_000)),
            name: None,
            status: None,
            input: None,
            output: None,
            duration_ms,
        }),
        "tool" => {
            let state = part.get("state");
            let status = state
                .and_then(|s| s.get("status"))
                .and_then(|s| s.as_str())
                .map(|s| s.to_string());
            let input = state
                .and_then(|s| s.get("input"))
                .map(|v| truncate_chars(&v.to_string(), 4_000));
            let output = state
                .and_then(|s| s.get("content"))
                .and_then(|c| c.as_array())
                .map(|items| {
                    let text = items
                        .iter()
                        .filter_map(|item| item.get("text").and_then(|t| t.as_str()))
                        .collect::<Vec<_>>()
                        .join("\n");
                    truncate_chars(&text, 8_000)
                });
            Some(MessagePart {
                kind: "tool".to_string(),
                text: None,
                name: part
                    .get("name")
                    .and_then(|n| n.as_str())
                    .map(|s| s.to_string()),
                status,
                input,
                output,
                duration_ms,
            })
        }
        _ => None,
    }
}

pub fn parse_message(value: &Value) -> Option<ChatMessage> {
    let id = value.get("id")?.as_str()?.to_string();
    let role = value.get("type")?.as_str()?.to_string();
    let created_at = as_i64(value.get("time").and_then(|t| t.get("created")));
    let mut parts = parse_parts(value);
    if role == "compaction" {
        parts.push(MessagePart {
            kind: "compaction".to_string(),
            text: value
                .get("summary")
                .and_then(|s| s.as_str())
                .map(|s| truncate_chars(s, 50_000)),
            name: value
                .get("reason")
                .and_then(|r| r.as_str())
                .map(|s| s.to_string()),
            status: value
                .get("status")
                .and_then(|s| s.as_str())
                .map(|s| s.to_string()),
            input: None,
            output: None,
            duration_ms: None,
        });
    }
    if role == "user" {
        if let Some(files) = value.get("files").and_then(|f| f.as_array()) {
            for file in files {
                let name = file
                    .get("name")
                    .and_then(|n| n.as_str())
                    .or_else(|| file.get("uri").and_then(|u| u.as_str()))
                    .unwrap_or("file");
                let uri = file.get("uri").and_then(|u| u.as_str()).unwrap_or("");
                let mime = file
                    .get("mime")
                    .and_then(|m| m.as_str())
                    .unwrap_or_default();
                let is_image = uri.starts_with("data:image")
                    || mime.starts_with("image/")
                    || matches!(
                        name.to_ascii_lowercase().split('.').next_back(),
                        Some("png" | "jpg" | "jpeg" | "webp" | "gif" | "bmp")
                    );
                let safe_uri = if is_image && uri.len() <= 3_000_000 {
                    Some(uri.to_string())
                } else {
                    None
                };
                parts.push(MessagePart {
                    kind: if is_image { "image" } else { "file" }.to_string(),
                    text: Some(truncate_chars(name, 200)),
                    name: None,
                    status: None,
                    input: None,
                    output: safe_uri,
                    duration_ms: None,
                });
            }
        }
        if let Some(text) = value.get("text").and_then(|t| t.as_str()) {
            parts.insert(
                0,
                MessagePart {
                    kind: "text".to_string(),
                    text: Some(text.to_string()),
                    name: None,
                    status: None,
                    input: None,
                    output: None,
                    duration_ms: None,
                },
            );
        }
    }
    let agent = value
        .get("agent")
        .and_then(|a| a.as_str())
        .map(|s| s.to_string());
    let model_id = value
        .get("model")
        .and_then(|m| m.get("id"))
        .and_then(|i| i.as_str())
        .map(|s| s.to_string());
    let model_provider = value
        .get("model")
        .and_then(|m| m.get("providerID"))
        .and_then(|p| p.as_str())
        .map(|s| s.to_string());
    let time = value.get("time");
    let duration_ms = time
        .and_then(|t| t.get("completed"))
        .and_then(|c| c.as_i64())
        .and_then(|completed| {
            time.and_then(|t| t.get("created"))
                .and_then(|c| c.as_i64())
                .map(|created| completed - created)
        })
        .filter(|duration| *duration >= 0);
    let tokens_output = value
        .get("tokens")
        .and_then(|t| t.get("output"))
        .and_then(|v| v.as_i64())
        .unwrap_or(0);
    let cost = value.get("cost").and_then(|c| c.as_f64()).unwrap_or(0.0);
    Some(ChatMessage {
        id,
        role,
        created_at,
        agent,
        model_id,
        model_provider,
        duration_ms,
        tokens_output,
        cost,
        parts,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn parses_nested_tool_calls_from_execute() {
        let part = json!({
            "type": "tool",
            "id": "call_1",
            "name": "execute",
            "state": {
                "status": "completed",
                "input": { "code": "const x = 1" },
                "content": [{ "type": "text", "text": "done" }],
                "metadata": {
                    "toolCalls": [
                        { "tool": "read", "status": "completed", "input": { "path": "src/a.rs", "offset": 1, "limit": 20 } },
                        { "tool": "shell", "status": "running", "input": { "command": "npm test" } },
                        { "tool": "write", "status": "completed", "input": { "path": "src/b.rs", "content": "hi" } }
                    ]
                }
            }
        });
        let parts = parse_nested_tools(&part);
        assert_eq!(parts.len(), 2);
        assert_eq!(parts[0].kind, "toolcall");
        assert_eq!(parts[0].name.as_deref(), Some("read"));
        assert_eq!(parts[0].text.as_deref(), Some("src/a.rs · 1+20"));
        assert_eq!(parts[1].name.as_deref(), Some("shell"));
        assert_eq!(parts[1].text.as_deref(), Some("npm test"));
        let patches = parse_patches(&part);
        assert_eq!(patches.len(), 1);
        assert_eq!(patches[0].kind, "patch");
    }

    #[test]
    fn parses_compaction_message() {
        let value = json!({
            "id": "msg_1",
            "type": "compaction",
            "time": { "created": 1000 },
            "status": "completed",
            "reason": "auto",
            "summary": "Ringkasan sesi"
        });
        let message = parse_message(&value).expect("compaction valid");
        assert_eq!(message.role, "compaction");
        assert_eq!(message.parts.len(), 1);
        assert_eq!(message.parts[0].kind, "compaction");
        assert_eq!(message.parts[0].text.as_deref(), Some("Ringkasan sesi"));
    }
}
