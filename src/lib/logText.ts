export type ParsedLine = {
  time: string;
  level: string;
  message: string;
  details: string;
  raw: string;
};

export type LogTone = "error" | "warn" | "ok" | "info" | "muted";

export type ExplainedLine = ParsedLine & {
  title: string;
  hint: string;
  tone: LogTone;
};

export const LEVEL_LABELS: Record<string, string> = {
  ERROR: "Kesalahan",
  FATAL: "Fatal",
  WARN: "Peringatan",
  WARNING: "Peringatan",
  INFO: "Info",
  DEBUG: "Debug",
  TRACE: "Trace",
};

export function parseLogLine(raw: string): ParsedLine {
  let time = "";
  let level = "";
  let message: string;
  let rest = raw;
  const tsMatch = raw.match(/(?:timestamp=|\[)(\d{4}-\d{2}-\d{2}T[\d:.]+Z)/);
  if (tsMatch) {
    const stamp = new Date(tsMatch[1]);
    time = Number.isNaN(stamp.getTime())
      ? tsMatch[1].slice(11, 19)
      : stamp.toLocaleTimeString("id-ID", { hour12: false });
    rest = raw.replace(tsMatch[0], "").replace(/^[\s\]]+/, "");
  }
  const levelMatch = rest.match(/\blevel=(\w+)/i);
  if (levelMatch) {
    level = levelMatch[1].toUpperCase();
    rest = rest.replace(levelMatch[0], "").trim();
  } else {
    const fallback = rest.match(/\b(ERROR|WARN|WARNING|INFO|DEBUG|FATAL|TRACE)\b/i);
    if (fallback) level = fallback[1].toUpperCase();
  }
  const msgMatch = rest.match(/message="([^"]*)"/) ?? rest.match(/message=(\S+)/);
  if (msgMatch) {
    message = msgMatch[1];
    rest = rest.replace(msgMatch[0], "").trim();
  } else {
    message = rest;
    rest = "";
  }
  const details = rest
    .replace(/\s+/g, " ")
    .replace(/=(?=\S)/g, ": ")
    .trim();
  return { time, level, message: message || raw, details, raw };
}

type Rule = {
  re: RegExp;
  tone: LogTone;
  title: string | ((m: RegExpMatchArray) => string);
  hint?: string | ((m: RegExpMatchArray) => string);
};

const RULES: Rule[] = [
  {
    re: /^gretong: started on port (\d+), farming on/i,
    tone: "ok",
    title: "Gretong mulai jalan",
    hint: (m) => `port ${m[1]} · farming aktif`,
  },
  {
    re: /evt-farm-failed class=(\S+) reason=(.*)/i,
    tone: "error",
    title: "Farm Gretong gagal",
    hint: (m) => `alasan: ${m[2]}`,
  },
  {
    re: /evt-farm-limit wait_s=(\d+) reason=(.*)/i,
    tone: "warn",
    title: "Farm Gretong menunggu",
    hint: (m) => `tunggu ${m[1]} detik · ${m[2]}`,
  },
  {
    re: /evt-farm-rotate/i,
    tone: "info",
    title: "Gretong rotasi exit route",
  },
  {
    re: /evt-farm-hop/i,
    tone: "info",
    title: "Gretong pindah route",
  },
  {
    re: /evt-farm-burn/i,
    tone: "warn",
    title: "Route Gretong ditandai burn",
  },
  {
    re: /evt-farm-domain-skip/i,
    tone: "warn",
    title: "Domain email dilewati",
  },
  {
    re: /evt-farm-network-skip/i,
    tone: "warn",
    title: "Network dilewati",
  },
  {
    re: /evt-farm-probe-skip/i,
    tone: "warn",
    title: "Probe akun dilewati",
  },
  {
    re: /evt-farm-round/i,
    tone: "info",
    title: "Putaran farm Gretong baru",
  },
  {
    re: /evt-farm-mail-cooled|evt-farm-mail-exhausted/i,
    tone: "warn",
    title: "Inbox Gretong menunggu",
  },
  {
    re: /evt-farm-mail-hop/i,
    tone: "info",
    title: "Farm Gretong pindah jalur email",
  },
  {
    re: /evt-port|evt-catalog|evt-config|evt-pool/i,
    tone: "muted",
    title: "Diagnostik layanan Gretong",
  },
  {
    re: /rate_limit_exceeded|Rate limit reached/i,
    tone: "warn",
    title: "Kena batas permintaan (rate limit)",
    hint: "Tunggu sebentar sebelum mencoba lagi",
  },
  {
    re: /Failed to drain Session/i,
    tone: "error",
    title: "Sesi gagal diproses",
    hint: "Biasanya karena kuota akun habis atau rate limit",
  },
  {
    re: /Free allowance isn't available/i,
    tone: "warn",
    title: "Kuota gratis akun habis",
    hint: "Plugin rotasi akan pindah ke key lain",
  },
  {
    re: /429|Too Many Requests/i,
    tone: "warn",
    title: "Batas permintaan tercapai",
  },
];

function toneFromLevel(level: string): LogTone {
  if (["ERROR", "FATAL"].includes(level)) return "error";
  if (["WARN", "WARNING"].includes(level)) return "warn";
  if (level === "INFO") return "info";
  return "muted";
}

export function explainLine(raw: string): ExplainedLine {
  const parsed = parseLogLine(raw);
  const body = parsed.message || raw;
  for (const rule of RULES) {
    const match = body.match(rule.re);
    if (!match) continue;
    const title = typeof rule.title === "function" ? rule.title(match) : rule.title;
    const hint = typeof rule.hint === "function" ? rule.hint(match) : (rule.hint ?? "");
    return { ...parsed, title, hint, tone: rule.tone };
  }
  if (/^== .* ==$/.test(raw.trim())) {
    return { ...parsed, title: raw.trim().replace(/^==\s*|\s*==$/g, ""), hint: "Bagian log", tone: "muted" };
  }
  return {
    ...parsed,
    title: parsed.message || raw,
    hint: parsed.details,
    tone: toneFromLevel(parsed.level),
  };
}

export function summarizeLogLines(lines: string[]) {
  const summary = { total: lines.length, error: 0, warn: 0, ok: 0, info: 0, muted: 0 };
  for (const line of lines) {
    const item = explainLine(line);
    summary[item.tone] += 1;
  }
  return summary;
}

export function sourceDescription(source: string): string {
  if (source === "hop") return "Log layanan hop (OpenCode): aktivitas sesi, model, dan rotasi key.";
  if (source === "gretong") return "Log Gretong (serve.out): event farm, rotasi route, dan diagnostik.";
  if (source === "app") return "Log aplikasi opencode-todo sendiri.";
  return "Log aktivitas.";
}