import { toast } from "@/components/ui/toast";
import { effectiveSkills } from "@/lib/advanced";
import {
  modeDirective,
  NEW_SESSION_MODE_KEY,
  sessionModeKey,
  sessionModeSentKey,
  withModeSkills,
} from "@/lib/agent-mode";
import {
  chatCommand,
  chatCompact,
  chatCreateSession,
  chatDailyCost,
  chatDelete,
  chatFork,
  chatInbox,
  chatInterrupt,
  chatListSessions,
  chatMessages,
  chatPin,
  chatRename,
  chatRevert,
  chatSetAgent,
  chatSynthetic,
  extensionsApplyBundle,
  isTauri,
  type ChatFileInput,
  type ChatSession,
} from "@/lib/invoke";
import type { AppSettings } from "@/lib/settings";
import { LAST_SESSION_KEY, mergeLatest, resolveChatMode } from "./chatUtils";
import { useChatModelActions } from "./chatModelRouting";
import type { ChatState } from "./useChatState";

export function useChatSendActions(state: ChatState, settings: AppSettings) {
  const {
    activeId,
    setActiveId,
    search,
    setSessions,
    agent,
    setAgent,
    setError,
    messages,
    setMessages,
    setActiveIds,
    setMessagesLoading,
    setOlderCursor,
    setInbox,
    sessions,
    workshops,
    bundles,
    activeIds: runningIds,
    setUsage,
    renameTarget,
    setDeleteTarget,
    deleteTarget,
  } = state;
  const modelActions = useChatModelActions(state, settings);

  const refreshSessions = async () => {
    const list = await chatListSessions(search);
    setSessions(list);
  };

  const selectSession = (id: string) => {
    setActiveId(id);
    localStorage.setItem(LAST_SESSION_KEY, id);
    setMessages([]);
    setMessagesLoading(true);
    setOlderCursor(null);
    state.setDiff(null);
    setInbox([]);
    state.setPermissions([]);
    state.setForms([]);
    setUsage(null);
    setError(null);
  };

  const startFreshChat = () => {
    setActiveId(null);
    localStorage.removeItem(LAST_SESSION_KEY);
    setMessages([]);
    setMessagesLoading(false);
    setOlderCursor(null);
    state.setDiff(null);
    setInbox([]);
    setUsage(null);
    setError(null);
  };

  const changeAgent = async (next: string) => {
    setAgent(next);
    if (!activeId) return;
    try {
      await chatSetAgent(activeId, next);
      setSessions((prev) => prev.map((s) => (s.id === activeId ? { ...s, agent: next } : s)));
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const send = async (text: string, files: ChatFileInput[] = []) => {
    try {
      if (settings.dailyBudgetUsd > 0) {
        const spent = await chatDailyCost().catch(() => 0);
        if (spent >= settings.dailyBudgetUsd) {
          toast.add({
            title: "Budget harian tercapai",
            description: `Biaya hari ini $${spent.toFixed(4)} ≥ $${settings.dailyBudgetUsd}`,
            type: "error",
          });
          return;
        }
      }
      const active = sessions.find((session) => session.id === activeId) ?? null;
      const activeWorkshop = active?.detached
        ? undefined
        : workshops.find((workshop) => workshop.path === active?.directory);
      const mode = resolveChatMode(activeId, activeWorkshop, settings.defaultMode);
      const waiting = messages.at(-1)?.role === "user";
      const running = (activeId !== null && runningIds.includes(activeId)) || waiting;
      let sessionId = activeId;
      if (!sessionId) {
        const autoTitle =
          text
            .split("\n")
            .map((line) => line.trim())
            .find(Boolean)
            ?.slice(0, 60) ??
          files[0]?.name ??
          "Lampiran";
        const created = await chatCreateSession(autoTitle, null, agent || null);
        sessionId = created.id;
        const pendingNewMode = localStorage.getItem(NEW_SESSION_MODE_KEY);
        if (pendingNewMode) {
          localStorage.setItem(sessionModeKey(created.id), pendingNewMode);
          localStorage.removeItem(NEW_SESSION_MODE_KEY);
        }
        const model = await modelActions.applyDefaultModel(created.id);
        const nextSession = model ? { ...created, model } : created;
        setSessions((prev) => [nextSession, ...prev]);
        setActiveId(created.id);
        setMessagesLoading(true);
      }
      localStorage.setItem(LAST_SESSION_KEY, sessionId);
      const delivery = running ? "queue" : undefined;
      const skills = withModeSkills(effectiveSkills(activeWorkshop?.advanced, bundles), mode);
      const slash = text.match(/^\/(\S+)\s?([\s\S]*)$/);
      const slashName = slash ? slash[1].toLowerCase() : "";
      if (slash && slashName === "compact") {
        await chatCompact(sessionId, delivery);
      } else if (slash && slashName === "fork") {
        const forked = await chatFork(sessionId);
        setSessions((prev) => [forked, ...prev]);
        setActiveId(forked.id);
        localStorage.setItem(LAST_SESSION_KEY, forked.id);
        setMessages([]);
        setMessagesLoading(true);
        toast.add({ title: "Sesi di-fork", description: forked.title, type: "success" });
        return;
      } else if (slash && slashName === "undo") {
        const lastUser = [...messages].reverse().find((message) => message.role === "user");
        if (!lastUser) {
          toast.add({ title: "Tidak ada pesan untuk di-undo", type: "error" });
          return;
        }
        await chatRevert(sessionId, lastUser.id, false);
        toast.add({ title: "Pesan terakhir di-undo", type: "success" });
      } else if (slash) {
        await chatCommand(sessionId, slash[1], slash[2] ?? "", files, delivery, skills);
      } else {
        const sentKey = sessionModeSentKey(sessionId);
        if (localStorage.getItem(sentKey) !== mode) {
          if (mode === "redteam" && isTauri()) {
            await extensionsApplyBundle("redteam").catch(() => {});
          }
          try {
            await chatSynthetic(
              sessionId,
              modeDirective(mode, activeWorkshop?.path),
              mode === "redteam" ? "Mode red team aktif" : "Mode kalem aktif",
            );
            localStorage.setItem(sentKey, mode);
          } catch {
            // coba lagi pada kiriman berikutnya
          }
        }
        const linked = activeWorkshop?.advanced?.memoryProjects ?? [];
        if (linked.length > 0) {
          const signature = linked.join(",");
          const memoKey = `opencode-todo.chat.memory.${sessionId}`;
          if (localStorage.getItem(memoKey) !== signature) {
            const memoryPrompt =
              settings.language === "en"
                ? `Codebase memory context: indexed projects linked to this workspace: ${linked.join(", ")}. Use the codebase-memory-mcp MCP (list_projects, search_graph with the project parameter, get_code_snippet, trace_path, query_graph) to read those project indexes when relevant.`
                : `Konteks memori codebase: project terindeks yang ditautkan ke workspace ini: ${linked.join(", ")}. Gunakan MCP codebase-memory-mcp (list_projects, search_graph dengan parameter project, get_code_snippet, trace_path, query_graph) untuk membaca index project tersebut saat relevan.`;
            await chatSynthetic(
              sessionId,
              memoryPrompt,
              settings.language === "en" ? "Linked codebase memory" : "Memori codebase terkait",
            ).catch(() => {});
            localStorage.setItem(memoKey, signature);
          }
        }
        const currentModel = active?.model ?? settings.defaultModel;
        await modelActions.sendWithFallback(sessionId, text, files, delivery, skills, currentModel);
      }
      if (delivery === "queue") {
        const [items] = await Promise.all([chatInbox(sessionId), refreshSessions()]);
        setInbox(items);
      } else {
        const [page] = await Promise.all([chatMessages(sessionId), refreshSessions()]);
        setMessages((prev) => mergeLatest(prev, page.messages));
      }
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const stop = async () => {
    if (!activeId) return;
    try {
      await chatInterrupt(activeId);
      setActiveIds((prev) => prev.filter((id) => id !== activeId));
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const pin = async (session: ChatSession, pinned: boolean) => {
    try {
      await chatPin(session.id, pinned);
      setSessions((prev) => prev.map((s) => (s.id === session.id ? { ...s, pinned } : s)));
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const rename = async (title: string) => {
    if (!renameTarget) return;
    await chatRename(renameTarget.id, title);
    setSessions((prev) => prev.map((s) => (s.id === renameTarget.id ? { ...s, title } : s)));
  };

  const remove = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setDeleteTarget(null);
    try {
      await chatDelete(id);
      if (localStorage.getItem(LAST_SESSION_KEY) === id) localStorage.removeItem(LAST_SESSION_KEY);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeId === id) startFreshChat();
      toast.add({
        title: "Dipindah ke Sampah",
        description: "Buka tombol Sampah di daftar sesi untuk memulihkan.",
        type: "default",
      });
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const create = async (title: string | null, directory: string | null, agentId: string | null) => {
    const session = await chatCreateSession(title, directory, agentId);
    const model = await modelActions.applyDefaultModel(session.id);
    const nextSession = model ? { ...session, model } : session;
    setSessions((prev) => [nextSession, ...prev]);
    setActiveId(session.id);
    localStorage.setItem(LAST_SESSION_KEY, session.id);
    setMessages([]);
    setUsage(null);
    setError(null);
  };

  return {
    refreshSessions,
    selectSession,
    startFreshChat,
    changeAgent,
    send,
    stop,
    pin,
    changeModel: modelActions.changeModel,
    changeVariant: modelActions.changeVariant,
    rename,
    remove,
    create,
  };
}
