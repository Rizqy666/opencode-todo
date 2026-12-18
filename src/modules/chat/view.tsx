import { useEffect, useState } from "react";
import { PinIcon, SparklesIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  chatActive,
  chatAgents,
  chatContextUsage,
  chatCreateSession,
  chatDelete,
  chatInterrupt,
  chatListSessions,
  chatMessages,
  chatPin,
  chatRename,
  chatSend,
  chatSetAgent,
  isTauri,
  type ChatAgent,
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
const POLL_MS = 2000;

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
  const [recentSessionId, setRecentSessionId] = useState<string | null>(null);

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

  const active = sessions.find((s) => s.id === activeId) ?? null;
  const lastMessage = messages.at(-1);
  const waiting = lastMessage?.role === "user";
  const running = (activeId !== null && activeIds.includes(activeId)) || waiting;

  const refreshSessions = async () => {
    const list = await chatListSessions(search);
    setSessions(list);
  };

  const selectSession = (id: string) => {
    setActiveId(id);
    setMessages([]);
    setUsage(null);
    setError(null);
  };

  const startFreshChat = () => {
    setActiveId(null);
    setMessages([]);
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

  const send = async (text: string) => {
    try {
      let sessionId = activeId;
      if (!sessionId) {
        const created = await chatCreateSession(text.slice(0, 60), null, agent || null);
        sessionId = created.id;
        setSessions((prev) => [created, ...prev]);
        setActiveId(created.id);
      }
      await chatSend(sessionId, text);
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
            </header>
            <MessageThread messages={messages} waiting={waiting} />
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
