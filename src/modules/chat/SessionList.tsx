import {
  FileJsonIcon,
  FolderPlusIcon,
  GitForkIcon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  PlusIcon,
  SearchIcon,
  Settings2Icon,
  Trash2Icon,
  UnlinkIcon,
  ArchiveRestoreIcon,
  XIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import type { ChatSession, SearchHit, Workshop } from "@/lib/invoke";
import { ChatMessageHits } from "./ChatMessageHits";
import { formatSessionTime, groupSessionsByDay } from "./format";

type SessionListProps = {
  sessions: ChatSession[];
  activeId: string | null;
  loading: boolean;
  search: string;
  messageHits: SearchHit[];
  onSearchChange: (value: string) => void;
  onSelect: (id: string) => void;
  onNew: () => void;
  onNewWithFolder: () => void;
  onRename: (session: ChatSession) => void;
  onDelete: (session: ChatSession) => void;
  onFork: (session: ChatSession) => void;
  onPin: (session: ChatSession, pinned: boolean) => void;
  activeIds: string[];
  workshops: Workshop[];
  workshopId: string | null;
  onWorkshopChange: (id: string | null) => void;
  onAddWorkshop: () => void;
  onManageWorkshops: () => void;
  onOpenTrash: () => void;
  onImportSession: () => void;
  onMove: (session: ChatSession, workshop: Workshop) => void;
  onDetach: (session: ChatSession) => void;
};

export function SessionList({
  sessions,
  activeId,
  loading,
  search,
  messageHits,
  onSearchChange,
  onSelect,
  onNew,
  onNewWithFolder,
  onRename,
  onDelete,
  onFork,
  onPin,
  activeIds,
  workshops,
  workshopId,
  onWorkshopChange,
  onAddWorkshop,
  onManageWorkshops,
  onOpenTrash,
  onImportSession,
  onMove,
  onDetach,
}: SessionListProps) {
  const groups = groupSessionsByDay(sessions);

  return (
    <div className="flex w-full min-h-0 flex-col gap-3">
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
          placeholder="Cari sesi atau isi pesan..."
          className="pl-8"
        />
      </div>
      <ChatMessageHits hits={messageHits} onSelect={onSelect} />
      <div className="flex items-center gap-1">
        <Select
          value={workshopId ?? "all"}
          onValueChange={(next) => onWorkshopChange(next === "all" ? null : String(next))}
        >
          <SelectTrigger size="sm" className="flex-1">
            <SelectValue placeholder="Semua ruang kerja" className="truncate">
              {workshops.find((workshop) => workshop.id === workshopId)?.name ?? "Semua workspace"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">Semua ruang kerja</SelectItem>
              {workshops.map((workshop) => (
                <SelectItem key={workshop.id} value={workshop.id}>
                  {workshop.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        {workshopId !== null && (
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => onWorkshopChange(null)}
            aria-label="Lepas filter ruang kerja"
            title="Tampilkan semua ruang kerja"
          >
            <XIcon />
          </Button>
        )}
        <Button
          variant="outline"
          size="icon-sm"
          onClick={onAddWorkshop}
          aria-label="Ruang kerja baru"
          title="Tambah ruang kerja"
        >
          <PlusIcon />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={onManageWorkshops}
          aria-label="Kelola ruang kerja"
          title="Kelola ruang kerja (ubah / hapus)"
        >
          <Settings2Icon />
        </Button>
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
            {groups.map((group) => (
              <div key={group.key} className="flex flex-col gap-1">
                <div className="px-1 pt-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                  {group.label}
                </div>
                {group.sessions.map((session) => {
                  const workspace = session.detached
                    ? undefined
                    : workshops.find((item) => item.path === session.directory);
                  const displayTitle = workspace
                    ? `${session.title} (${workspace.name})`
                    : session.title;
                  return (
                    <div key={session.id} className="group/row relative">
                      <button
                        type="button"
                        onClick={() => onSelect(session.id)}
                        className={cn(
                          "flex w-full flex-col gap-0.5 rounded-lg border py-2 pr-11 pl-2.5 text-left transition-colors",
                          session.id === activeId
                            ? "border-primary/30 bg-primary/10 text-foreground"
                            : "border-transparent hover:border-border hover:bg-muted/70",
                        )}
                      >
                        <span className="flex w-full items-center gap-1.5">
                          {session.pinned && <PinIcon className="size-3 shrink-0 text-primary" />}
                          <span className="w-full truncate text-sm font-medium">
                            {displayTitle}
                          </span>
                        </span>
                        <span className="flex w-full items-center gap-2 text-xs text-muted-foreground">
                          <span className="min-w-0 flex-1 truncate font-mono">
                            {session.model ?? "—"}
                          </span>
                          {activeIds.includes(session.id) && (
                            <Spinner className="size-3 shrink-0 text-primary" />
                          )}
                          <span className="shrink-0">{formatSessionTime(session.updatedAt)}</span>
                        </span>
                      </button>
                      <div className="absolute top-1/2 right-1.5 -translate-y-1/2 opacity-60 transition-opacity group-focus-within/row:opacity-100 group-hover/row:opacity-100">
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="hover:bg-background/80"
                                aria-label="Menu sesi"
                              />
                            }
                          >
                            <MoreHorizontalIcon />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuGroup>
                              <DropdownMenuItem onClick={() => onRename(session)}>
                                <PencilIcon />
                                Ganti nama
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => onPin(session, !session.pinned)}>
                                {session.pinned ? <PinOffIcon /> : <PinIcon />}
                                {session.pinned ? "Lepas sematan" : "Sematkan"}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => onFork(session)}>
                                <GitForkIcon />
                                Duplikat (fork)
                              </DropdownMenuItem>
                              {(session.directory || session.detached) && (
                                <DropdownMenuItem onClick={() => onDetach(session)}>
                                  <UnlinkIcon />
                                  {session.detached
                                    ? "Pasang lagi label workspace"
                                    : "Lepas dari ruang kerja"}
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSub>
                                <DropdownMenuSubTrigger>
                                  Pindahkan ke ruang kerja
                                </DropdownMenuSubTrigger>
                                <DropdownMenuSubContent>
                                  {workshops.length === 0 ? (
                                    <DropdownMenuItem disabled>
                                      Belum ada ruang kerja
                                    </DropdownMenuItem>
                                  ) : (
                                    workshops.map((workshop) => (
                                      <DropdownMenuItem
                                        key={workshop.id}
                                        onClick={() => onMove(session, workshop)}
                                      >
                                        {workshop.name}
                                      </DropdownMenuItem>
                                    ))
                                  )}
                                </DropdownMenuSubContent>
                              </DropdownMenuSub>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => onDelete(session)}
                              >
                                <Trash2Icon />
                                Hapus
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </ScrollArea>
      )}
      <div className="flex flex-col gap-1">
        <Button
          variant="ghost"
          size="sm"
          className="justify-start text-muted-foreground"
          onClick={onNewWithFolder}
        >
          <FolderPlusIcon data-icon="inline-start" />
          Sesi dengan folder…
        </Button>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 justify-start"
            onClick={onOpenTrash}
            title="Pulihkan chat yang dihapus"
          >
            <ArchiveRestoreIcon data-icon="inline-start" />
            Sampah
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="flex-1 justify-start"
            onClick={onImportSession}
            title="Impor sesi dari JSON hop"
          >
            <FileJsonIcon data-icon="inline-start" />
            Impor sesi
          </Button>
        </div>
      </div>
    </div>
  );
}