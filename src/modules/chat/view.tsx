import { useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { PinIcon, SparklesIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  chatActive,
  chatAgents,
  chatContextUsage,
  chatCreateSession,
  chatDelete,
  chatDiff,
  chatInterrupt,
  chatListSessions,
  chatMessages,
  chatPin,
  chatRename,
  chatSend,
  chatSetAgent,
  isTauri,
  type ChatAgent,
  type ChatFileInput,
  type ChatMessage,
  type ChatSession,
  type ContextUsage,
} from "@/lib/invoke";
import { ChatToolbar } from "./ChatToolbar";
import { Composer } from "./Composer";
import { DiffDialog } from "./DiffDialog";
import { MessageThread } from "./MessageThread";
import { NewSessionDialog } from "./NewSessionDialog";
import { RenameDialog } from "./RenameDialog";
import { SessionList } from "./SessionList";

const SUGGESTIONS = [
  "Buatkan halaman login",
  "Buat plan fitur auth",
  "Jelaskan struktur project ini",
];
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
  const [diff, setDiff] = useState<unknown>(null);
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
        const [list, active] = await Promise.all([chatMessages(activeId), chatActive()]);
        if (stopped) return;
        setMessages(list);
        setMessagesLoading(false);
        setActiveIds(active);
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
    const unlisten = listen<{ type?: string }>("hop:event", () => {
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (disposed) return;
        if (activeId) {
          chatMessages(activeId)
            .then((list) => {
              if (!disposed) setMessages(list);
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
      }, 250);
    });
    return () => {
      disposed = true;
      if (timer) window.clearTimeout(timer);
      void unlisten.then((fn) => fn());
    };
  }, [activeId, search]);

  const active = sessions.find((s) => s.id === activeId) ?? null;
  const lastMessage = messages.at(-1);
  const waiting = lastMessage?.role === "user";
  const running = (activeId !== null && activeIds.includes(activeId)) || waiting;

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
    setDiff(null);
    setUsage(null);
    setError(null);
  };

  const startFreshChat = () => {
    setActiveId(null);
    localStorage.removeItem(LAST_SESSION_KEY);
    setMessages([]);
    setMessagesLoading(false);
    setDiff(null);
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
      await chatSend(sessionId, text, files);
      const [list] = await Promise.all([chatMessages(sessionId), refreshSessions()]);
      setMessages(list);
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

  const currentAgent = active?.agent ?? agent;
  const showEmpty = activeId === null;
  const recentSession = sessions.find((session) => session.id === recentSessionId) ?? null;

  return (
    <div className="flex h-full min-h-0 gap-4">
      <SessionList
        sessions={sessions}
        activeId={activeId}
        loading={loadingSessions}
        search={search}
        onSearchChange={setSearch}
        onSelect={selectSession}
        onNew={startFreshChat}
        onNewWithFolder={() => setNewOpen(true)}
        onRename={setRenameTarget}
        onDelete={setDeleteTarget}
        onPin={(session, pinned) => void pin(session, pinned)}
        activeIds={activeIds}
      />

      <section className="flex min-h-0 min-w-0 flex-1 flex-col rounded-xl bg-card ring-1 ring-foreground/10">
        {error && (
          <div className="p-3 pb-0">
            <Alert variant="destructive">
              <AlertTitle>Error</AlertTitle>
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
            <div className="flex w-full flex-col">
              <ChatToolbar
                agents={agents}
                agent={currentAgent}
                onAgentChange={(next) => void changeAgent(next)}
                usage={null}
                onOpenDiff={() => setDiffOpen(true)}
                showDiff={false}
              />
              <Composer disabled={false} running={false} onSend={send} onStop={() => void stop()} />
            </div>
          </div>
        )}

        {!showEmpty && (
          <>
            <header className="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2.5">
              {active?.pinned && <PinIcon className="size-3.5 text-primary" />}
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {active?.title ?? "Sesi"}
              </span>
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
            </header>
            <MessageThread
              messages={messages}
              waiting={waiting}
              loading={messagesLoading}
              diff={diff}
            />
            <ChatToolbar
              agents={agents}
              agent={currentAgent}
              onAgentChange={(next) => void changeAgent(next)}
              usage={usage}
              onOpenDiff={() => setDiffOpen(true)}
              showDiff={activeId !== null}
            />
            <Composer disabled={false} running={running} onSend={send} onStop={() => void stop()} />
          </>
        )}
      </section>

      <NewSessionDialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreate={create}
        agents={agents}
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
        title="Hapus sesi"
        message={`Hapus sesi "${deleteTarget?.title ?? ""}"? Riwayat chat ini akan hilang.`}
        confirmLabel="Hapus"
        danger
        onConfirm={() => void remove()}
        onCancel={() => setDeleteTarget(null)}
      />
      <DiffDialog open={diffOpen} sessionId={activeId} onClose={() => setDiffOpen(false)} />
    </div>
  );
}
