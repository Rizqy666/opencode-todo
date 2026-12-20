import {
  ArchiveRestoreIcon,
  BrainIcon,
  Columns2Icon,
  DownloadIcon,
  FileDownIcon,
  FileJsonIcon,
  ListPlusIcon,
  PanelRightIcon,
  PinIcon,
  ShieldAlertIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { effectiveMcp, effectivePlugins, effectiveSkills } from "@/lib/advanced";
import type { AgentMode } from "@/lib/agent-mode";
import type { ChatSession, ModelOption, SkillBundle, Workshop } from "@/lib/invoke";
import { ModelSelect } from "./ModelSelect";

type ChatHeaderProps = {
  active: ChatSession;
  activeTitle: string;
  activeWorkshop?: Workshop;
  bundles: SkillBundle[];
  currentMode: AgentMode;
  models: ModelOption[];
  variant?: string;
  running: boolean;
  artifactOpen?: boolean;
  splitOpen?: boolean;
  onChangeModel: (value: string) => void;
  onVariantChange?: (value: string) => void;
  onOpenArtifact?: () => void;
  onOpenMemory?: () => void;
  onSaveTodo?: () => void;
  onToggleSplit?: () => void;
  onOpenTrash: () => void;
  onExportChat: () => void;
  onExportMarkdownFile?: () => void;
  onExportJson: () => void;
};

export function ChatHeader({
  active,
  activeTitle,
  activeWorkshop,
  bundles,
  currentMode,
  models,
  variant,
  running,
  artifactOpen,
  splitOpen,
  onChangeModel,
  onVariantChange,
  onOpenArtifact,
  onOpenMemory,
  onSaveTodo,
  onToggleSplit,
  onOpenTrash,
  onExportChat,
  onExportMarkdownFile,
  onExportJson,
}: ChatHeaderProps) {
  const activeModel = models.find(
    (item) => `${item.providerId}/${item.modelId}` === active.model,
  );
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
      <ModelSelect
        models={models}
        model={active.model ?? ""}
        onModelChange={onChangeModel}
        variants={activeModel?.variants ?? []}
        variant={variant}
        onVariantChange={onVariantChange}
      />
      {running && (
        <Badge variant="outline" className="gap-1.5">
          <Spinner className="size-3" />
          running
        </Badge>
      )}
      {onOpenArtifact && (
        <Button
          variant={artifactOpen ? "secondary" : "ghost"}
          size="icon-sm"
          onClick={onOpenArtifact}
          aria-label="Pratinjau artefak"
          title="Pratinjau artefak HTML/Markdown"
        >
          <PanelRightIcon />
        </Button>
      )}
      {onOpenMemory && (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onOpenMemory}
          aria-label="Memori workspace"
          title="Memori workspace"
        >
          <BrainIcon />
        </Button>
      )}
      {onSaveTodo && (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onSaveTodo}
          aria-label="Jadikan todo"
          title="Simpan jawaban terakhir sebagai todo"
        >
          <ListPlusIcon />
        </Button>
      )}
      {onToggleSplit && (
        <Button
          variant={splitOpen ? "secondary" : "ghost"}
          size="icon-sm"
          onClick={onToggleSplit}
          aria-label="Mode belah dua"
          title="Split view dua sesi"
        >
          <Columns2Icon />
        </Button>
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
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onExportChat}
        aria-label="Ekspor chat markdown"
        title="Ekspor markdown ke clipboard"
      >
        <DownloadIcon />
      </Button>
      {onExportMarkdownFile && (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onExportMarkdownFile}
          aria-label="Simpan chat .md"
          title="Simpan chat sebagai file .md di folder ekspor app"
        >
          <FileDownIcon />
        </Button>
      )}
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
