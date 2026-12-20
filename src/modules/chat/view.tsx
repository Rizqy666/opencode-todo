import { useEffect, useReducer, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import {
  DownloadIcon,
  FileJsonIcon,
  PanelLeftIcon,
  PinIcon,
  ShieldAlertIcon,
  SparklesIcon,
  ArchiveRestoreIcon,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  chatActive,
  chatAgents,
  chatBranch,
  chatCancelInbox,
  chatCommand,
  chatCommands,
  chatCompact,
  chatContextUsage,
  chatCreateSession,
  chatDelete,
  chatDetach,
  chatDiff,
  chatExportJson,
  chatFork,
  chatFormReply,
  chatForms,
  chatImportJson,
  chatInbox,
  chatInterrupt,
  chatMoveSession,
  chatReorderInbox,
  chatSetInboxDelivery,
  chatListSessions,
  chatMessages,
  chatMessagesPage,
  chatModels,
  chatPermissionReply,
  chatPermissions,
  chatPin,
  chatRename,
  chatRevert,
  chatSend,
  chatSetAgent,
  chatSynthetic,
  chatSetModel,
  chatTrashList,
  chatTrashPurge,
  chatTrashRestore,
  extensionsApplyBundle,
  extensionsBundles,
  isTauri,
  workshopAdd,
  workshopApplyConfig,
  workshopList,
  workshopUpdate,
  type ChatAgent,
  type ChatCommand,
  type ChatFileInput,
  type ChatMessage,
  type ChatSession,
  type ContextUsage,
  type FormInfo,
  type InboxItem,
  type ModelOption,
  type PermissionRequest,
  type SkillBundle,
  type Workshop,
  type WorkshopAdvanced,
} from "@/lib/invoke";
import { effectiveMcp, effectivePlugins, effectiveSkills, normalizeAdvanced } from "@/lib/advanced";
import {
  modeDirective,
  modeFromAdvanced,
  NEW_SESSION_MODE_KEY,
  parseAgentMode,
  sessionModeKey,
  withModeSkills,
  type AgentMode,
} from "@/lib/agent-mode";
import { AdvancedDialog } from "./AdvancedDialog";
import { BackgroundDialog } from "./BackgroundDialog";
import { ChatToolbar } from "./ChatToolbar";
import { buildChatMarkdown } from "./format";
import { notify } from "@/lib/notify";
import { useAppSettings } from "@/lib/settings";
import { Composer } from "./Composer";
import { DiffDialog } from "./DiffDialog";
import { FormCard } from "./FormCard";
import { ImportSessionDialog } from "./ImportSessionDialog";
import { MessageThread } from "./MessageThread";
import { NewSessionDialog } from "./NewSessionDialog";
import { QueueDialog } from "./QueueDialog";
import { RenameDialog } from "./RenameDialog";
import { SessionList } from "./SessionList";
import { TrashDialog } from "./TrashDialog";
import { WorkshopDialog } from "./WorkshopDialog";
import { WorkspaceManagerDialog } from "./WorkspaceManagerDialog";

const SUGGESTIONS = [
  "Buatkan halaman login",
  "Buat plan fitur auth",
  "Jelaskan struktur project ini",
];
function mergeLatest(prev: ChatMessage[], latest: ChatMessage[]): ChatMessage[] {
  if (latest.length === 0) return latest;
  const latestIds = new Set(latest.map((message) => message.id));
  const older = prev.filter((message) => !latestIds.has(message.id));
  if (older.length === 0) return latest;
  return [...older, ...latest];
}

const RESUME_WINDOW_MS = 30 * 60 * 1000;
const POLL_MS = 8000;
const LAST_SESSION_KEY = "opencode-todo.chat.lastSession";

export default function ChatView() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(() => isTauri());
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [agents, setAgents] = useState<ChatAgent[]>([]);
  const [agent, setAgent] = useState("build");
  const [error, setError] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [usage, setUsage] = useState<ContextUsage | null>(null);
  const [activeIds, setActiveIds] = useState<string[]>([]);
  const [renameTarget, setRenameTarget] = useState<ChatSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChatSession | null>(null);
  const [diffOpen, setDiffOpen] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [olderCursor, setOlderCursor] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [diff, setDiff] = useState<unknown>(null);
  const [commands, setCommands] = useState<ChatCommand[]>([]);
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [queueOpen, setQueueOpen] = useState(false);
  const [branch, setBranch] = useState("");
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [bundles, setBundles] = useState<SkillBundle[]>([]);
  const [workshopId, setWorkshopId] = useState<string | null>(null);
  const [workshopOpen, setWorkshopOpen] = useState(false);
  const [managerOpen, setManagerOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [backgroundOpen, setBackgroundOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [trashItems, setTrashItems] = useState<ChatSession[]>([]);
  const [trashLoading, setTrashLoading] = useState(false);
  const [purgeTarget, setPurgeTarget] = useState<ChatSession | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<ChatSession | null>(null);
  const [permissions, setPermissions] = useState<PermissionRequest[]>([]);
  const [forms, setForms] = useState<FormInfo[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [modeConfirmOpen, setModeConfirmOpen] = useState(false);
  const [, refreshMode] = useReducer((value: number) => value + 1, 0);
  const settings = useAppSettings();
  const warnedContext = useRef<Set<string>>(new Set());
  const chatRootRef = useRef<HTMLDivElement>(null);
  const [recentSessionId, setRecentSessionId] = useState<string | null>(null);
  const didAutoOpen = useRef(false);

  useEffect(() => {
    if (!isTauri()) return;
    const timer = window.setTimeout(() => {
      chatAgents()
        .then((list) => {
          const usable = list.filter((a) => !a.hidden && a.mode !== "subagent");
          setAgents(usable);
          if (!usable.some((a) => a.id === "build") && usable[0]) setAgent(usable[0].id);
        })
        .catch((err: unknown) => setError(String(err)));
      chatCommands()
        .then(setCommands)
        .catch(() => {});
      workshopList()
        .then(setWorkshops)
        .catch(() => {});
      extensionsBundles()
        .then(setBundles)
        .catch(() => {});
      chatModels()
        .then((list) => setModels(list.filter((model) => model.enabled)))
        .catch(() => {});
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isTauri()) return;
    const timer = window.setTimeout(() => {
      setLoadingSessions(true);
      chatListSessions(search)
        .then((list) => {
          setSessions(list);
          const now = Date.now();
          const recent = list
            .filter((session) => now - session.updatedAt <= RESUME_WINDOW_MS)
            .sort((a, b) => b.updatedAt - a.updatedAt)[0];
          setRecentSessionId(recent?.id ?? null);
          setError(null);
        })
        .catch((err: unknown) => setError(String(err)))
        .finally(() => setLoadingSessions(false));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!isTauri() || !activeId) return;
    let stopped = false;
    const tick = async () => {
      try {
        const [page, active, queue, pending, pendingForms] = await Promise.all([
          chatMessages(activeId),
          chatActive(),
          chatInbox(activeId),
          chatPermissions(activeId).catch(() => [] as PermissionRequest[]),
          chatForms(activeId).catch(() => [] as FormInfo[]),
        ]);
        if (stopped) return;
        setMessages((prev) => mergeLatest(prev, page.messages));
        setOlderCursor((prev) => (prev === null ? (page.previousCursor ?? null) : prev));
        setMessagesLoading(false);
        setActiveIds(active);
        setInbox(queue);
        setPermissions(pending);
        setForms(pendingForms);
        const nextUsage = await chatContextUsage(activeId).catch(() => null);
        if (!stopped && nextUsage) setUsage(nextUsage);
        setError(null);
      } catch (err: unknown) {
        if (!stopped) setError(String(err));
      }
    };
    const initial = window.setTimeout(() => void tick(), 0);
    const interval = window.setInterval(() => void tick(), POLL_MS);
    return () => {
      stopped = true;
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [activeId]);

  useEffect(() => {
    if (didAutoOpen.current || loadingSessions || activeId) return;
    didAutoOpen.current = true;
    const timer = window.setTimeout(() => {
      const now = Date.now();
      const pinned = sessions
        .filter((session) => session.pinned)
        .sort((a, b) => b.updatedAt - a.updatedAt)[0];
      const storedId = localStorage.getItem(LAST_SESSION_KEY);
      const stored = storedId ? sessions.find((session) => session.id === storedId) : undefined;
      const storedRecent =
        stored && now - stored.updatedAt <= RESUME_WINDOW_MS ? stored : undefined;
      const latestRecent = sessions
        .filter((session) => now - session.updatedAt <= RESUME_WINDOW_MS)
        .sort((a, b) => b.updatedAt - a.updatedAt)[0];
      const target = pinned ?? storedRecent ?? latestRecent;
      if (target) {
        setActiveId(target.id);
        localStorage.setItem(LAST_SESSION_KEY, target.id);
        setMessagesLoading(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [sessions, loadingSessions, activeId]);

  useEffect(() => {
    if (!isTauri()) return;
    let disposed = false;
    let timer: number | undefined;
    const unlisten = listen<{ type?: string }>("hop:event", (event) => {
      if (event.payload?.type === "session.idle") {
        void notify("Sesi hop selesai", "Ada balasan baru dari hop.");
      }
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (disposed) return;
        if (activeId) {
          chatMessages(activeId)
            .then((page) => {
              if (!disposed) {
                setMessages((prev) => mergeLatest(prev, page.messages));
                setOlderCursor((prev) => (prev === null ? (page.previousCursor ?? null) : prev));
              }
            })
            .catch(() => {});
          chatContextUsage(activeId)
            .then((value) => {
              if (!disposed) setUsage(value);
            })
            .catch(() => {});
        }
        chatListSessions(search)
          .then((list) => {
            if (!disposed) setSessions(list);
          })
          .catch(() => {});
        chatActive()
          .then((ids) => {
            if (!disposed) setActiveIds(ids);
          })
          .catch(() => {});
        if (activeId) {
          chatInbox(activeId)
            .then((items) => {
              if (!disposed) setInbox(items);
            })
            .catch(() => {});
          chatPermissions(activeId)
            .then((items) => {
              if (!disposed) setPermissions(items);
            })
            .catch(() => {});
          chatForms(activeId)
            .then((items) => {
              if (!disposed) setForms(items);
            })
            .catch(() => {});
        }
      }, 250);
    });
    return () => {
      disposed = true;
      if (timer) window.clearTimeout(timer);
      void unlisten.then((fn) => fn());
    };
  }, [activeId, search]);

  useEffect(() => {
    if (!activeId || settings.budgetUsd <= 0) return;
    const cost = sessions.find((session) => session.id === activeId)?.cost ?? 0;
    if (cost <= settings.budgetUsd) return;
    const key = `${activeId}:budget`;
    if (warnedContext.current.has(key)) return;
    warnedContext.current.add(key);
    void notify(
      "Budget sesi terlampaui",
      `Biaya sesi $ ${cost.toFixed(4)} > $ ${settings.budgetUsd}`,
    );
  }, [activeId, sessions, settings.budgetUsd]);

  useEffect(() => {
    if (!activeId || !usage || usage.limit <= 0) return;
    const percent = usage.estimatedTotal / usage.limit;
    const level = percent >= 0.95 ? "95" : percent >= 0.8 ? "80" : null;
    if (!level) return;
    const key = `${activeId}:${level}`;
    if (warnedContext.current.has(key)) return;
    warnedContext.current.add(key);
    void notify(`Konteks ${Math.round(percent * 100)}%`, "Sesi mendekati batas konteks.");
  }, [activeId, usage]);

  const active = sessions.find((s) => s.id === activeId) ?? null;

  useEffect(() => {
    let stopped = false;
    const timer = window.setTimeout(() => {
      if (!isTauri() || !active?.directory) {
        setBranch("");
        return;
      }
      chatBranch(active.directory ?? "")
        .then((value) => {
          if (!stopped) setBranch(value);
        })
        .catch(() => {});
    }, 0);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [active?.directory]);

  const selectedWorkshop = workshops.find((workshop) => workshop.id === workshopId) ?? null;
  const visibleSessions = selectedWorkshop
    ? sessions.filter((session) => !session.detached && session.directory === selectedWorkshop.path)
    : sessions;
  const lastMessage = messages.at(-1);
  const waiting = lastMessage?.role === "user";
  const running = (activeId !== null && activeIds.includes(activeId)) || waiting;
  const runningTools = messages
    .flatMap((message) => message.parts ?? [])
    .filter(
      (part) => part.kind === "tool" && (part.status === "running" || part.status === "pending"),
    )
    .map((part) => part.name ?? "tool")
    .slice(0, 4);
  const backgroundSessions = sessions.filter(
    (session) => activeIds.includes(session.id) && session.id !== activeId,
  );
  const backgroundCount = activeId ? backgroundSessions.length : activeIds.length;

  useEffect(() => {
    if (!isTauri() || !activeId || running) return;
    let stopped = false;
    const timer = window.setTimeout(() => {
      chatDiff(activeId)
        .then((value) => {
          if (!stopped) setDiff(value);
        })
        .catch(() => {});
    }, 400);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [activeId, messages, running]);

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
    setDiff(null);
    setInbox([]);
    setPermissions([]);
    setForms([]);
    setUsage(null);
    setError(null);
  };

  const startFreshChat = () => {
    setActiveId(null);
    localStorage.removeItem(LAST_SESSION_KEY);
    setMessages([]);
    setMessagesLoading(false);
    setOlderCursor(null);
    setDiff(null);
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

  useEffect(() => {
    const rootElement = chatRootRef.current;
    if (!rootElement) return undefined;
    const onPointerDown = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (
        !target.closest(
          '[data-slot="select-trigger"], [data-slot="dropdown-menu-trigger"], [data-slot="popover-trigger"]',
        )
      ) {
        return;
      }
      const viewport = rootElement.querySelector('[data-slot="message-scroller-viewport"]');
      if (!(viewport instanceof HTMLElement)) return;
      const reveal = () => {
        const bounds = viewport.getBoundingClientRect();
        const menus = document.querySelectorAll(
          '[role="menu"], [role="listbox"], [data-slot="select-content"], [data-slot="dropdown-menu-content"], [data-slot="popover-content"]',
        );
        for (const node of menus) {
          if (!(node instanceof HTMLElement)) continue;
          const rect = node.getBoundingClientRect();
          if (rect.height < 4) continue;
          if (rect.bottom > bounds.bottom - 8) {
            viewport.scrollBy({ top: rect.bottom - bounds.bottom + 16, behavior: "smooth" });
            return;
          }
          if (rect.top < bounds.top + 8) {
            viewport.scrollBy({ top: rect.top - bounds.top - 16, behavior: "smooth" });
            return;
          }
        }
      };
      window.setTimeout(reveal, 60);
      window.setTimeout(reveal, 160);
    };
    rootElement.addEventListener("pointerdown", onPointerDown, true);
    return () => rootElement.removeEventListener("pointerdown", onPointerDown, true);
  }, []);

  useEffect(() => {
    const apply = () => {
      const id = localStorage.getItem("opencode-todo.chat.pendingSession");
      if (!id) return;
      localStorage.removeItem("opencode-todo.chat.pendingSession");
      setActiveId(id);
      setMessages([]);
      setUsage(null);
      setError(null);
    };
    apply();
    window.addEventListener("opencode-todo.open-session", apply);
    return () => window.removeEventListener("opencode-todo.open-session", apply);
  }, []);

  const send = async (text: string, files: ChatFileInput[] = []) => {
    try {
      let sessionId = activeId;
      if (!sessionId) {
        const created = await chatCreateSession(
          text.slice(0, 60) || files[0]?.name || "Lampiran",
          null,
          agent || null,
        );
        sessionId = created.id;
        const pendingNewMode = localStorage.getItem(NEW_SESSION_MODE_KEY);
        if (pendingNewMode) {
          localStorage.setItem(sessionModeKey(created.id), pendingNewMode);
          localStorage.removeItem(NEW_SESSION_MODE_KEY);
        }
        setSessions((prev) => [created, ...prev]);
        setActiveId(created.id);
        setMessagesLoading(true);
      }
      localStorage.setItem(LAST_SESSION_KEY, sessionId);
      const delivery = running ? "queue" : undefined;
      const mode = currentMode;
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
        const modeKey = sessionModeKey(sessionId);
        if (localStorage.getItem(modeKey) !== mode) {
          if (mode === "redteam" && isTauri()) {
            await extensionsApplyBundle("redteam").catch(() => {});
          }
          await chatSynthetic(
            sessionId,
            modeDirective(mode, activeWorkshop?.path),
            mode === "redteam" ? "Mode red team aktif" : "Mode kalem aktif",
          ).catch(() => {});
          localStorage.setItem(modeKey, mode);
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
        await chatSend(sessionId, text, files, delivery, skills);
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

  const changeModel = async (value: string) => {
    if (!activeId || !value) return;
    const [providerId, ...rest] = value.split("/");
    const modelId = rest.join("/");
    try {
      await chatSetModel(activeId, providerId, modelId);
      setSessions((prev) =>
        prev.map((item) => (item.id === activeId ? { ...item, model: value } : item)),
      );
      toast.add({ title: "Model diganti", description: value, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal ganti model", description: String(err), type: "error" });
    }
  };

  const replyPermission = async (
    request: PermissionRequest,
    decision: "once" | "always" | "reject",
  ) => {
    if (!activeId) return;
    try {
      await chatPermissionReply(activeId, request.id, decision);
      setPermissions((prev) => prev.filter((item) => item.id !== request.id));
    } catch (err: unknown) {
      toast.add({ title: "Gagal menjawab izin", description: String(err), type: "error" });
    }
  };

  const exportJson = async () => {
    if (!activeId) return;
    try {
      const json = await chatExportJson(activeId);
      await navigator.clipboard.writeText(json);
      toast.add({
        title: "JSON sesi disalin",
        description: `${(json.length / 1024).toFixed(0)} KB — format session export hop.`,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Ekspor JSON gagal", description: String(err), type: "error" });
    }
  };

  const importSession = async (jsonText: string) => {
    const session = await chatImportJson(jsonText);
    setSessions((prev) => [session, ...prev]);
    selectSession(session.id);
    toast.add({ title: "Sesi diimpor", description: session.title, type: "success" });
  };

  const submitForm = async (form: FormInfo, answer: Record<string, unknown>) => {
    if (!activeId) return;
    await chatFormReply(activeId, form.id, answer);
    setForms((prev) => prev.filter((item) => item.id !== form.id));
    toast.add({ title: "Jawaban form terkirim", description: form.title, type: "success" });
  };

  const forkSession = async (session: ChatSession) => {
    try {
      const forked = await chatFork(session.id);
      setSessions((prev) => [forked, ...prev]);
      selectSession(forked.id);
      toast.add({ title: "Sesi di-fork", description: forked.title, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal fork sesi", description: String(err), type: "error" });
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
    setSessions((prev) => [session, ...prev]);
    setActiveId(session.id);
    localStorage.setItem(LAST_SESSION_KEY, session.id);
    setMessages([]);
    setUsage(null);
    setError(null);
  };

  const loadOlder = async () => {
    if (!activeId || !olderCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await chatMessagesPage(activeId, olderCursor);
      setMessages((prev) => {
        const ids = new Set(prev.map((message) => message.id));
        const older = page.messages.filter((message) => !ids.has(message.id));
        return [...older, ...prev];
      });
      setOlderCursor(page.previousCursor ?? null);
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setLoadingOlder(false);
    }
  };

  const exportChat = async () => {
    if (!active) return;
    try {
      const markdown = buildChatMarkdown(messages, active.title);
      await navigator.clipboard.writeText(markdown);
      toast.add({
        title: "Chat diekspor",
        description: "Markdown disalin ke clipboard.",
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Export gagal", description: String(err), type: "error" });
    }
  };

  const cancelInboxItem = async (inboxId: string) => {
    if (!activeId) return;
    try {
      await chatCancelInbox(activeId, inboxId);
      setInbox((prev) => prev.filter((item) => item.id !== inboxId));
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const sendNow = async (inboxId: string) => {
    if (!activeId) return;
    try {
      await chatSetInboxDelivery(activeId, inboxId, "steer");
      const items = await chatInbox(activeId);
      setInbox(items);
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const moveQueue = async (index: number, delta: number) => {
    if (!activeId) return;
    const target = index + delta;
    if (target < 0 || target >= inbox.length) return;
    const next = [...inbox];
    [next[index], next[target]] = [next[target], next[index]];
    setInbox(next);
    try {
      await chatReorderInbox(
        activeId,
        next.map((item) => item.id),
      );
      const items = await chatInbox(activeId);
      setInbox(items);
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const moveSession = async (session: ChatSession, workshop: Workshop) => {
    try {
      await chatMoveSession(session.id, workshop.path);
      setSessions((prev) =>
        prev.map((item) =>
          item.id === session.id ? { ...item, directory: workshop.path, detached: false } : item,
        ),
      );
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const detachSession = async (session: ChatSession) => {
    const next = !session.detached;
    try {
      await chatDetach(session.id, next);
      setSessions((prev) =>
        prev.map((item) => (item.id === session.id ? { ...item, detached: next } : item)),
      );
      toast.add({
        title: next ? "Sesi dilepas dari ruang kerja" : "Sesi dipasang ke ruang kerja lagi",
        description: session.title,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal ubah workspace sesi", description: String(err), type: "error" });
    }
  };

  const reloadWorkshops = async () => {
    try {
      setWorkshops(await workshopList());
    } catch {
      // ignore
    }
  };

  const addWorkshop = async (name: string, path: string, advanced: WorkshopAdvanced | null) => {
    const workshop = await workshopAdd(name, path, advanced);
    setWorkshops((prev) => {
      const exists = prev.some((item) => item.id === workshop.id);
      return exists
        ? prev.map((item) => (item.id === workshop.id ? workshop : item))
        : [...prev, workshop];
    });
    if (workshopId !== null) setWorkshopId(workshop.id);
    if (
      advanced &&
      (advanced.mcp.length > 0 ||
        advanced.plugins.length > 0 ||
        (advanced.bundles ?? []).length > 0)
    ) {
      try {
        const summary = await workshopApplyConfig(workshop.id);
        toast.add({ title: "Config workspace diterapkan", description: summary, type: "success" });
      } catch (err: unknown) {
        toast.add({
          title: "Gagal menulis config project",
          description: String(err),
          type: "error",
        });
      }
    }
  };

  const openTrash = async () => {
    setTrashOpen(true);
    setTrashLoading(true);
    try {
      setTrashItems(await chatTrashList());
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setTrashLoading(false);
    }
  };

  const restoreTrash = async (session: ChatSession) => {
    setRestoreTarget(null);
    try {
      await chatTrashRestore(session.id);
      setTrashItems((prev) => prev.filter((item) => item.id !== session.id));
      await refreshSessions();
      toast.add({ title: "Sesi dipulihkan", description: session.title, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal memulihkan", description: String(err), type: "error" });
    }
  };

  const purgeTrash = async () => {
    if (!purgeTarget) return;
    const target = purgeTarget;
    setPurgeTarget(null);
    try {
      await chatTrashPurge(target.id);
      setTrashItems((prev) => prev.filter((item) => item.id !== target.id));
    } catch (err: unknown) {
      toast.add({ title: "Gagal hapus permanen", description: String(err), type: "error" });
    }
  };

  const currentAgent = active?.agent ?? agent;
  const activeWorkshop = active?.detached
    ? undefined
    : workshops.find((workshop) => workshop.path === active?.directory);
  const currentMode: AgentMode = activeWorkshop
    ? modeFromAdvanced(activeWorkshop.advanced)
    : parseAgentMode(
        (activeId ? localStorage.getItem(sessionModeKey(activeId)) : null) ??
          localStorage.getItem(NEW_SESSION_MODE_KEY) ??
          settings.defaultMode,
      );
  const applyMode = async (next: AgentMode) => {
    setModeConfirmOpen(false);
    try {
      if (next === "redteam" && isTauri()) {
        await extensionsApplyBundle("redteam").catch(() => {});
      }
      if (activeWorkshop) {
        const base = normalizeAdvanced(activeWorkshop.advanced);
        const updated = { ...base, mode: next === "redteam" ? ("redteam" as const) : undefined };
        const hasAdvanced =
          updated.mcp.length > 0 ||
          updated.skills.length > 0 ||
          updated.plugins.length > 0 ||
          updated.bundles.length > 0 ||
          updated.memoryProjects.length > 0 ||
          updated.mode === "redteam";
        const saved = await workshopUpdate(
          activeWorkshop.id,
          activeWorkshop.name,
          activeWorkshop.path,
          hasAdvanced ? updated : null,
        );
        setWorkshops((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
      } else if (activeId) {
        localStorage.setItem(sessionModeKey(activeId), next);
        refreshMode();
      } else {
        localStorage.setItem(NEW_SESSION_MODE_KEY, next);
        refreshMode();
      }
      toast.add({
        title: next === "redteam" ? "Mode Brutal aktif" : "Mode Kalem aktif",
        description:
          next === "redteam"
            ? "Agent berjalan sebagai red team untuk workspace/sesi ini."
            : "Agent kembali hati-hati dan minta izin sebelum aksi berisiko.",
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal ganti mode", description: String(err), type: "error" });
    }
  };
  const activeTitle = active
    ? `${active.title}${activeWorkshop ? ` (${activeWorkshop.name})` : ""}`
    : "Chat baru";
  const showEmpty = activeId === null;
  const recentSession = sessions.find((session) => session.id === recentSessionId) ?? null;

  const sessionListProps = {
    sessions: visibleSessions,
    activeId,
    loading: loadingSessions,
    search,
    onSearchChange: setSearch,
    onRename: setRenameTarget,
    onDelete: setDeleteTarget,
    onFork: (session: ChatSession) => void forkSession(session),
    onPin: (session: ChatSession, pinned: boolean) => void pin(session, pinned),
    activeIds,
    workshops,
    workshopId,
    onWorkshopChange: setWorkshopId,
    onAddWorkshop: () => setWorkshopOpen(true),
    onManageWorkshops: () => setManagerOpen(true),
    onOpenTrash: () => void openTrash(),
    onImportSession: () => setImportOpen(true),
    onMove: (session: ChatSession, workshop: Workshop) => void moveSession(session, workshop),
    onDetach: (session: ChatSession) => void detachSession(session),
  };

  return (
    <div ref={chatRootRef} className="flex h-full min-h-0 flex-col gap-3 lg:flex-row lg:gap-4">
      <div className="hidden min-h-0 w-72 shrink-0 lg:flex">
        <SessionList
          {...sessionListProps}
          onSelect={selectSession}
          onNew={startFreshChat}
          onNewWithFolder={() => setNewOpen(true)}
        />
      </div>

      <Sheet open={sessionsOpen} onOpenChange={setSessionsOpen}>
        <SheetContent side="left" className="w-80 p-3">
          <SheetTitle className="sr-only">Daftar sesi</SheetTitle>
          <SessionList
            {...sessionListProps}
            onSelect={(id) => {
              selectSession(id);
              setSessionsOpen(false);
            }}
            onNew={() => {
              startFreshChat();
              setSessionsOpen(false);
            }}
            onNewWithFolder={() => {
              setNewOpen(true);
              setSessionsOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>

      <div className="flex items-center gap-2 lg:hidden">
        <Button variant="outline" size="sm" onClick={() => setSessionsOpen(true)}>
          <PanelLeftIcon data-icon="inline-start" />
          Sesi
        </Button>
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{activeTitle}</span>
      </div>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col rounded-xl bg-card ring-1 ring-foreground/10">
        {error && (
          <div className="p-3 pb-0">
            <Alert variant="destructive">
              <AlertTitle>Kesalahan</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        )}

        {showEmpty && (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-6 py-10">
            <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/20">
              <SparklesIcon className="size-6" />
            </div>
            <div className="flex max-w-xl flex-col items-center gap-1 text-center">
              <h2 className="text-xl font-semibold tracking-tight">Mau kerjakan apa?</h2>
              <p className="text-sm text-muted-foreground">
                Hop bisa membaca project, mengubah file, dan menjalankan tool. Pilih agent build
                atau plan di bawah.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <Button
                  key={suggestion}
                  variant="outline"
                  size="sm"
                  onClick={() => void send(suggestion)}
                >
                  {suggestion}
                </Button>
              ))}
            </div>
            {recentSession && (
              <Button variant="secondary" size="sm" onClick={() => selectSession(recentSession.id)}>
                Lanjutkan: {recentSession.title}
              </Button>
            )}
            {settings.showShortcutHints && (
              <p className="text-center text-[11px] text-muted-foreground">
                Ctrl+K palette · Ctrl+/ shortcuts · Shift+Tab reasoning · Ctrl+V tempel gambar
              </p>
            )}
            <div className="flex w-full flex-col">
              <Composer
                disabled={false}
                running={false}
                onSend={send}
                onStop={() => void stop()}
                commands={commands}
                draftKey="new"
                toolbar={
                  <ChatToolbar
                    agents={agents}
                    agent={currentAgent}
                    onAgentChange={(next) => void changeAgent(next)}
                    usage={null}
                    onOpenDiff={() => setDiffOpen(true)}
                    showDiff={false}
                    branch=""
                    queueCount={0}
                    onOpenQueue={() => setQueueOpen(true)}
                    onOpenAdvanced={() => setAdvancedOpen(true)}
                    running={false}
                    runningTools={[]}
                    backgroundCount={backgroundCount}
                    onOpenBackground={() => setBackgroundOpen(true)}
                    mode={currentMode}
                    onModeChange={(next) =>
                      next === "redteam" ? setModeConfirmOpen(true) : void applyMode("calm")
                    }
                  />
                }
              />
            </div>
          </div>
        )}

        {!showEmpty && (
          <>
            <header className="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2.5">
              {active?.pinned && <PinIcon className="size-3.5 text-primary" />}
              <span className="min-w-0 flex-1 truncate text-sm font-medium" title={activeTitle}>
                {activeTitle}
              </span>
              {currentMode === "redteam" && (
                <Badge variant="destructive" className="gap-1 text-[10px]">
                  <ShieldAlertIcon className="size-3" />
                  RED TEAM
                </Badge>
              )}
              {activeWorkshop?.advanced && (
                <Badge variant="outline" className="hidden text-[10px] sm:inline-flex">
                  {(() => {
                    const mcpCount = effectiveMcp(activeWorkshop.advanced, bundles).length;
                    const skillCount = effectiveSkills(activeWorkshop.advanced, bundles).length;
                    const pluginCount = effectivePlugins(activeWorkshop.advanced, bundles).length;
                    const bundleCount = (activeWorkshop.advanced.bundles ?? []).length;
                    return [
                      bundleCount ? `${bundleCount} paket` : "",
                      mcpCount ? `${mcpCount} MCP` : "",
                      skillCount ? `${skillCount} skill` : "",
                      pluginCount ? `${pluginCount} plugin` : "",
                    ]
                      .filter(Boolean)
                      .join(" · ");
                  })()}
                </Badge>
              )}
              {active && models.length > 0 ? (
                <Select
                  value={active.model ?? ""}
                  onValueChange={(next) => typeof next === "string" && void changeModel(next)}
                >
                  <SelectTrigger
                    size="sm"
                    className="h-7 max-w-56 font-mono text-[11px]"
                    title={active.model ?? "Pilih model"}
                  >
                    <span className="marquee-on-hover max-w-44">
                      <span>{active.model ?? "Pilih model"}</span>
                    </span>
                  </SelectTrigger>
                  <SelectContent
                    alignItemWithTrigger={false}
                    sideOffset={4}
                    className="max-h-72 overscroll-contain"
                  >
                    <SelectGroup>
                      {models.map((model) => {
                        const value = `${model.providerId}/${model.modelId}`;
                        return (
                          <SelectItem key={value} value={value} title={value}>
                            <span className="marquee-on-hover">
                              <span>{value}</span>
                            </span>
                          </SelectItem>
                        );
                      })}
                      {active.model &&
                        !models.some(
                          (model) => `${model.providerId}/${model.modelId}` === active.model,
                        ) && (
                          <SelectItem value={active.model} title={active.model}>
                            <span className="marquee-on-hover">
                              <span>{active.model}</span>
                            </span>
                          </SelectItem>
                        )}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              ) : (
                active?.model && (
                  <Badge variant="secondary" className="font-mono">
                    {active.model}
                  </Badge>
                )
              )}
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => void openTrash()}
                aria-label="Sampah chat"
                title="Sampah chat (pulihkan / hapus permanen)"
              >
                <ArchiveRestoreIcon />
              </Button>
              {running && (
                <Badge variant="outline" className="gap-1.5">
                  <Spinner className="size-3" />
                  running
                </Badge>
              )}
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => void exportChat()}
                aria-label="Ekspor chat markdown"
                title="Ekspor markdown ke clipboard"
              >
                <DownloadIcon />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => void exportJson()}
                aria-label="Ekspor JSON sesi"
                title="Ekspor JSON sesi (format hop) ke clipboard"
              >
                <FileJsonIcon />
              </Button>
            </header>
            {permissions.length > 0 && (
              <div className="mx-3 mb-2 flex flex-col gap-2">
                {permissions.map((request) => (
                  <div
                    key={request.id}
                    className="flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <ShieldAlertIcon className="mt-0.5 size-4 shrink-0 text-amber-500" />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="text-sm font-medium">
                          Izin diperlukan: {request.action}
                        </span>
                        {request.message && (
                          <span className="text-xs text-muted-foreground">{request.message}</span>
                        )}
                        {request.resources.length > 0 && (
                          <span className="font-mono text-[11px] break-all text-muted-foreground">
                            {request.resources.join(", ")}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => void replyPermission(request, "once")}>
                        Izinkan sekali
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => void replyPermission(request, "always")}
                      >
                        Selalu izinkan
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => void replyPermission(request, "reject")}
                      >
                        Tolak
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <MessageThread
              key={activeId ?? "none"}
              messages={messages}
              waiting={waiting}
              loading={messagesLoading}
              diff={diff}
              hasOlder={Boolean(olderCursor)}
              loadingOlder={loadingOlder}
              onLoadOlder={() => void loadOlder()}
            />
            {forms.map((form) => (
              <FormCard key={form.id} form={form} onSubmit={(answer) => submitForm(form, answer)} />
            ))}
            <Composer
              key={activeId ?? "new"}
              disabled={false}
              running={running}
              onSend={send}
              onStop={() => void stop()}
              commands={commands}
              draftKey={activeId ?? "new"}
              toolbar={
                <ChatToolbar
                  agents={agents}
                  agent={currentAgent}
                  onAgentChange={(next) => void changeAgent(next)}
                  usage={usage}
                  onOpenDiff={() => setDiffOpen(true)}
                  showDiff={activeId !== null}
                  branch={branch}
                  queueCount={inbox.length}
                  onOpenQueue={() => setQueueOpen(true)}
                  onOpenAdvanced={() => setAdvancedOpen(true)}
                  running={running}
                  runningTools={runningTools}
                  backgroundCount={backgroundCount}
                  onOpenBackground={() => setBackgroundOpen(true)}
                  mode={currentMode}
                  onModeChange={(next) =>
                    next === "redteam" ? setModeConfirmOpen(true) : void applyMode("calm")
                  }
                />
              }
            />
          </>
        )}
      </section>

      <NewSessionDialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreate={create}
        agents={agents}
        initialDirectory={selectedWorkshop?.path ?? ""}
      />
      <QueueDialog
        open={queueOpen}
        items={inbox}
        onCancel={(id) => void cancelInboxItem(id)}
        onSendNow={(id) => void sendNow(id)}
        onMove={(index, delta) => void moveQueue(index, delta)}
        onClose={() => setQueueOpen(false)}
      />
      <WorkspaceManagerDialog
        open={managerOpen}
        workshops={workshops}
        onClose={() => setManagerOpen(false)}
        onChanged={async () => {
          await reloadWorkshops();
          await refreshSessions();
        }}
        onAdd={() => {
          setManagerOpen(false);
          setWorkshopOpen(true);
        }}
        onDeleted={(id) => {
          if (workshopId === id) setWorkshopId(null);
        }}
      />
      <WorkshopDialog
        open={workshopOpen}
        onClose={() => setWorkshopOpen(false)}
        defaults={{
          mcp: settings.defaultMcp,
          skills: settings.defaultSkills,
          plugins: settings.defaultPlugins,
          bundles: settings.defaultBundles ?? [],
          mode: settings.defaultMode === "redteam" ? "redteam" : undefined,
          memoryProjects: [],
        }}
        onCreate={addWorkshop}
      />
      <ImportSessionDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImport={importSession}
      />
      <TrashDialog
        open={trashOpen}
        items={trashItems}
        loading={trashLoading}
        onClose={() => setTrashOpen(false)}
        onRestore={(session) => setRestoreTarget(session)}
        onPurge={(session) => setPurgeTarget(session)}
      />
      <ConfirmDialog
        open={restoreTarget !== null}
        title="Pulihkan sesi"
        message={`Pulihkan sesi "${restoreTarget?.title ?? ""}" dari Sampah? Sesi akan muncul lagi di daftar chat.`}
        confirmLabel="Pulihkan"
        onConfirm={() => {
          if (restoreTarget) void restoreTrash(restoreTarget);
        }}
        onCancel={() => setRestoreTarget(null)}
      />
      <ConfirmDialog
        open={purgeTarget !== null}
        title="Hapus permanen"
        message={`Hapus permanen sesi "${purgeTarget?.title ?? ""}" dari hop? Tidak bisa dipulihkan lagi.`}
        confirmLabel="Hapus permanen"
        danger
        onConfirm={() => void purgeTrash()}
        onCancel={() => setPurgeTarget(null)}
      />
      <AdvancedDialog open={advancedOpen} onClose={() => setAdvancedOpen(false)} />
      <BackgroundDialog
        open={backgroundOpen}
        sessions={backgroundSessions}
        tools={runningTools}
        onClose={() => setBackgroundOpen(false)}
      />
      <RenameDialog
        key={renameTarget?.id ?? "none"}
        open={renameTarget !== null}
        initialTitle={renameTarget?.title ?? ""}
        onClose={() => setRenameTarget(null)}
        onRename={rename}
      />
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Pindahkan ke Sampah"
        message={`Pindahkan sesi "${deleteTarget?.title ?? ""}" ke Sampah? Bisa dipulihkan kapan saja.`}
        confirmLabel="Pindahkan"
        danger
        onConfirm={() => void remove()}
        onCancel={() => setDeleteTarget(null)}
      />
      <DiffDialog
        open={diffOpen}
        sessionId={activeId}
        directory={active?.directory}
        onClose={() => setDiffOpen(false)}
      />
      <ConfirmDialog
        open={modeConfirmOpen}
        title="Aktifkan mode Brutal?"
        message="Agent akan menerima instruksi red team agresif dan skill red-team untuk workspace/sesi ini: boleh mencoba payload/exploit/PoC tanpa banyak aturan. Proteksi aplikasi (konfirmasi aksi destruktif, redaksi secret) tetap aktif."
        confirmLabel="Aktifkan Brutal"
        danger
        onConfirm={() => void applyMode("redteam")}
        onCancel={() => setModeConfirmOpen(false)}
      />
    </div>
  );
}
