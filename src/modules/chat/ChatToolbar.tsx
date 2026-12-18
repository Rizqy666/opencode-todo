import { useState } from "react";
import {
  ChevronUpIcon,
  CoinsIcon,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { ChatAgent, ChatSession, ContextUsage } from "@/lib/invoke";
import { formatTokens } from "./format";

type ChatToolbarProps = {
  agents: ChatAgent[];
  agent: string;
  onAgentChange: (value: string) => void;
  usage: ContextUsage | null;
  session: ChatSession | null;
  onOpenDiff: () => void;
  showDiff: boolean;
  branch: string;
  queueCount: number;
  onOpenQueue: () => void;
  onOpenAdvanced: () => void;
};

export function ChatToolbar({
  agents,
  agent,
  onAgentChange,
  usage,
  session,
  onOpenDiff,
  showDiff,
  branch,
  queueCount,
  onOpenQueue,
  onOpenAdvanced,
}: ChatToolbarProps) {
  const [detailOpen, setDetailOpen] = useState(false);
  const percent =
    usage && usage.limit > 0 ? Math.round((usage.estimatedTotal / usage.limit) * 100) : 0;
  const tokensIn = session?.tokensInput ?? 0;
  const tokensOut = session?.tokensOutput ?? 0;
  const tokensCache = session?.tokensCacheRead ?? 0;
  const tokensTotal = tokensIn + tokensOut;
  const cost = session?.cost ?? 0;
  const rows = [
    { label: "Token in", value: formatTokens(tokensIn) },
    { label: "Token out", value: formatTokens(tokensOut) },
    { label: "Cache read", value: formatTokens(tokensCache) },
    { label: "Total token", value: formatTokens(tokensTotal) },
    {
      label: "Estimasi konteks",
      value: usage ? `${formatTokens(usage.estimatedTotal)} / ${formatTokens(usage.limit)}` : "—",
    },
    { label: "Terukur", value: usage ? formatTokens(usage.measured) : "—" },
    { label: "Biaya sesi", value: `$${cost.toFixed(4)}` },
  ];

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

      <Button
        variant="outline"
        size="sm"
        className="font-mono text-[11px]"
        onClick={() => setDetailOpen(true)}
      >
        <CoinsIcon data-icon="inline-start" />
        {formatTokens(tokensIn)} in · {formatTokens(tokensOut)} out
      </Button>

      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Token & biaya sesi</DialogTitle>
            <DialogDescription>
              {session?.title ?? "Sesi"} {usage && usage.limit > 0 ? `· ${percent}% konteks` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between border-b py-1.5 text-sm last:border-b-0"
              >
                <span className="text-muted-foreground">{row.label}</span>
                <span className="font-mono">{row.value}</span>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {showDiff && (
        <Button variant="ghost" size="sm" className="ml-auto" onClick={onOpenDiff}>
          <GitBranchIcon data-icon="inline-start" />
          Changes
        </Button>
      )}
    </div>
  );
}
