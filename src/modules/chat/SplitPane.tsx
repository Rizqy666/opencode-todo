import { useCallback, useEffect, useState } from "react";
import { XIcon } from "lucide-react";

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
  chatActive,
  chatInterrupt,
  chatMessages,
  chatSend,
  isTauri,
  type ChatFileInput,
  type ChatMessage,
  type ChatSession,
} from "@/lib/invoke";
import { mergeLatest } from "./chatUtils";
import { Composer } from "./Composer";
import { MessageThread } from "./MessageThread";

type SplitPaneProps = {
  sessions: ChatSession[];
  sessionId: string | null;
  onPick: (id: string) => void;
  onClose: () => void;
};

export function SplitPane({ sessions, sessionId, onPick, onClose }: SplitPaneProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(false);

  const refresh = useCallback(async () => {
    if (!sessionId || !isTauri()) return;
    try {
      const [page, running] = await Promise.all([
        chatMessages(sessionId),
        chatActive().catch(() => [] as string[]),
      ]);
      setMessages((prev) => mergeLatest(prev, page.messages));
      setActive(running.includes(sessionId));
    } catch {
      // abaikan error sementara
    }
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) {
      const clearTimer = window.setTimeout(() => setMessages([]), 0);
      return () => window.clearTimeout(clearTimer);
    }
    const initial = window.setTimeout(() => {
      setMessages([]);
      setLoading(true);
      void refresh().finally(() => setLoading(false));
    }, 0);
    const timer = window.setInterval(() => void refresh(), 1500);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [sessionId, refresh]);

  const send = async (text: string, files: ChatFileInput[] = []) => {
    if (!sessionId) return;
    await chatSend(sessionId, text, files);
    await refresh();
  };

  const waiting = messages.at(-1)?.role === "user";
  const running = active || waiting;
  const hasOther = sessions.some((session) => session.id !== sessionId);

  return (
    <aside className="flex min-h-0 w-full min-w-0 flex-1 flex-col rounded-xl bg-card ring-1 ring-foreground/10 lg:w-[46%] lg:flex-none lg:shrink-0">
      <div className="flex shrink-0 items-center gap-2 border-b px-3 py-2">
        <span className="text-xs font-medium">Split view</span>
        <Select
          value={sessionId ?? ""}
          onValueChange={(next) => typeof next === "string" && onPick(next)}
        >
          <SelectTrigger size="sm" className="h-7 min-w-0 flex-1 text-xs">
            <SelectValue placeholder="Pilih sesi">
              {sessions.find((session) => session.id === sessionId)?.title ?? "Pilih sesi"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} sideOffset={4} className="max-h-72">
            <SelectGroup>
              {sessions.map((session) => (
                <SelectItem key={session.id} value={session.id}>
                  {session.title}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Tutup split view">
          <XIcon />
        </Button>
      </div>
      {sessionId ? (
        <>
          <MessageThread messages={messages} waiting={waiting} loading={loading} />
          <Composer
            key={`split-${sessionId}`}
            disabled={false}
            running={running}
            onSend={send}
            onStop={() => {
              if (sessionId) void chatInterrupt(sessionId).then(() => refresh()).catch(() => {});
            }}
            commands={[]}
            draftKey={`split-${sessionId}`}
            placeholder="Kirim pesan ke sesi split…"
          />
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-muted-foreground">
          {hasOther
            ? "Pilih sesi di dropdown untuk dibuka berdampingan."
            : "Belum ada sesi lain. Buat sesi baru dulu."}
        </div>
      )}
    </aside>
  );
}
