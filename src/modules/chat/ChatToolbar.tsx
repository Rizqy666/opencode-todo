import { GitBranchIcon } from "lucide-react";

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
import { costTitle, formatUsd, type CostEstimate } from "@/lib/pricing";
import { ChatMoreMenu } from "./ChatMoreMenu";
import { formatContextUsage } from "./contextFormat";
import { ModelSelect } from "./ModelSelect";

type ChatToolbarProps = {
  agents: ChatAgent[];
  agent: string;
  onAgentChange: (value: string) => void;
  usage: ContextUsage | null;
  cost?: CostEstimate | null;
  onOpenDiff: () => void;
  showDiff: boolean;
  branch: string;
  queueCount: number;
  onOpenQueue: () => void;
  onOpenAdvanced: () => void;
  backgroundCount: number;
  onOpenBackground: () => void;
  mode?: AgentMode;
  onModeChange?: (mode: AgentMode) => void;
  models?: ModelOption[];
  model?: string;
  onModelChange?: (value: string) => void;
  variants?: string[];
  variant?: string;
  onVariantChange?: (value: string) => void;
  onOpenCompare?: () => void;
  onOpenPrompts?: () => void;
  onOpenTerminal?: () => void;
  onOpenFiles?: () => void;
  onOpenMemory?: () => void;
  onOpenHooks?: () => void;
};

export function ChatToolbar({
  agents,
  agent,
  onAgentChange,
  usage,
  cost,
  onOpenDiff,
  showDiff,
  branch,
  queueCount,
  onOpenQueue,
  onOpenAdvanced,
  backgroundCount,
  onOpenBackground,
  mode,
  onModeChange,
  models,
  model,
  onModelChange,
  variants,
  variant,
  onVariantChange,
  onOpenCompare,
  onOpenPrompts,
  onOpenTerminal,
  onOpenFiles,
  onOpenMemory,
  onOpenHooks,
}: ChatToolbarProps) {
  const selected = models?.find((item) => `${item.providerId}/${item.modelId}` === (model ?? ""));
  const selectedLimit = selected?.contextLimit ?? 0;
  const limit = selectedLimit > 0 ? selectedLimit : (usage?.limit ?? 0);
  const displayUsage = usage
    ? { ...usage, limit }
    : selectedLimit > 0
      ? { estimatedTotal: 0, measured: 0, limit: selectedLimit, model: model ?? null }
      : null;
  const percent =
    displayUsage && displayUsage.limit > 0
      ? Math.round((displayUsage.estimatedTotal / displayUsage.limit) * 100)
      : 0;
  const contextLabel = formatContextUsage(displayUsage);

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {models && models.length > 0 && onModelChange && (
        <ModelSelect
          models={models}
          model={model ?? ""}
          onModelChange={onModelChange}
          variants={variants}
          variant={variant}
          onVariantChange={onVariantChange}
          side="top"
        />
      )}

      <Select
        value={agent}
        onValueChange={(next) => typeof next === "string" && onAgentChange(next)}
      >
        <SelectTrigger
          size="sm"
          className="h-7 w-auto min-w-20 max-w-32 gap-1 rounded-full border-border/60 bg-muted/30 px-2.5 text-[11px]"
        >
          <SelectValue placeholder="Agen">
            {agents.find((item) => item.id === agent)?.name ?? agent}
          </SelectValue>
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} sideOffset={4}>
          <SelectGroup>
            {agents.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>

      {mode && onModeChange && (
        <AgentModeSwitch compact mode={mode} onChange={onModeChange} className="shrink-0" />
      )}

      <div className="ml-auto flex shrink-0 items-center gap-2">
        {(branch || displayUsage) && (
          <div className="hidden items-center gap-2 font-mono text-[10px] text-muted-foreground sm:flex">
            {branch && (
              <span className="flex max-w-28 items-center gap-1" title={`Branch: ${branch}`}>
                <GitBranchIcon className="size-3 shrink-0" />
                <span className="truncate">{branch}</span>
              </span>
            )}
            {cost?.known && (
              <span className="text-foreground/70" title={costTitle(cost)}>
                {formatUsd(cost.total)}
              </span>
            )}
            {displayUsage && displayUsage.limit > 0 && (
              <span
                className="flex items-center gap-1"
                title={`Konteks: ${displayUsage.estimatedTotal} / ${displayUsage.limit} token · max model ${selectedLimit || displayUsage.limit}`}
              >
                <span
                  className={
                    "size-1.5 rounded-full " + (percent >= 80 ? "bg-amber-500" : "bg-emerald-500")
                  }
                />
                {contextLabel}
              </span>
            )}
          </div>
        )}
        <ChatMoreMenu
          showDiff={showDiff}
          onOpenDiff={onOpenDiff}
          queueCount={queueCount}
          onOpenQueue={onOpenQueue}
          backgroundCount={backgroundCount}
          onOpenBackground={onOpenBackground}
          onOpenAdvanced={onOpenAdvanced}
          onOpenCompare={onOpenCompare}
          onOpenPrompts={onOpenPrompts}
          onOpenTerminal={onOpenTerminal}
          onOpenFiles={onOpenFiles}
          onOpenMemory={onOpenMemory}
          onOpenHooks={onOpenHooks}
        />
      </div>
    </div>
  );
}
