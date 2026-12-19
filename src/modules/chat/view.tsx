import { useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { DownloadIcon, PanelLeftIcon, PinIcon, SparklesIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { toast } from "@/components/ui/toast";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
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
  chatDiff,
  chatInbox,
  chatInterrupt,
  chatMoveSession,
  chatReorderInbox,
  chatSetInboxDelivery,
  chatListSessions,
  chatMessages,
  chatMessagesPage,
  chatPin,
  chatRename,
  chatSend,
  chatSetAgent,
  chatTrashList,
  chatTrashPurge,
  chatTrashRestore,
  isTauri,
  workshopAdd,
  workshopList,
  type ChatAgent,
  type ChatCommand,
  type ChatFileInput,
  type ChatMessage,
  type ChatSession,
  type ContextUsage,
  type InboxItem,
  type Workshop,
  type WorkshopAdvanced,
} from "@/lib/invoke";
import { AdvancedDialog } from "./AdvancedDialog";
import { BackgroundDialog } from "./BackgroundDialog";
import { ChatToolbar } from "./ChatToolbar";
import { buildChatMarkdown } from "./format";
import { notify } from "@/lib/notify";
import { useAppSettings } from "@/lib/settings";
import { Composer } from "./Composer";
import { DiffDialog } from "./DiffDialog";
import { MessageThread } from "./MessageThread";
import { NewSessionDialog } from "./NewSessionDialog";
import { QueueDialog } from "./QueueDialog";
import { RenameDialog } from "./RenameDialog";
import { SessionList } from "./SessionList";
import { TrashDialog } from "./TrashDialog";
import { WorkshopDialog } from "./WorkshopDialog";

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
  const [workshopId, setWorkshopId] = useState<string | null>(null);
  const [workshopOpen, setWorkshopOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [backgroundOpen, setBackgroundOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [trashItems, setTrashItems] = useState<ChatSession[]>([]);
  const [trashLoading, setTrashLoading] = useState(false);
  const [purgeTarget, setPurgeTarget] = useState<ChatSession | null>(null);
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
        const [page, active, queue] = await Promise.all([
          chatMessages(activeId),
          chatActive(),
          chatInbox(activeId),
        ]);
        if (stopped) return;
        setMessages((prev) => mergeLatest(prev, page.messages));
        setOlderCursor((prev) => (prev === null ? (page.previousCursor ?? null) : prev));
        setMessagesLoading(false);
        setActiveIds(active);
        setInbox(queue);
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
    ? sessions.filter((session) => session.directory === selectedWorkshop.path)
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
      const before = viewport.scrollTop;
      const restore = () => {
        if (viewport.scrollTop < before - 60) viewport.scrollTop = before;
      };
      window.setTimeout(restore, 0);
      window.setTimeout(restore, 120);
      window.setTimeout(restore, 320);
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
        setSessions((prev) => [created, ...prev]);
        setActiveId(created.id);
        setMessagesLoading(true);
      }
      localStorage.setItem(LAST_SESSION_KEY, sessionId);
      const delivery = running ? "queue" : undefined;
      const slash = text.match(/^\/(\S+)\s?([\s\S]*)$/);
      if (slash && slash[1].toLowerCase() === "compact") {
        await chatCompact(sessionId, delivery);
      } else if (slash) {
        await chatCommand(sessionId, slash[1], slash[2] ?? "", files, delivery);
      } else {
        await chatSend(sessionId, text, files, delivery);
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
        prev.map((item) => (item.id === session.id ? { ...item, directory: workshop.path } : item)),
      );
    } catch (err: unknown) {
      setError(String(err));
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
    setWorkshopId(workshop.id);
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
  const activeWorkshop = workshops.find((workshop) => workshop.path === active?.directory);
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
    onPin: (session: ChatSession, pinned: boolean) => void pin(session, pinned),
    activeIds,
    workshops,
    workshopId,
    onWorkshopChange: setWorkshopId,
    onAddWorkshop: () => setWorkshopOpen(true),
    onOpenTrash: () => void openTrash(),
    onMove: (session: ChatSession, workshop: Workshop) => void moveSession(session, workshop),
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
              {activeWorkshop?.advanced && (
                <Badge variant="outline" className="hidden text-[10px] sm:inline-flex">
                  {[
                    activeWorkshop.advanced.mcp.length
                      ? `${activeWorkshop.advanced.mcp.length} MCP`
                      : "",
                    activeWorkshop.advanced.skills.length
                      ? `${activeWorkshop.advanced.skills.length} skill`
                      : "",
                    activeWorkshop.advanced.plugins.length
                      ? `${activeWorkshop.advanced.plugins.length} plugin`
                      : "",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </Badge>
              )}
              {active?.model && (
                <Badge variant="secondary" className="font-mono">
                  {active.model}
                </Badge>
              )}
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
              >
                <DownloadIcon />
              </Button>
            </header>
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
            <Composer
              disabled={false}
              running={running}
              onSend={send}
              onStop={() => void stop()}
              commands={commands}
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
      <WorkshopDialog
        open={workshopOpen}
        onClose={() => setWorkshopOpen(false)}
        defaults={{
          mcp: settings.defaultMcp,
          skills: settings.defaultSkills,
          plugins: settings.defaultPlugins,
        }}
        onCreate={addWorkshop}
      />
      <TrashDialog
        open={trashOpen}
        items={trashItems}
        loading={trashLoading}
        onClose={() => setTrashOpen(false)}
        onRestore={(session) => void restoreTrash(session)}
        onPurge={(session) => setPurgeTarget(session)}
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
    </div>
  );
}
