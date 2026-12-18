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
