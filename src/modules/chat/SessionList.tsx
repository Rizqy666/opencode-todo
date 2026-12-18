import { FolderPlusIcon, MessageSquareIcon, PlusIcon, SearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { ChatSession } from "@/lib/invoke";
import { formatSessionTime } from "./format";

type SessionListProps = {
  sessions: ChatSession[];
  activeId: string | null;
  loading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  onSelect: (id: string) => void;
  onNew: () => void;
  onNewWithFolder: () => void;
};

export function SessionList({
  sessions,
  activeId,
  loading,
  search,
  onSearchChange,
  onSelect,
  onNew,
  onNewWithFolder,
}: SessionListProps) {
  return (
    <div className="flex w-72 shrink-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-semibold tracking-tight">Chat</h1>
        <Button size="icon-sm" variant="outline" onClick={onNew} aria-label="Chat baru">
          <PlusIcon />
        </Button>
      </div>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Cari sesi..."
          className="pl-8"
        />
      </div>
      {loading && (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      )}
      {!loading && sessions.length === 0 && (
        <Empty className="border border-dashed p-4">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MessageSquareIcon />
            </EmptyMedia>
            <EmptyTitle>Belum ada sesi</EmptyTitle>
            <EmptyDescription>Mulai percakapan baru dengan hop.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {!loading && sessions.length > 0 && (
        <ScrollArea className="min-h-0 flex-1">
          <div className="flex flex-col gap-1 pr-2">
            {sessions.map((session) => (
              <button
                key={session.id}
                type="button"
                onClick={() => onSelect(session.id)}
                className={cn(
                  "flex w-full flex-col gap-0.5 rounded-lg border border-transparent px-2.5 py-2 text-left transition-colors",
                  session.id === activeId
                    ? "border-primary/20 bg-primary/10 text-foreground"
                    : "hover:bg-muted",
                )}
              >
                <span className="w-full truncate text-sm font-medium">{session.title}</span>
                <span className="flex w-full items-center gap-2 text-xs text-muted-foreground">
                  <span className="min-w-0 flex-1 truncate font-mono">{session.model ?? "—"}</span>
                  <span className="shrink-0">{formatSessionTime(session.updatedAt)}</span>
                </span>
              </button>
            ))}
          </div>
        </ScrollArea>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="justify-start text-muted-foreground"
        onClick={onNewWithFolder}
      >
        <FolderPlusIcon data-icon="inline-start" />
        Sesi dengan folder…
      </Button>
    </div>
  );
}
