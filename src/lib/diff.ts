export type DiffLineKind = "add" | "del" | "hunk" | "meta" | "context";

export type DiffLine = {
  kind: DiffLineKind;
  sign: "+" | "-" | " " | "";
  oldNo: number | null;
  newNo: number | null;
  text: string;
};

const META_PREFIXES = [
  "diff --git ",
  "index ",
  "--- ",
  "+++ ",
  "new file mode",
  "deleted file mode",
  "old mode",
  "new mode",
  "similarity index",
  "rename ",
  "copy ",
  "# ",
];

export function parseUnifiedDiff(text: string): DiffLine[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  if (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  const out: DiffLine[] = [];
  let oldNo: number | null = null;
  let newNo: number | null = null;
  for (const raw of lines) {
    const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(raw);
    if (hunk) {
      oldNo = Number(hunk[1]);
      newNo = Number(hunk[2]);
      out.push({ kind: "hunk", sign: "", oldNo: null, newNo: null, text: raw });
      continue;
    }
    if (META_PREFIXES.some((prefix) => raw.startsWith(prefix))) {
      out.push({ kind: "meta", sign: "", oldNo: null, newNo: null, text: raw });
      continue;
    }
    if (raw.startsWith("+")) {
      out.push({ kind: "add", sign: "+", oldNo: null, newNo, text: raw.slice(1) });
      if (newNo !== null) newNo += 1;
      continue;
    }
    if (raw.startsWith("-")) {
      out.push({ kind: "del", sign: "-", oldNo, newNo: null, text: raw.slice(1) });
      if (oldNo !== null) oldNo += 1;
      continue;
    }
    if (raw.startsWith("\\")) {
      out.push({ kind: "meta", sign: "", oldNo: null, newNo: null, text: raw });
      continue;
    }
    const body = raw.startsWith(" ") ? raw.slice(1) : raw;
    out.push({ kind: "context", sign: " ", oldNo, newNo, text: body });
    if (oldNo !== null) oldNo += 1;
    if (newNo !== null) newNo += 1;
  }
  return out;
}

export function diffStats(text: string): { added: number; removed: number } {
  let added = 0;
  let removed = 0;
  for (const line of parseUnifiedDiff(text)) {
    if (line.kind === "add") added += 1;
    else if (line.kind === "del") removed += 1;
  }
  return { added, removed };
}
