import type { AppSettings } from "@/lib/settings";
import type { ModelOption } from "@/lib/invoke";
import { CompareDialog } from "./CompareDialog";
import { HooksDialog } from "./HooksDialog";
import { MemoryDialog } from "./MemoryDialog";
import { PromptLibraryDialog } from "./PromptLibraryDialog";
import { TerminalDialog } from "./TerminalDialog";
import { WorkspaceFilesDialog } from "./WorkspaceFilesDialog";
import type { ChatState } from "./useChatState";
import type { Workshop } from "@/lib/invoke";

type ChatWorkspaceDialogsProps = {
  state: ChatState;
  settings: AppSettings;
  activeDirectory: string;
  workspacePath: string;
  hookWorkshop: Workshop | null;
  models: ModelOption[];
  summaryText: string;
  onOpenSession: (id: string) => void;
  onRefreshSessions: () => Promise<void>;
};

export function ChatWorkspaceDialogs({
  state,
  settings,
  activeDirectory,
  workspacePath,
  hookWorkshop,
  models,
  summaryText,
  onOpenSession,
  onRefreshSessions,
}: ChatWorkspaceDialogsProps) {
  return (
    <>
      <TerminalDialog
        open={state.terminalOpen}
        directory={workspacePath}
        onClose={() => state.setTerminalOpen(false)}
      />
      <WorkspaceFilesDialog
        open={state.filesOpen}
        directory={workspacePath}
        onClose={() => state.setFilesOpen(false)}
      />
      <MemoryDialog
        open={state.memoryOpen}
        directory={workspacePath}
        summaryText={summaryText}
        onClose={() => state.setMemoryOpen(false)}
      />
      <PromptLibraryDialog
        open={state.promptsOpen}
        onClose={() => state.setPromptsOpen(false)}
      />
      <CompareDialog
        open={state.compareOpen}
        models={models}
        defaultModel={settings.defaultModel}
        directory={activeDirectory || null}
        onClose={() => state.setCompareOpen(false)}
        onOpenSession={(id) => {
          onOpenSession(id);
          void onRefreshSessions();
        }}
      />
      <HooksDialog
        open={state.hooksOpen}
        workshop={hookWorkshop}
        onClose={() => state.setHooksOpen(false)}
      />
    </>
  );
}
