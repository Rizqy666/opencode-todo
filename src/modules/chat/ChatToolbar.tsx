import {
  ActivityIcon,
  ChevronUpIcon,
  GitBranchIcon,
  ListOrderedIcon,
  SlidersHorizontalIcon,
} from "lucide-react";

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
import type { ChatAgent, ContextUsage } from "@/lib/invoke";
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
}: ChatToolbarProps) {
  const percent =
    usage && usage.limit > 0 ? Math.round((usage.estimatedTotal / usage.limit) * 100) : 0;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {running && (
        <Badge variant="outline" className="gap-1.5">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
          running
          {runningTools.length > 0 && (
            <span className="font-mono text-[10px] text-muted-foreground">
              {runningTools.slice(0, 2).join(", ")}
            </span>
          )}
        </Badge>
      )}
      {backgroundCount > 0 && (
        <Button variant="ghost" size="sm" onClick={onOpenBackground}>
          <ActivityIcon data-icon="inline-start" />
          {backgroundCount} background
        </Button>
      )}
      <span className="text-[11px] text-muted-foreground uppercase">Agent</span>
      <Select
        value={agent}
        onValueChange={(next) => typeof next === "string" && onAgentChange(next)}
      >
        <SelectTrigger size="sm" className="w-28">
          <SelectValue placeholder="Agent" />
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

      {branch && (
        <Badge variant="outline" className="gap-1 font-mono text-[11px]">
          <GitBranchIcon className="size-3" />
          {branch}
        </Badge>
      )}

      <Button variant="ghost" size="sm" onClick={onOpenQueue}>
        <ListOrderedIcon data-icon="inline-start" />
        Queue
        {queueCount > 0 && <Badge variant="secondary">{queueCount}</Badge>}
      </Button>

      <Button variant="ghost" size="sm" onClick={onOpenAdvanced}>
        <SlidersHorizontalIcon data-icon="inline-start" />
        Advanced
        <ChevronUpIcon data-icon="inline-end" />
      </Button>

      {usage && (
        <Badge variant="outline" className="font-mono text-[11px]">
          {formatTokens(usage.estimatedTotal)} / {formatTokens(usage.limit)}
          {usage.limit > 0 ? ` · ${percent}%` : ""}
        </Badge>
      )}

      {showDiff && (
        <Button variant="ghost" size="sm" className="ml-auto" onClick={onOpenDiff}>
          <GitBranchIcon data-icon="inline-start" />
          Changes
        </Button>
      )}
    </div>
  );
}
