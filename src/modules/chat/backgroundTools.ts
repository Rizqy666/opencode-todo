export type BackgroundBreakdown = {
  scripts: number;
  shells: number;
  sessions: number;
};

type ToolPartLike = {
  kind: string;
  status: string | null;
  name: string | null;
};

export function classifyTool(name: string | null | undefined): "script" | "shell" | "other" {
  const normalized = (name ?? "").trim().toLowerCase();
  if (["execute", "script", "codemode", "run_script"].includes(normalized)) return "script";
  if (["shell", "bash", "terminal", "pty", "powershell"].includes(normalized)) return "shell";
  return "other";
}

export function countActiveTools(parts: ToolPartLike[]): { scripts: number; shells: number } {
  let scripts = 0;
  let shells = 0;
  for (const part of parts) {
    if (part.kind !== "tool") continue;
    if (part.status !== "running" && part.status !== "pending") continue;
    const kind = classifyTool(part.name);
    if (kind === "script") scripts += 1;
    else if (kind === "shell") shells += 1;
  }
  return { scripts, shells };
}

export function backgroundTotal(breakdown: BackgroundBreakdown): number {
  return breakdown.scripts + breakdown.shells + breakdown.sessions;
}
