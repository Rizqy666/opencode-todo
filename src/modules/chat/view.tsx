import { useEffect, useState } from "react";
import { OctagonXIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  chatCreateSession,
  chatInterrupt,
  chatListSessions,
  chatMessages,
  chatSend,
  isTauri,
  type ChatMessage,
  type ChatSession,
} from "@/lib/invoke";
import { Composer } from "./Composer";
import { MessageThread } from "./MessageThread";
import { NewSessionDialog } from "./NewSessionDialog";
import { SessionList } from "./SessionList";

export default function ChatView() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(() => isTauri());
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);

  useEffect(() => {
    if (!isTauri()) return;
    const timer = window.setTimeout(() => {
      setLoadingSessions(true);
      chatListSessions(search)
        .then((list) => {
          setSessions(list);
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
        const list = await chatMessages(activeId);
        if (!stopped) {
          setMessages(list);
          setError(null);
        }
      } catch (err: unknown) {
        if (!stopped) setError(String(err));
      }
    };
    const initial = window.setTimeout(() => void tick(), 0);
    const interval = window.setInterval(() => void tick(), 1500);
    return () => {
      stopped = true;
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [activeId]);

  const active = sessions.find((s) => s.id === activeId) ?? null;
  const lastMessage = messages.at(-1);
  const waiting = lastMessage?.role === "user";

  const selectSession = (id: string) => {
    if (id === activeId) return;
    setActiveId(id);
    setMessages([]);
    setError(null);
  };

  const send = async (text: string) => {
    if (!activeId) return;
    try {
      await chatSend(activeId, text);
      const list = await chatMessages(activeId);
      setMessages(list);
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const interrupt = async () => {
    if (!activeId) return;
    try {
      await chatInterrupt(activeId);
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const create = async (title: string | null, directory: string | null) => {
    const session = await chatCreateSession(title, directory);
    setSessions((prev) => [session, ...prev]);
    setActiveId(session.id);
    setMessages([]);
    setError(null);
  };

  return (
    <div className="flex h-full min-h-0 gap-4">
      <SessionList
        sessions={sessions}
        activeId={activeId}
        loading={loadingSessions}
        search={search}
        onSearchChange={setSearch}
        onSelect={selectSession}
        onNew={() => setNewOpen(true)}
      />
      <section className="flex min-h-0 min-w-0 flex-1 flex-col rounded-xl bg-card ring-1 ring-foreground/10">
        {!activeId && (
          <div className="flex flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
            Pilih sesi di kiri atau buat sesi baru.
          </div>
        )}
        {activeId && (
          <>
            <header className="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-3">
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {active?.title ?? "Sesi"}
              </span>
              {active?.model && (
                <Badge variant="secondary" className="font-mono">
                  {active.model}
                </Badge>
              )}
              {active?.agent && <Badge variant="outline">{active.agent}</Badge>}
              {waiting && (
                <Button variant="destructive" size="sm" onClick={() => void interrupt()}>
                  <OctagonXIcon data-icon="inline-start" />
                  Interrupt
                </Button>
              )}
            </header>
            {error && (
              <div className="p-3 pb-0">
                <Alert variant="destructive">
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              </div>
            )}
            <MessageThread messages={messages} waiting={waiting} />
            <Composer disabled={!activeId} onSend={send} />
          </>
        )}
      </section>
      <NewSessionDialog open={newOpen} onClose={() => setNewOpen(false)} onCreate={create} />
    </div>
  );
}
