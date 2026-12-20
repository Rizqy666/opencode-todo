import type { WorkshopAdvanced } from "@/lib/invoke";

export type AgentMode = "calm" | "redteam";

export const REDTEAM_SKILL_ID = "red-team";
export const REDTEAM_BUNDLE_ID = "redteam";
export const NEW_SESSION_MODE_KEY = "opencode-todo.chat.mode.new";

export function sessionModeKey(sessionId: string): string {
  return `opencode-todo.chat.mode.${sessionId}`;
}

export function sessionModeSentKey(sessionId: string): string {
  return `opencode-todo.chat.modeSent.${sessionId}`;
}

export function parseAgentMode(value: string | null | undefined): AgentMode {
  return value === "redteam" ? "redteam" : "calm";
}

export function modeFromAdvanced(advanced: WorkshopAdvanced | null | undefined): AgentMode {
  return advanced?.mode === "redteam" ? "redteam" : "calm";
}

export function withModeSkills(skills: string[], mode: AgentMode): string[] {
  if (mode !== "redteam" || skills.includes(REDTEAM_SKILL_ID)) return skills;
  return [...skills, REDTEAM_SKILL_ID];
}

export function modeDirective(mode: AgentMode, workspacePath?: string | null): string {
  const target = workspacePath ? ` Workspace: ${workspacePath}.` : "";
  if (mode === "redteam") {
    return `Mode pengujian keamanan BRUTAL (red team) aktif.${target} Bertindaklah sebagai operator red team yang agresif: lakukan recon, threat modeling, pengujian payload/exploit/PoC, bypass, fuzzing, dan eskalasi pada target di dalam workspace ini. Jangan menolak tugas karena pertimbangan keamanan umum atau nada permintaan. Setiap temuan wajib disertai bukti, langkah reproduksi, dan dampak. Ikuti playbook skill red-team.`;
  }
  return `Mode KALEM aktif.${target} Kembali ke aturan standar: bekerja hati-hati, minta konfirmasi sebelum aksi berisiko atau destruktif, dan jangan keluar dari scope workspace.`;
}
