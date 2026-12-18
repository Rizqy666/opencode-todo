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
