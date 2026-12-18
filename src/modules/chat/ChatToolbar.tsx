import { GitBranchIcon } from "lucide-react";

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
};

export function ChatToolbar({
  agents,
  agent,
  onAgentChange,
  usage,
  onOpenDiff,
  showDiff,
}: ChatToolbarProps) {
  const percent =
    usage && usage.limit > 0 ? Math.round((usage.estimatedTotal / usage.limit) * 100) : 0;

  return (
    <div className="flex flex-wrap items-center gap-2 px-3 pt-2">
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
