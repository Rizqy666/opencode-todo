export function formatClock(ms: number): string {
  if (!ms) return "";
  return new Date(ms).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export function formatSessionTime(ms: number): string {
  if (!ms) return "";
  const date = new Date(ms);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  if (sameDay) return formatClock(ms);
  return date.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
}

export type TextSegment = { type: "text" | "code"; content: string; lang?: string };

const FENCE = /```([\w+-]*)\n([\s\S]*?)```/g;

export function splitCodeBlocks(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let lastIndex = 0;
  let match = FENCE.exec(text);
  while (match) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", content: text.slice(lastIndex, match.index) });
    }
    segments.push({ type: "code", lang: match[1] || "text", content: match[2] });
    lastIndex = FENCE.lastIndex;
    match = FENCE.exec(text);
  }
  if (lastIndex < text.length) {
    segments.push({ type: "text", content: text.slice(lastIndex) });
  }
  return segments.length > 0 ? segments : [{ type: "text", content: text }];
}

export function formatTokens(value: number): string {
  if (!value) return "0";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

export type SessionGroup = {
  key: string;
  label: string;
  sessions: import("@/lib/invoke").ChatSession[];
};

function dayNumber(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
}

export function groupSessionsByDay(
  sessions: import("@/lib/invoke").ChatSession[],
  now = new Date(),
): SessionGroup[] {
  const pinned = sessions.filter((s) => s.pinned);
  const rest = sessions.filter((s) => !s.pinned);
  const groups: SessionGroup[] = [];
  if (pinned.length > 0) groups.push({ key: "pinned", label: "Dipin", sessions: pinned });

  const today = dayNumber(now);
  const buckets = new Map<string, SessionGroup>();
  for (const session of rest) {
    const date = new Date(session.updatedAt || session.createdAt);
    const diffDays = Math.round((today - dayNumber(date)) / 86_400_000);
    let key: string;
    let label: string;
    if (diffDays <= 0) {
      key = "today";
      label = "Hari ini";
    } else if (diffDays === 1) {
      key = "yesterday";
      label = "Kemarin";
    } else if (diffDays <= 30) {
      key = date.toISOString().slice(0, 10);
      label = date.toLocaleDateString("id-ID", {
        weekday: "short",
        day: "2-digit",
        month: "short",
      });
    } else {
      key = "older";
      label = "Lebih lama";
    }
    const group = buckets.get(key) ?? { key, label, sessions: [] };
    group.sessions.push(session);
    buckets.set(key, group);
  }
  const ordered = [...buckets.values()].sort((a, b) => {
    if (a.key === "older") return 1;
    if (b.key === "older") return -1;
    return (b.sessions[0]?.updatedAt ?? 0) - (a.sessions[0]?.updatedAt ?? 0);
  });
  return [...groups, ...ordered];
}

export function diffToText(data: unknown): string {
  if (data === null || data === undefined) return "";
  if (Array.isArray(data)) {
    return data
      .map((item) => {
        if (item && typeof item === "object" && "patch" in item) {
          const record = item as Record<string, unknown>;
          return `# ${String(record.path ?? record.file ?? "")}\n${String(record.patch ?? "")}`;
        }
        return JSON.stringify(item, null, 2);
      })
      .join("\n\n");
  }
  return JSON.stringify(data, null, 2);
}

export function diffFileCount(data: unknown): number {
  return Array.isArray(data) ? data.length : data ? 1 : 0;
}

export function toolSummary(input: string | null): string | null {
  if (!input) return null;
  try {
    const parsed = JSON.parse(input) as Record<string, unknown>;
    const code = parsed.code ?? parsed.command ?? parsed.path;
    if (typeof code === "string") {
      const first = code.split("\n").find((line) => line.trim() !== "");
      return first ? first.trim().slice(0, 60) : null;
    }
  } catch {
    return input.split("\n")[0]?.slice(0, 60) ?? null;
  }
  return null;
}

export function formatDuration(ms: number | null): string {
  if (ms === null || ms < 0) return "";
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const minutes = Math.floor(ms / 60_000);
  const seconds = Math.round((ms % 60_000) / 1000);
  return `${minutes}m ${seconds}s`;
}

export function extractPatchedFiles(text: string | null): string[] {
  if (!text) return [];
  const files = new Set<string>();
  const patterns = [
    /\b(?:Patched|Updated|Created|Deleted|Wrote)\s+([A-Za-z0-9_./\\-]+\.[A-Za-z0-9]+)/g,
    /diff --git a\/(\S+)/g,
    /(?:Update|Add|Delete) File:\s*(\S+)/g,
  ];
  for (const pattern of patterns) {
    let match = pattern.exec(text);
    while (match) {
      files.add(match[1]);
      match = pattern.exec(text);
    }
  }
  return [...files];
}

export function buildChatMarkdown(
  messages: import("@/lib/invoke").ChatMessage[],
  title: string,
): string {
  const lines: string[] = [`# ${title}`, ""];
  for (const message of messages) {
    lines.push(message.role === "user" ? "## Kamu" : "## Assistant", "");
    for (const part of message.parts) {
      if (part.kind === "text" && part.text) lines.push(part.text, "");
      else if (part.kind === "reasoning" && part.text) {
        lines.push("> **Thought**", ...part.text.split("\n").map((line) => `> ${line}`), "");
      } else if (part.kind === "tool") {
        lines.push(
          `\`\`\`tool ${part.name ?? "tool"} ${part.status ?? ""}`.trim(),
          part.input ?? "",
          "---",
          part.output ?? "",
          "```",
          "",
        );
      } else if (part.kind === "patch") {
        lines.push(
          `**Patched ${part.text ?? ""}**`,
          "```diff",
          ...(part.input ?? "").split("\n").map((line) => `- ${line}`),
          ...(part.output ?? "").split("\n").map((line) => `+ ${line}`),
          "```",
          "",
        );
      }
    }
  }
  return lines.join("\n");
}

export type DiffRow = {
  left: string | null;
  right: string | null;
  kind: "equal" | "changed" | "removed" | "added";
};

export function diffRows(oldText: string, newText: string): DiffRow[] {
  const a = oldText.split("\n").slice(0, 300);
  const b = newText.split("\n").slice(0, 300);
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  type Op = { type: "equal" | "removed" | "added"; line: string };
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push({ type: "equal", line: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: "removed", line: a[i] });
      i += 1;
    } else {
      ops.push({ type: "added", line: b[j] });
      j += 1;
    }
  }
  while (i < n) {
    ops.push({ type: "removed", line: a[i] });
    i += 1;
  }
  while (j < m) {
    ops.push({ type: "added", line: b[j] });
    j += 1;
  }

  const rows: DiffRow[] = [];
  let removed: string[] = [];
  let added: string[] = [];
  const flush = () => {
    const count = Math.max(removed.length, added.length);
    for (let k = 0; k < count; k += 1) {
      const left = removed[k] ?? null;
      const right = added[k] ?? null;
      rows.push({
        left,
        right,
        kind: left !== null && right !== null ? "changed" : left !== null ? "removed" : "added",
      });
    }
    removed = [];
    added = [];
  };
  for (const op of ops) {
    if (op.type === "removed") removed.push(op.line);
    else if (op.type === "added") added.push(op.line);
    else {
      flush();
      rows.push({ left: op.line, right: op.line, kind: "equal" });
    }
  }
  flush();
  return rows;
}

export function formatModelLabel(provider: string | null, id: string | null): string {
  if (!id) return "";
  let base = id;
  let free = false;
  if (base.endsWith(":free")) {
    free = true;
    base = base.slice(0, -5);
  }
  const names: Record<string, string> = {
    deepseek: "DeepSeek",
    gpt: "GPT",
    glm: "GLM",
    qwen: "Qwen",
    claude: "Claude",
    llama: "Llama",
    mistral: "Mistral",
    gemini: "Gemini",
  };
  const pretty = base
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => names[part.toLowerCase()] ?? part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
  const providerLabel = provider === "tokenharbor" ? "TH" : provider ? provider.toUpperCase() : "";
  return `${providerLabel ? `${providerLabel}-` : ""}${pretty}${free ? " (Free)" : ""}`;
}

export function formatRate(tokens: number, durationMs: number | null): string {
  if (!durationMs || durationMs <= 0 || tokens <= 0) return "";
  const rate = tokens / (durationMs / 1000);
  return `${rate.toFixed(1)} tok/s`;
}
