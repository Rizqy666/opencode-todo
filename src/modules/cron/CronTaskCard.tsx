import { PauseIcon, PlayIcon, SquareIcon, TimerIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { CronTask } from "@/lib/invoke";
import { cn } from "@/lib/utils";
import {
  countdownLabel,
  formatDateTime,
  isFailed,
  resultInfo,
  stateLabel,
  triggerSummary,
} from "./format";

type CronTaskCardProps = {
  task: CronTask;
  busy: boolean;
  onRun: (task: CronTask) => void;
  onSetEnabled: (task: CronTask, enabled: boolean) => void;
  onStop: (task: CronTask) => void;
};

export function CronTaskCard({ task, busy, onRun, onSetEnabled, onStop }: CronTaskCardProps) {
  const running = task.state === "Running";
  const disabled = task.state === "Disabled";
  const result = resultInfo(task.lastTaskResult);
  const failed = isFailed(task);
  const command = task.actions
    .map((action) => [action.execute, action.arguments].filter(Boolean).join(" "))
    .filter(Boolean)
    .join(" ; ");

  return (
    <Card size="sm" className={cn(running && "ring-primary/40", failed && "border-destructive/40")}>
      <CardContent className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2">
            <span
              className={cn(
                "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md",
                running
                  ? "bg-primary/15 text-primary"
                  : failed
                    ? "bg-destructive/10 text-destructive"
                    : "bg-muted text-muted-foreground",
              )}
            >
              {running ? (
                <span className="relative flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
                </span>
              ) : (
                <TimerIcon className="size-3.5" />
              )}
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
                {task.name}
                <Badge variant={running ? "default" : failed ? "destructive" : "secondary"}>
                  {stateLabel(task.state)}
                </Badge>
              </span>
              <span className="font-mono text-[11px] break-all text-muted-foreground">
                {task.path}
                {task.description ? ` · ${task.description}` : ""}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              disabled={busy || running}
              onClick={() => onRun(task)}
            >
              <PlayIcon data-icon="inline-start" />
              {running ? "Berjalan…" : "Jalankan"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              onClick={() => onSetEnabled(task, disabled)}
            >
              {disabled ? (
                <PlayIcon data-icon="inline-start" />
              ) : (
                <PauseIcon data-icon="inline-start" />
              )}
              {disabled ? "Lanjutkan" : "Jeda"}
            </Button>
            {running && (
              <Button
                size="sm"
                variant="destructive"
                disabled={busy}
                onClick={() => onStop(task)}
              >
                <SquareIcon data-icon="inline-start" />
                Stop
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-0.5 rounded-md border bg-muted/20 px-2.5 py-1.5">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Terakhir jalan
            </span>
            <span className="font-mono text-[11px]">{formatDateTime(task.lastRunTime)}</span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-md border bg-muted/20 px-2.5 py-1.5">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Hasil terakhir
            </span>
            <span
              className={cn(
                "font-mono text-[11px]",
                !result.ok && "text-destructive",
                result.warning && "text-amber-600 dark:text-amber-400",
                result.ok && "text-emerald-600 dark:text-emerald-400",
              )}
            >
              {result.label}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-md border bg-muted/20 px-2.5 py-1.5">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Jalan berikutnya
            </span>
            <span className="font-mono text-[11px]">
              {formatDateTime(task.nextRunTime)}
              {task.nextRunTime && (
                <span className="ml-1 text-muted-foreground">
                  ({countdownLabel(task.nextRunTime)})
                </span>
              )}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 rounded-md border bg-muted/20 px-2.5 py-1.5">
            <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Jadwal
            </span>
            <span className="truncate text-[11px]" title={triggerSummary(task.triggers)}>
              {triggerSummary(task.triggers)}
            </span>
          </div>
        </div>

        {command && (
          <p
            className="truncate rounded-md bg-muted/30 px-2.5 py-1.5 font-mono text-[11px] text-muted-foreground"
            title={command}
          >
            {command}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
