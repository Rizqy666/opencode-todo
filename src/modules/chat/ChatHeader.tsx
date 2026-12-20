import {
  ArchiveRestoreIcon,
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { effectiveMcp, effectivePlugins, effectiveSkills } from "@/lib/advanced";
import type { AgentMode } from "@/lib/agent-mode";
import type { ChatSession, SkillBundle, Workshop } from "@/lib/invoke";
import { BackgroundProcessIndicator } from "./BackgroundProcessIndicator";
import { backgroundTotal, type BackgroundBreakdown } from "./backgroundTools";
import { TodoQueueIndicator } from "./TodoQueueIndicator";

type ChatHeaderProps = {
  active: ChatSession;
  activeTitle: string;
  activeWorkshop?: Workshop;
  bundles: SkillBundle[];
  currentMode: AgentMode;
  running: boolean;
  background?: BackgroundBreakdown;
  onOpenBackground?: () => void;
  artifactOpen?: boolean;
  splitOpen?: boolean;
  onOpenArtifact?: () => void;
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
  running,
  background,
  onOpenBackground,
  artifactOpen,
  splitOpen,
  onOpenArtifact,
  onSaveTodo,
  onToggleSplit,
  onOpenTrash,
  onExportChat,
  onExportMarkdownFile,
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
      <TodoQueueIndicator />
      {background && backgroundTotal(background) > 0 && onOpenBackground && (
        <BackgroundProcessIndicator breakdown={background} onOpen={onOpenBackground} />
      )}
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
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Ekspor chat"
              title="Ekspor chat"
            />
          }
        >
          <DownloadIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={onExportChat}>
              <DownloadIcon />
              Salin Markdown
            </DropdownMenuItem>
            {onExportMarkdownFile && (
              <DropdownMenuItem onClick={onExportMarkdownFile}>
                <FileDownIcon />
                Simpan .md
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={onExportJson}>
              <FileJsonIcon />
              Ekspor JSON
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
