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
    re: /slot\d+ start pid=(\d+)/i,
    tone: "info",
    title: "Runner memulai worker farm",
    hint: (m) => `PID ${m[1]}`,
  },
  {
    re: /slot\d+ exit code=(-?\d+) after (\d+)s/i,
    tone: "info",
    title: "Worker farm selesai",
    hint: (m) => `kode ${m[1]} · ${m[2]} detik`,
  },
  {
    re: /INGEST \+(\d+) -> pool total thk=(\d+)/i,
    tone: "ok",
    title: (m) => `${m[1]} key baru masuk pool`,
    hint: (m) => `total key TH sekarang ${m[2]}`,
  },
  {
    re: /import credentials=(\d+) harvested=(\d+) new=(\d+) added=(\d+)/i,
    tone: "ok",
    title: "Key baru diimpor ke kredensial hop",
    hint: (m) => `${m[3]} baru · ${m[4]} ditambahkan · total kredensial ${m[1]}`,
  },
  {
    re: /INBOX (\S+) via (\S+)/i,
    tone: "info",
    title: "Inbox verifikasi siap",
    hint: (m) => `layanan ${m[2]}`,
  },
  {
    re: /TRY (\d+) email=(\S+)/i,
    tone: "info",
    title: (m) => `Percobaan daftar ke-${m[1]}`,
    hint: "Menyiapkan akun TokenHarbor baru",
  },
  {
    re: /signup ok ->/i,
    tone: "ok",
    title: "Pendaftaran TokenHarbor berhasil",
  },
  {
    re: /verification e-mail requested/i,
    tone: "info",
    title: "Meminta email verifikasi",
  },
  {
    re: /verified ->/i,
    tone: "ok",
    title: "Email berhasil diverifikasi",
  },
  {
    re: /SAVED .*\|thk_live_/i,
    tone: "ok",
    title: "API key baru tersimpan",
    hint: "Key sudah tercatat di file harvest (disamarkan)",
  },
  {
    re: /free_routes_on_key=(\d+)/i,
    tone: "ok",
    title: "Key siap dipakai",
    hint: (m) => `${m[1]} rute gratis tersedia`,
  },
  {
    re: /PROGRESS (\d+)\/(\d+)/i,
    tone: "info",
    title: (m) => `Progres farm ${m[1]} dari ${m[2]} akun`,
  },
  {
    re: /DONE (\d+) account/i,
    tone: "ok",
    title: (m) => `Selesai: ${m[1]} akun diproses`,
  },
  {
    re: /inbox provider .*rate limited|inbox provider .*unavailable/i,
    tone: "warn",
    title: "Layanan email sibuk / rate limit",
    hint: "Farm akan mencoba provider lain",
  },
  {
    re: /signup rejected:.*throwaway/i,
    tone: "warn",
    title: "Ditolak: domain email dianggap sementara",
    hint: "Ganti domain atau pakai mode CooperEmail",
  },
  {
    re: /verification email never arrived/i,
    tone: "warn",
    title: "Email verifikasi tidak masuk",
    hint: "Alamat email dilewati",
  },
  {
    re: /warp.*hopping|warp.*rotated|warp.*registered/i,
    tone: "info",
    title: "Mengganti jalur jaringan WARP",
    hint: "Mencari alamat IP baru untuk pendaftaran",
  },
  {
    re: /capped|Too many sign-ups|another account from this network/i,
    tone: "warn",
    title: "Kena batas pendaftaran jaringan",
    hint: "Farm akan memutar jaringan lalu mencoba lagi",
  },
  {
    re: /model=(\S+)\s+raw=\S+\s+status=(\d+)\s+OK\s+latency_ms=(\d+)/i,
    tone: "ok",
    title: (m) => `Model ${m[1]} berhasil (${m[2]} OK)`,
    hint: (m) => `respon ${m[3]} ms`,
  },
  {
    re: /model=(\S+)\s+raw=\S+\s+status=(\d+)\s+ERROR\s+latency_ms=(\d+)\s+error="(.*)"/i,
    tone: "error",
    title: (m) => `Model ${m[1]} gagal (${m[2]})`,
    hint: (m) => `${m[3]} ms - ${m[4]}`,
  },
  {
    re: /rate_limit_exceeded|Rate limit reached/i,
    tone: "warn",
    title: "Kena batas permintaan (rate limit)",
    hint: "Tunggu sebentar sebelum mencoba lagi",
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
    re: /evt-farm-round/i,
    tone: "info",
    title: "Putaran farm Gretong baru",
  },
  {
    re: /evt-farm-mail-cooled/i,
    tone: "warn",
    title: "Inbox Gretong didinginkan sementara",
  },
  {
    re: /evt-farm-mail-exhausted/i,
    tone: "warn",
    title: "Inbox Gretong habis untuk sementara",
  },
  {
    re: /evt-farm-mail-hop/i,
    tone: "info",
    title: "Farm Gretong pindah jalur email",
  },
  {
    re: /evt-farm-domain-skip/i,
    tone: "warn",
    title: "Domain email dilewati",
  },
  {
    re: /evt-farm-hop-refused/i,
    tone: "warn",
    title: "Jalur jaringan Gretong ditolak",
  },
  {
    re: /evt-port|evt-catalog|evt-config|evt-pool/i,
    tone: "muted",
    title: "Diagnostik layanan Gretong",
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
  if (source === "farm") return "Log farm TokenHarbor: pembuatan email, pendaftaran akun, dan penyimpanan key.";
  if (source === "app") return "Log aplikasi opencode-todo sendiri.";
  return "Log aktivitas.";
}