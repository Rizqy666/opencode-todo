export type ParsedLine = {
  time: string;
  level: string;
  message: string;
  details: string;
  raw: string;
};

export function parseLine(raw: string): ParsedLine {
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
