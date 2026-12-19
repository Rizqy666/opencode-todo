import {
  ArrowDownIcon,
  ArrowUpIcon,
  MessageSquareIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import type { Todo, TodoStatus } from "@/lib/invoke";

type TodoCardProps = {
  todo: Todo;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onRetry?: () => void;
  onDelete?: () => void;
  onOpenChat?: () => void;
};

const BADGE_VARIANT: Record<TodoStatus, "default" | "secondary" | "destructive" | "outline"> = {
  pending: "secondary",
  running: "default",
  done: "default",
  failed: "destructive",
  blocked: "outline",
  cancelled: "secondary",
};

const STATUS_LABEL: Record<TodoStatus, string> = {
  pending: "Menunggu",
  running: "Berjalan",
  done: "Selesai",
  failed: "Gagal",
  blocked: "Terblokir",
  cancelled: "Dibatalkan",
};

export function TodoCard({
  todo,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onRetry,
  onDelete,
  onOpenChat,
}: TodoCardProps) {
  const canRetry = ["failed", "blocked", "cancelled"].includes(todo.status);

  return (
    <Card size="sm" className={cn(todo.status === "running" && "ring-primary/50")}>
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-sm leading-snug font-medium break-words">{todo.title}</span>
            <span className="flex flex-wrap items-center gap-1">
              <Badge variant={BADGE_VARIANT[todo.status]}>{STATUS_LABEL[todo.status]}</Badge>
              {todo.priority === 2 && (
                <Badge variant="outline" className="border-warning/40 text-warning">
                  tinggi
                </Badge>
              )}
              {todo.priority === 0 && <Badge variant="outline">rendah</Badge>}
            </span>
          </div>
          <div className="flex shrink-0 flex-col gap-1">
            {onMoveUp && onMoveDown && (
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={!canMoveUp}
                  onClick={onMoveUp}
                  aria-label="Naikkan"
                >
                  <ArrowUpIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  disabled={!canMoveDown}
                  onClick={onMoveDown}
                  aria-label="Turunkan"
                >
                  <ArrowDownIcon />
                </Button>
              </div>
            )}
            {canRetry && onRetry && (
              <Button variant="ghost" size="icon-xs" onClick={onRetry} aria-label="Retry">
                <RotateCcwIcon />
              </Button>
            )}
            {onDelete && (
              <Button
                variant="ghost"
                size="icon-xs"
                disabled={todo.status === "running"}
                onClick={onDelete}
                aria-label="Hapus"
              >
                <Trash2Icon />
              </Button>
            )}
          </div>
        </div>
        <div className="truncate font-mono text-[11px] text-muted-foreground">
          {todo.projectDir}
        </div>
        <p className="line-clamp-3 text-xs text-muted-foreground">{todo.prompt}</p>
        {(todo.model || todo.agent) && (
          <p className="truncate font-mono text-[11px] text-muted-foreground">
            {[todo.model, todo.agent].filter(Boolean).join(" · ")}
          </p>
        )}
        {todo.sessionId && onOpenChat && (
          <Button variant="outline" size="sm" className="w-fit" onClick={onOpenChat}>
            <MessageSquareIcon data-icon="inline-start" />
            Buka chat
          </Button>
        )}
        {todo.error && <p className="text-xs break-words text-destructive">{todo.error}</p>}
        {todo.outputSummary && (
          <Collapsible>
            <CollapsibleTrigger className="text-xs text-muted-foreground hover:text-foreground">
              Lihat output
            </CollapsibleTrigger>
            <CollapsibleContent>
              <pre className="mt-1 max-h-40 overflow-auto rounded-lg bg-muted p-2 font-mono text-[11px] whitespace-pre-wrap">
                {todo.outputSummary}
              </pre>
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  );
}
