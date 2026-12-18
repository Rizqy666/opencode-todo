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
