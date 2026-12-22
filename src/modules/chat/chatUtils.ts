import {
  modeFromAdvanced,
  NEW_SESSION_MODE_KEY,
  parseAgentMode,
  sessionModeKey,
  type AgentMode,
} from "@/lib/agent-mode";
import type { ChatMessage, Workshop } from "@/lib/invoke";

export const RESUME_WINDOW_MS = 30 * 60 * 1000;
export const POLL_MS = 8000;
export const LAST_SESSION_KEY = "opencode-todo.chat.lastSession";

export function mergeLatest(prev: ChatMessage[], latest: ChatMessage[]): ChatMessage[] {
  if (latest.length === 0) return latest;
  const latestIds = new Set(latest.map((message) => message.id));
  const older = prev.filter((message) => !latestIds.has(message.id));
  if (older.length === 0) return latest;
  return [...older, ...latest];
}

export function messageText(message: ChatMessage): string {
  return (message.parts ?? [])
    .map((part) => part.text ?? "")
    .filter(Boolean)
    .join("\n\n")
    .trim();
}

export function lastAssistantSummary(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role !== "assistant") continue;
    const text = (messages[i].parts ?? [])
      .filter((part) => part.kind === "text" && part.text)
      .map((part) => part.text)
      .join("\n")
      .trim();
    if (text) return text;
  }
  return "";
}

export function resolveChatMode(
  activeId: string | null,
  activeWorkshop: Workshop | undefined,
  defaultMode: string,
): AgentMode {
  if (activeWorkshop) return modeFromAdvanced(activeWorkshop.advanced);
  const stored = activeId ? localStorage.getItem(sessionModeKey(activeId)) : null;
  return parseAgentMode(stored ?? localStorage.getItem(NEW_SESSION_MODE_KEY) ?? defaultMode);
}
