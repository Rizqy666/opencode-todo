import type { AgentMode } from "@/lib/agent-mode";
import type { ChatSession, ModelOption, Workshop } from "@/lib/invoke";
import { estimateCost } from "@/lib/pricing";
import { ChatHeader } from "./ChatHeader";
import { ChatPermissions } from "./ChatPermissions";
import type { BackgroundBreakdown } from "./backgroundTools";
import { ChatToolbar } from "./ChatToolbar";
import { Composer } from "./Composer";
import { FormCard } from "./FormCard";
import { MessageThread } from "./MessageThread";
import type { ChatState } from "./useChatState";
import type { useChatMiscActions } from "./useChatMiscActions";
import type { useChatEditActions } from "./useChatEditActions";
import type { useChatSendActions } from "./useChatSendActions";
import type { useChatWorkspaceActions } from "./useChatWorkspaceActions";

type ChatActivePanelProps = {
  state: ChatState;
  active: ChatSession;
  activeWorkshop?: Workshop;
  activeTitle: string;
  currentAgent: string;
  currentMode: AgentMode;
  running: boolean;
  waiting: boolean;
  backgroundCount: number;
  background: BackgroundBreakdown;
  workspacePath: string;
  hookWorkshop: Workshop | null;
  activeModel?: ModelOption;
  handleModeChange: (next: AgentMode) => void;
  sendActions: ReturnType<typeof useChatSendActions>;
  editActions: ReturnType<typeof useChatEditActions>;
  misc: ReturnType<typeof useChatMiscActions>;
  workspaceActions: ReturnType<typeof useChatWorkspaceActions>;
};

export function ChatActivePanel({
  state,
  active,
  activeWorkshop,
  activeTitle,
  currentAgent,
  currentMode,
  running,
  waiting,
  backgroundCount,
  background,
  workspacePath,
  hookWorkshop,
  activeModel,
  handleModeChange,
  sendActions,
  editActions,
  misc,
  workspaceActions,
}: ChatActivePanelProps) {
  const cost = estimateCost(active.model, {
    input: active.tokensInput,
    output: active.tokensOutput,
    cacheRead: active.tokensCacheRead,
  });
  return (
    <>
      <ChatHeader
        active={active}
        activeTitle={activeTitle}
        activeWorkshop={activeWorkshop}
        bundles={state.bundles}
        currentMode={currentMode}
        running={running}
        background={background}
        onOpenBackground={() => state.setBackgroundOpen(true)}
        artifactOpen={state.artifactOpen}
        splitOpen={state.splitId !== null}
        onOpenArtifact={() => state.setArtifactOpen((prev) => !prev)}
        onSaveTodo={() => void misc.saveAsTodo()}
        onToggleSplit={() =>
          state.setSplitId((prev) =>
            prev
              ? null
              : (state.sessions.find((session) => session.id !== state.activeId)?.id ??
                  state.activeId),
          )
        }
        onOpenTrash={() => void workspaceActions.openTrash()}
        onExportChat={() => void misc.exportChat()}
        onExportMarkdownFile={() => void misc.exportMarkdownFile()}
        onExportJson={() => void misc.exportJson()}
      />
      <ChatPermissions
        requests={state.permissions}
        onReply={(request, decision) => void misc.replyPermission(request, decision)}
      />
      <MessageThread
        messages={state.messages}
        waiting={waiting}
        loading={state.messagesLoading}
        diff={state.diff}
        hasOlder={Boolean(state.olderCursor)}
        loadingOlder={state.loadingOlder}
        onLoadOlder={() => void misc.loadOlder()}
        onEditMessage={(messageId, text) => void editActions.editMessage(messageId, text)}
        onReplayMessage={(messageId) => void editActions.replayMessage(messageId)}
      />
      {state.forms.map((form) => (
        <FormCard key={form.id} form={form} onSubmit={(answer) => misc.submitForm(form, answer)} />
      ))}
      <Composer
        key={state.activeId ?? "new"}
        disabled={false}
        running={running}
        onSend={sendActions.send}
        onStop={() => void sendActions.stop()}
        commands={state.commands}
        draftKey={state.activeId ?? "new"}
        toolbar={
          <ChatToolbar
            agents={state.agents}
            agent={currentAgent}
            onAgentChange={(next) => void sendActions.changeAgent(next)}
            usage={state.usage}
            cost={cost}
            onOpenDiff={() => state.setDiffOpen(true)}
            showDiff={state.activeId !== null}
            branch={state.branch}
            queueCount={state.inbox.length}
            onOpenQueue={() => state.setQueueOpen(true)}
            onOpenAdvanced={() => state.setAdvancedOpen(true)}
            backgroundCount={backgroundCount}
            onOpenBackground={() => state.setBackgroundOpen(true)}
            mode={currentMode}
            onModeChange={handleModeChange}
            models={state.models}
            model={active.model ?? ""}
            onModelChange={(value) => void sendActions.changeModel(value)}
            variants={activeModel?.variants ?? []}
            variant={state.variant}
            onVariantChange={(value) => void sendActions.changeVariant(value)}
            onOpenCompare={() => state.setCompareOpen(true)}
            onOpenPrompts={() => state.setPromptsOpen(true)}
            onOpenTerminal={workspacePath ? () => state.setTerminalOpen(true) : undefined}
            onOpenFiles={workspacePath ? () => state.setFilesOpen(true) : undefined}
            onOpenMemory={workspacePath ? () => state.setMemoryOpen(true) : undefined}
            onOpenHooks={hookWorkshop ? () => state.setHooksOpen(true) : undefined}
          />
        }
      />
    </>
  );
}
