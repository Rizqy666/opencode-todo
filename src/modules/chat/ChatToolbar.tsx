import { ActivityIcon, GitBranchIcon, ListOrderedIcon, SlidersHorizontalIcon } from "lucide-react";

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
import { AgentModeSwitch } from "@/components/AgentModeSwitch";
import type { AgentMode } from "@/lib/agent-mode";
import type { ChatAgent, ContextUsage, ModelOption } from "@/lib/invoke";
import { formatTokens } from "./format";

type ChatToolbarProps = {
  agents: ChatAgent[];
  agent: string;
  onAgentChange: (value: string) => void;
  usage: ContextUsage | null;
  onOpenDiff: () => void;
  showDiff: boolean;
  branch: string;
  queueCount: number;
  onOpenQueue: () => void;
  onOpenAdvanced: () => void;
  running: boolean;
  runningTools: string[];
  backgroundCount: number;
  onOpenBackground: () => void;
  mode?: AgentMode;
  onModeChange?: (mode: AgentMode) => void;
  models?: ModelOption[];
  model?: string;
  onModelChange?: (value: string) => void;
};

export function ChatToolbar({
  agents,
  agent,
  onAgentChange,
  usage,
  onOpenDiff,
  showDiff,
  branch,
  queueCount,
  onOpenQueue,
  onOpenAdvanced,
  running,
  runningTools,
  backgroundCount,
  onOpenBackground,
  mode,
  onModeChange,
  models,
  model,
  onModelChange,
}: ChatToolbarProps) {
  const percent =
    usage && usage.limit > 0 ? Math.round((usage.estimatedTotal / usage.limit) * 100) : 0;

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {running && (
        <Badge variant="outline" className="gap-1.5 px-1.5">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
          <span className="text-[10px]">berjalan</span>
          {runningTools.length > 0 && (
            <span className="max-w-24 truncate font-mono text-[10px] text-muted-foreground">
              {runningTools.slice(0, 1).join(", ")}
            </span>
          )}
        </Badge>
      )}

      {models && models.length > 0 && model && onModelChange && (
        <Select
          value={model}
          onValueChange={(next) => typeof next === "string" && onModelChange(next)}
        >
          <SelectTrigger size="sm" className="h-7 max-w-56 font-mono text-[11px]" title={model}>
            <SelectValue placeholder="Pilih model" />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false} sideOffset={4} className="max-h-72 overscroll-contain">
            <SelectGroup>
              {models.map((item) => {
                const value = `${item.providerId}/${item.modelId}`;
                return (
                  <SelectItem key={value} value={value} title={value}>
                    <span className="marquee-on-hover max-w-44">
                      <span>{value}</span>
                    </span>
                  </SelectItem>
                );
              })}
              {!models.some((item) => `${item.providerId}/${item.modelId}` === model) && (
                <SelectItem value={model} title={model}>
                  <span className="marquee-on-hover max-w-44">
                    <span>{model}</span>
                  </span>
                </SelectItem>
              )}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}

      <Select
        value={agent}
        onValueChange={(next) => typeof next === "string" && onAgentChange(next)}
      >
        <SelectTrigger size="sm" className="h-7 w-24 text-xs">
          <SelectValue placeholder="Agen" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {agents.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      {mode && onModeChange && <AgentModeSwitch mode={mode} onChange={onModeChange} />}

      {branch && (
        <Badge
          variant="outline"
          className="max-w-32 gap-1 px-1.5 font-mono text-[10px]"
          title={branch}
        >
          <GitBranchIcon className="size-3 shrink-0" />
          <span className="truncate">{branch}</span>
        </Badge>
      )}

      {usage && (
        <Badge variant="outline" className="px-1.5 font-mono text-[10px]" title="Konteks terpakai">
          {formatTokens(usage.estimatedTotal)}/{formatTokens(usage.limit)}
          {usage.limit > 0 ? ` · ${percent}%` : ""}
        </Badge>
      )}

      <div className="ml-auto flex items-center gap-0.5">
        {backgroundCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-[11px]"
            onClick={onOpenBackground}
            title="Proses latar"
          >
            <ActivityIcon className="size-3.5" />
            {backgroundCount}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          className="relative"
          onClick={onOpenQueue}
          aria-label="Antrean"
          title="Antrean"
        >
          <ListOrderedIcon />
          {queueCount > 0 && (
            <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] font-semibold text-primary-foreground">
              {queueCount}
            </span>
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onOpenAdvanced}
          aria-label="Lanjutan"
          title="Lanjutan"
        >
          <SlidersHorizontalIcon />
        </Button>
        {showDiff && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onOpenDiff}
            aria-label="Perubahan"
            title="Perubahan"
          >
            <GitBranchIcon />
          </Button>
        )}
      </div>
    </div>
  );
}
