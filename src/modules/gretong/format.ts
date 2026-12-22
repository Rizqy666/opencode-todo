export function formatBytes(value: number): string {
  if (value <= 0) return "-";
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${value} B`;
}

export function formatStamp(value: number | null): string {
  if (!value) return "-";
  return new Date(value).toLocaleString("id-ID");
}

export function formatLogStamp(value: number | null): string {
  if (!value) return "belum ada log";
  return new Date(value).toLocaleTimeString("id-ID");
}