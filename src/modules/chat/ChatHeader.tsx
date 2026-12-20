import {
  ArchiveRestoreIcon,
  DownloadIcon,
  FileJsonIcon,
  PinIcon,
  ShieldAlertIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { effectiveMcp, effectivePlugins, effectiveSkills } from "@/lib/advanced";
import type { AgentMode } from "@/lib/agent-mode";
import type { ChatSession, ModelOption, SkillBundle, Workshop } from "@/lib/invoke";

type ChatHeaderProps = {
  active: ChatSession;
  activeTitle: string;
  activeWorkshop?: Workshop;
  bundles: SkillBundle[];
  currentMode: AgentMode;
  models: ModelOption[];
  running: boolean;
  onChangeModel: (value: string) => void;
  onOpenTrash: () => void;
  onExportChat: () => void;
  onExportJson: () => void;
};

export function ChatHeader({
  active,
  activeTitle,
  activeWorkshop,
  bundles,
  currentMode,
  models,
  running,
  onChangeModel,
  onOpenTrash,
  onExportChat,
  onExportJson,
}: ChatHeaderProps) {
  return (
    <header className="flex shrink-0 flex-wrap items-center gap-2 border-b px-4 py-2.5">
      {active.pinned && <PinIcon className="size-3.5 text-primary" />}
      <span className="min-w-0 flex-1 truncate text-sm font-medium" title={activeTitle}>
        {activeTitle}
      </span>
      {currentMode === "redteam" && (
        <Badge variant="destructive" className="gap-1 text-[10px]">
          <ShieldAlertIcon className="size-3" />
          RED TEAM
        </Badge>
      )}
      {activeWorkshop?.advanced && (
        <Badge variant="outline" className="hidden text-[10px] sm:inline-flex">
          {(() => {
            const mcpCount = effectiveMcp(activeWorkshop.advanced, bundles).length;
            const skillCount = effectiveSkills(activeWorkshop.advanced, bundles).length;
            const pluginCount = effectivePlugins(activeWorkshop.advanced, bundles).length;
            const bundleCount = (activeWorkshop.advanced.bundles ?? []).length;
            return [
              bundleCount ? `${bundleCount} paket` : "",
              mcpCount ? `${mcpCount} MCP` : "",
              skillCount ? `${skillCount} skill` : "",
              pluginCount ? `${pluginCount} plugin` : "",
            ]
              .filter(Boolean)
              .join(" · ");
          })()}
        </Badge>
      )}
      {models.length > 0 ? (
        <Select
          value={active.model ?? ""}
          onValueChange={(next) => typeof next === "string" && onChangeModel(next)}
        >
          <SelectTrigger
            size="sm"
            className="h-7 max-w-56 font-mono text-[11px]"
            title={active.model ?? "Pilih model"}
          >
            <span className="marquee-on-hover max-w-44">
              <span>{active.model ?? "Pilih model"}</span>
            </span>
          </SelectTrigger>
          <SelectContent
            alignItemWithTrigger={false}
            sideOffset={4}
            className="max-h-72 overscroll-contain"
          >
            <SelectGroup>
              {models.map((model) => {
                const value = `${model.providerId}/${model.modelId}`;
                return (
                  <SelectItem key={value} value={value} title={value}>
                    <span className="marquee-on-hover">
                      <span>{value}</span>
                    </span>
                  </SelectItem>
                );
              })}
              {active.model &&
                !models.some((model) => `${model.providerId}/${model.modelId}` === active.model) && (
                  <SelectItem value={active.model} title={active.model}>
                    <span className="marquee-on-hover">
                      <span>{active.model}</span>
                    </span>
                  </SelectItem>
                )}
            </SelectGroup>
          </SelectContent>
        </Select>
      ) : (
        active.model && (
          <Badge variant="secondary" className="font-mono">
            {active.model}
          </Badge>
        )
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onOpenTrash}
        aria-label="Sampah chat"
        title="Sampah chat (pulihkan / hapus permanen)"
      >
        <ArchiveRestoreIcon />
      </Button>
      {running && (
        <Badge variant="outline" className="gap-1.5">
          <Spinner className="size-3" />
          running
        </Badge>
      )}
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onExportChat}
        aria-label="Ekspor chat markdown"
        title="Ekspor markdown ke clipboard"
      >
        <DownloadIcon />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onExportJson}
        aria-label="Ekspor JSON sesi"
        title="Ekspor JSON sesi (format hop) ke clipboard"
      >
        <FileJsonIcon />
      </Button>
    </header>
  );
}
