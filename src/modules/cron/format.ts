import type { CronTask, CronTrigger } from "@/lib/invoke";

export function intervalLabel(interval: string | null): string {
  if (!interval) return "";
  const match = interval.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
  if (!match) return interval;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} jam`);
  if (minutes > 0) parts.push(`${minutes} mnt`);
  if (seconds > 0 && hours === 0 && minutes === 0) parts.push(`${seconds} dtk`);
  return parts.join(" ") || interval;
}

const TRIGGER_LABEL: Record<string, string> = {
  MSFT_TaskTimeTrigger: "Terjadwal",
  MSFT_TaskDailyTrigger: "Harian",
  MSFT_TaskWeeklyTrigger: "Mingguan",
  MSFT_TaskLogonTrigger: "Saat login",
  MSFT_TaskBootTrigger: "Saat boot",
  MSFT_TaskRegistrationTrigger: "Saat registrasi",
  MSFT_TaskIdleTrigger: "Saat idle",
  MSFT_TaskEventTrigger: "Event",
};

export function triggerSummary(triggers: CronTrigger[]): string {
  if (triggers.length === 0) return "Tidak ada trigger";
  return triggers
    .map((trigger) => {
      const base = TRIGGER_LABEL[trigger.kind ?? ""] ?? trigger.kind ?? "Trigger";
      const every = intervalLabel(trigger.interval);
      const disabled = trigger.enabled === false ? " (nonaktif)" : "";
      return every ? `${base} · tiap ${every}${disabled}` : `${base}${disabled}`;
    })
    .join(" ; ");
}

export function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.getFullYear() < 2000) return "—";
  return date.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function countdownLabel(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date.getFullYear() < 2000) return "";
  const diff = date.getTime() - Date.now();
  if (diff <= 0) return "sekarang";
  const minutes = Math.ceil(diff / 60000);
  if (minutes < 60) return `${minutes} mnt lagi`;
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (hours < 24) return rem > 0 ? `${hours} jam ${rem} mnt lagi` : `${hours} jam lagi`;
  return `${Math.floor(hours / 24)} hari lagi`;
}

export function resultInfo(result: number | null): {
  label: string;
  ok: boolean;
  warning: boolean;
} {
  if (result === null) return { label: "—", ok: true, warning: false };
  if (result === 0) return { label: "sukses", ok: true, warning: false };
  if (result === 267009) return { label: "sedang berjalan", ok: true, warning: false };
  if (result === 267011) return { label: "belum pernah jalan", ok: true, warning: false };
  if (result === 267014) return { label: "dihentikan", ok: false, warning: true };
  if (result === 267008) return { label: "siap", ok: true, warning: false };
  const hex = (result >>> 0).toString(16).toUpperCase();
  return { label: `gagal (0x${hex})`, ok: false, warning: false };
}

export function isFailed(task: CronTask): boolean {
  const info = resultInfo(task.lastTaskResult);
  return task.state !== "Running" && !info.ok && !info.warning;
}

export function humanStatus(status: string): string {
  const key = status.trim().toLowerCase();
  if (["ok", "success", "done", "selesai"].includes(key)) return "Berhasil";
  if (["fail", "failed", "error", "gagal"].includes(key)) return "Gagal";
  if (["skip", "skipped", "lewati"].includes(key)) return "Dilewati";
  if (["wait", "waiting", "tunggu"].includes(key)) return "Menunggu";
  if (["start", "started", "run", "running"].includes(key)) return "Berjalan";
  if (["warn", "warning"].includes(key)) return "Peringatan";
  return status || "Info";
}

const SOURCE_LABELS: Record<string, string> = {
  cron: "Cron",
  "night-apply": "OCI night-apply",
  "oci-night-apply": "OCI night-apply",
  "opencode-hop-guard": "Guard hop",
  "opencode-hop-farm-runner": "Farm runner",
  "opencode-hop-keykeeper": "Keykeeper",
  "farm-runner": "Farm runner",
};

export function humanSource(source: string): string {
  const key = source.trim().toLowerCase();
  return SOURCE_LABELS[key] ?? source.trim();
}

export function humanizeCronMessage(message: string): string {
  const text = message.trim();
  const ingest = text.match(/INGEST \+(\d+) -> pool total thk=(\d+)/i);
  if (ingest) return `${ingest[1]} key baru masuk pool (total ${ingest[2]})`;
  const restarted = text.match(/restarted runner/i);
  if (restarted) return "Runner farm dijalankan ulang";
  if (/apply|stack/i.test(text) && /fail|error|gagal/i.test(text)) return `Apply OCI gagal: ${text}`;
  if (/out of host capacity/i.test(text)) return "VM belum dapat kapasitas (out of host capacity) — akan coba lagi";
  if (/instance .*running/i.test(text)) return "Instance OCI sudah berjalan";
  if (/rate limit/i.test(text)) return `Kena rate limit: ${text}`;
  if (/skip/i.test(text)) return `Dilewati: ${text}`;
  return text;
}

export function stateLabel(state: string): string {
  switch (state) {
    case "Running":
      return "berjalan";
    case "Ready":
      return "siap";
    case "Disabled":
      return "nonaktif";
    case "Queued":
      return "antre";
    default:
      return state.toLowerCase();
  }
}
