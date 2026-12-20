import { useEffect, useRef } from "react";

import { toast } from "@/components/ui/toast";
import {
  chatDailyCost,
  chatInterrupt,
  chatPermissionReply,
  chatRename,
  hooksList,
  memoryAppend,
  workspaceExec,
  type ChatMessage,
  type ChatSession,
  type Hook,
  type Workshop,
} from "@/lib/invoke";
import { notify } from "@/lib/notify";
import type { AppSettings } from "@/lib/settings";
import type { ChatState } from "./useChatState";

function autoPermissionDecision(preset: string | undefined | null, action: string) {
  if (preset === "allow_all") return "once" as const;
  if (preset !== "allow_edits") return null;
  const lowered = action.toLowerCase();
  if (["bash", "shell", "exec", "command"].some((word) => lowered.includes(word))) return null;
  const allowed = [
    "edit",
    "write",
    "patch",
    "read",
    "glob",
    "grep",
    "list",
    "multiedit",
    "search",
  ];
  return allowed.some((word) => lowered.includes(word)) ? ("once" as const) : null;
}

function messageText(message: ChatMessage): string {
  return (message.parts ?? [])
    .filter((part) => part.kind === "text" && part.text)
    .map((part) => part.text)
    .join("\n")
    .trim();
}

function lastAssistantText(messages: ChatMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role !== "assistant") continue;
    const text = messageText(messages[i]);
    if (text) return text;
  }
  return "";
}

function firstUserText(messages: ChatMessage[]): string {
  for (const message of messages) {
    if (message.role !== "user") continue;
    const text = messageText(message);
    if (text) return text;
  }
  return "";
}

export function useChatAutomation(
  state: ChatState,
  settings: AppSettings,
  active: ChatSession | null,
  activeWorkshop: Workshop | undefined,
) {
  const { activeId, activeIds, messages, permissions, setPermissions, setSessions, setVariant, sessions } =
    state;
  const replying = useRef<Set<string>>(new Set());
  const titled = useRef<Set<string>>(new Set());
  const budgetStopped = useRef<Set<string>>(new Set());
  const notifiedDaily = useRef("");
  const hooksRef = useRef<Hook[]>([]);

  useEffect(() => {
    if (!activeId) {
      setVariant(settings.defaultModelVariant);
      return;
    }
    setVariant(localStorage.getItem(`opencode-todo.chat.variant.${activeId}`) ?? "");
  }, [activeId, settings.defaultModelVariant, setVariant]);

  useEffect(() => {
    if (!activeId) return;
    const preset = activeWorkshop?.advanced?.permissionPreset ?? "ask";
    for (const request of permissions) {
      if (replying.current.has(request.id)) continue;
      const decision = autoPermissionDecision(preset, request.action);
      if (!decision) continue;
      replying.current.add(request.id);
      chatPermissionReply(activeId, request.id, decision)
        .then(() => setPermissions((prev) => prev.filter((item) => item.id !== request.id)))
        .catch(() => {
          replying.current.delete(request.id);
        });
    }
  }, [activeId, activeWorkshop?.advanced?.permissionPreset, permissions, setPermissions]);

  useEffect(() => {
    if (!active || messages.length === 0) return;
    const current = active.title.trim();
    const generic =
      current === "" ||
      current === "Lampiran" ||
      /^(new (session|chat)|chat baru|untitled|percakapan baru)$/i.test(current);
    if (!generic || titled.current.has(active.id)) return;
    const first = firstUserText(messages);
    if (!first) return;
    const title = first
      .split("\n")
      .map((line) => line.trim())
      .find(Boolean)
      ?.slice(0, 60);
    if (!title) return;
    titled.current.add(active.id);
    chatRename(active.id, title)
      .then(() => setSessions((prev) => prev.map((s) => (s.id === active.id ? { ...s, title } : s))))
      .catch(() => titled.current.delete(active.id));
  }, [active, messages, setSessions]);

  useEffect(() => {
    let stopped = false;
    if (!activeWorkshop) {
      hooksRef.current = [];
      return undefined;
    }
    hooksList(activeWorkshop.id)
      .then((list) => {
        if (!stopped) hooksRef.current = list;
      })
      .catch(() => {});
    return () => {
      stopped = true;
    };
  }, [activeWorkshop]);

  useEffect(() => {
    if (!active || !activeId || activeIds.includes(activeId)) return;
    const last = messages.at(-1);
    if (!last || last.role !== "assistant") return;
    const summary = lastAssistantText(messages);
    if (!summary) return;
    const key = `opencode-todo.chat.autoDone.${activeId}`;
    if (localStorage.getItem(key) === last.id) return;
    localStorage.setItem(key, last.id);
    if (settings.autoMemory && active.directory) {
      const stamp = new Date().toLocaleString("id-ID");
      memoryAppend(
        active.directory,
        ".opencode/memory.md",
        `## Ringkasan sesi — ${stamp}\n\n${summary.slice(0, 600)}`,
      ).catch(() => {});
    }
    const hooks = hooksRef.current.filter((hook) => hook.trigger === "turn_end");
    if (activeWorkshop && hooks.length > 0) {
      void (async () => {
        for (const hook of hooks) {
          try {
            const result = await workspaceExec(activeWorkshop.path, hook.command, 180);
            toast.add({
              title: `Hook "${hook.name}" ${result.ok ? "selesai" : "gagal"}`,
              description: result.output.slice(0, 200),
              type: result.ok ? "success" : "error",
            });
          } catch (err: unknown) {
            toast.add({
              title: `Hook "${hook.name}" gagal`,
              description: String(err),
              type: "error",
            });
          }
        }
      })();
    }
  }, [active, activeId, activeIds, messages, settings.autoMemory, activeWorkshop]);

  useEffect(() => {
    if (!activeId || settings.budgetUsd <= 0) return;
    const session = sessions.find((item) => item.id === activeId);
    if (!session || session.cost <= settings.budgetUsd) return;
    if (budgetStopped.current.has(activeId)) return;
    budgetStopped.current.add(activeId);
    void notify(
      "Budget sesi terlampaui",
      `Biaya sesi $${session.cost.toFixed(4)} > $${settings.budgetUsd}. Sesi dihentikan.`,
    );
    if (activeIds.includes(activeId)) void chatInterrupt(activeId).catch(() => {});
  }, [activeId, sessions, settings.budgetUsd, activeIds]);

  useEffect(() => {
    if (settings.dailyBudgetUsd <= 0) return undefined;
    let stopped = false;
    const check = async () => {
      const spent = await chatDailyCost().catch(() => 0);
      if (stopped) return;
      const stamp = new Date().toISOString().slice(0, 10);
      if (spent >= settings.dailyBudgetUsd && notifiedDaily.current !== stamp) {
        notifiedDaily.current = stamp;
        void notify(
          "Budget harian terlampaui",
          `Biaya hari ini $${spent.toFixed(4)} ≥ $${settings.dailyBudgetUsd}`,
        );
        if (activeId && activeIds.includes(activeId)) void chatInterrupt(activeId).catch(() => {});
      }
    };
    const initial = window.setTimeout(() => void check(), 2000);
    const timer = window.setInterval(() => void check(), 60000);
    return () => {
      stopped = true;
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [settings.dailyBudgetUsd, activeId, activeIds]);
}
