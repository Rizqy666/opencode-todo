const STATUS_LABELS: Record<string, string> = {
  connected: "terhubung",
  disconnected: "terputus",
  connecting: "menghubungkan",
  failed: "gagal",
  error: "gagal",
  disabled: "nonaktif",
  active: "aktif",
  inactive: "nonaktif",
  running: "berjalan",
  pass: "lulus",
  passed: "lulus",
  fail: "gagal",
  failed_audit: "gagal",
  warn: "peringatan",
  warning: "peringatan",
  pending: "menunggu",
  unknown: "tidak diketahui",
};

export function statusLabel(status: string): string {
  const key = status.trim().toLowerCase();
  return STATUS_LABELS[key] ?? status;
}

export function isBadStatus(status: string): boolean {
  const key = status.trim().toLowerCase();
  return key === "fail" || key === "failed" || key === "error" || key === "gagal";
}
