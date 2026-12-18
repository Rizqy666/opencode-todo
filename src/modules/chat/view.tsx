import { useEffect, useState } from "react";
import { OctagonXIcon, SparklesIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  chatAgents,
  chatCreateSession,
  chatInterrupt,
  chatListSessions,
  chatMessages,
  chatSend,
  chatSetAgent,
  isTauri,
  type ChatAgent,
  type ChatMessage,
  type ChatSession,
} from "@/lib/invoke";
import { Composer } from "./Composer";
import { MessageThread } from "./MessageThread";
import { NewSessionDialog } from "./NewSessionDialog";
import { SessionList } from "./SessionList";

const SUGGESTIONS = [
  "Buatkan halaman login",
  "Buat plan fitur auth",
  "Jelaskan struktur project ini",
];

function AgentPicker({
  agents,
  value,
  onChange,
}: {
  agents: ChatAgent[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value} onValueChange={(next) => typeof next === "string" && onChange(next)}>
      <SelectTrigger size="sm" className="w-32">
        <SelectValue placeholder="Agent" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {agents.map((agent) => (
            <SelectItem key={agent.id} value={agent.id}>
              {agent.name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export default function ChatView() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(() => isTauri());
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [agents, setAgents] = useState<ChatAgent[]>([]);
  const [agent, setAgent] = useState("build");
  const [freshChat, setFreshChat] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);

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
          setError(null);
          if (!activeId && !freshChat && list.length > 0) setActiveId(list[0].id);
        })
        .catch((err: unknown) => setError(String(err)))
        .finally(() => setLoadingSessions(false));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, activeId, freshChat]);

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

  const refreshSessions = async () => {
    const list = await chatListSessions(search);
    setSessions(list);
  };

  const selectSession = (id: string) => {
    setActiveId(id);
    setFreshChat(false);
    setMessages([]);
    setError(null);
  };

  const startFreshChat = () => {
    setActiveId(null);
    setFreshChat(true);
    setMessages([]);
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
        setFreshChat(false);
      }
      await chatSend(sessionId, text);
      const [list] = await Promise.all([chatMessages(sessionId), refreshSessions()]);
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

  const create = async (title: string | null, directory: string | null, agentId: string | null) => {
    const session = await chatCreateSession(title, directory, agentId);
    setSessions((prev) => [session, ...prev]);
    setActiveId(session.id);
    setFreshChat(false);
    setMessages([]);
    setError(null);
  };

  const currentAgent = active?.agent ?? agent;
  const showEmpty = activeId === null;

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
            <div className="flex w-full flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">Agent</span>
                <AgentPicker
                  agents={agents}
                  value={currentAgent}
                  onChange={(next) => void changeAgent(next)}
                />
              </div>
              <Composer disabled={false} onSend={send} placeholder="Tulis pesan untuk hop…" />
            </div>
          </div>
        )}

        {!showEmpty && (
          <>
            <header className="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2.5">
              <span className="min-w-0 flex-1 truncate text-sm font-medium">
                {active?.title ?? "Sesi"}
              </span>
              {active?.model && (
                <Badge variant="secondary" className="font-mono">
                  {active.model}
                </Badge>
              )}
              <AgentPicker
                agents={agents}
                value={currentAgent}
                onChange={(next) => void changeAgent(next)}
              />
              {waiting && (
                <Button variant="destructive" size="sm" onClick={() => void interrupt()}>
                  <OctagonXIcon data-icon="inline-start" />
                  Interrupt
                </Button>
              )}
            </header>
            <MessageThread messages={messages} waiting={waiting} />
            <Composer disabled={false} onSend={send} placeholder="Tulis pesan untuk hop…" />
          </>
        )}
      </section>

      <NewSessionDialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        onCreate={create}
        agents={agents}
      />
    </div>
  );
}
