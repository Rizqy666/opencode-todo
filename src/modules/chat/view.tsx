import { useRef } from "react";
import { PanelLeftIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import type { AgentMode } from "@/lib/agent-mode";
import type { ChatSession, Workshop } from "@/lib/invoke";
import { setSetting, useAppSettings } from "@/lib/settings";
import { ChatDialogs } from "./ChatDialogs";
import { ChatEmptyState } from "./ChatEmptyState";
import { ChatHeader } from "./ChatHeader";
import { ChatPermissions } from "./ChatPermissions";
import { ChatToolbar } from "./ChatToolbar";
import { Composer } from "./Composer";
import { FormCard } from "./FormCard";
import { MessageThread } from "./MessageThread";
import { SessionList } from "./SessionList";
import { resolveChatMode } from "./chatUtils";
import { useChatDataEffects } from "./useChatDataEffects";
import { useChatLiveEffects } from "./useChatLiveEffects";
import { useChatMiscActions } from "./useChatMiscActions";
import { useChatSendActions } from "./useChatSendActions";
import { useChatState } from "./useChatState";
import { useChatWorkspaceActions } from "./useChatWorkspaceActions";

export default function ChatView() {
  const settings = useAppSettings();
  const state = useChatState();
  const chatRootRef = useRef<HTMLDivElement>(null);
  const active = state.sessions.find((session) => session.id === state.activeId) ?? null;
  const selectedWorkshop = state.workshops.find((workshop) => workshop.id === state.workshopId) ?? null;
  const visibleSessions = selectedWorkshop
    ? state.sessions.filter(
        (session) => !session.detached && session.directory === selectedWorkshop.path,
      )
    : state.sessions;
  const lastMessage = state.messages.at(-1);
  const waiting = lastMessage?.role === "user";
  const running = (state.activeId !== null && state.activeIds.includes(state.activeId)) || waiting;
  const runningTools = state.messages
    .flatMap((message) => message.parts ?? [])
    .filter(
      (part) => part.kind === "tool" && (part.status === "running" || part.status === "pending"),
    )
    .map((part) => part.name ?? "tool")
    .slice(0, 4);
  const backgroundSessions = state.sessions.filter(
    (session) => state.activeIds.includes(session.id) && session.id !== state.activeId,
  );
  const backgroundCount = state.activeId ? backgroundSessions.length : state.activeIds.length;

  useChatDataEffects(state, active, running);
  useChatLiveEffects(state, settings, chatRootRef);

  const sendActions = useChatSendActions(state, settings);
  const misc = useChatMiscActions(state, sendActions.selectSession);
  const workspaceActions = useChatWorkspaceActions(state, sendActions.refreshSessions);

  const activeWorkshop = active?.detached
    ? undefined
    : state.workshops.find((workshop) => workshop.path === active?.directory);
  const currentAgent = active?.agent ?? state.agent;
  const currentMode = resolveChatMode(state.activeId, activeWorkshop, settings.defaultMode);
  const activeTitle = active
    ? `${active.title}${activeWorkshop ? ` (${activeWorkshop.name})` : ""}`
    : "Chat baru";
  const showEmpty = state.activeId === null;
  const recentSession = state.sessions.find((session) => session.id === state.recentSessionId) ?? null;

  const handleModeChange = (next: AgentMode) => {
    if (next === "redteam") state.setModeConfirmOpen(true);
    else void workspaceActions.applyMode("calm");
  };

  const sessionListProps = {
    sessions: visibleSessions,
    activeId: state.activeId,
    loading: state.loadingSessions,
    search: state.search,
    onSearchChange: state.setSearch,
    onRename: state.setRenameTarget,
    onDelete: state.setDeleteTarget,
    onFork: (session: ChatSession) => void misc.forkSession(session.id),
    onPin: (session: ChatSession, pinned: boolean) => void sendActions.pin(session, pinned),
    activeIds: state.activeIds,
    workshops: state.workshops,
    workshopId: state.workshopId,
    onWorkshopChange: state.setWorkshopId,
    onAddWorkshop: () => state.setWorkshopOpen(true),
    onManageWorkshops: () => state.setManagerOpen(true),
    onOpenTrash: () => void workspaceActions.openTrash(),
    onImportSession: () => state.setImportOpen(true),
    onMove: (session: ChatSession, workshop: Workshop) =>
      void workspaceActions.moveSession(session, workshop),
    onDetach: (session: ChatSession) => void workspaceActions.detachSession(session),
  };

  return (
    <div ref={chatRootRef} className="flex h-full min-h-0 flex-col gap-3 lg:flex-row lg:gap-4">
      <div className="hidden min-h-0 w-72 shrink-0 lg:flex">
        <SessionList
          {...sessionListProps}
          onSelect={sendActions.selectSession}
          onNew={sendActions.startFreshChat}
          onNewWithFolder={() => state.setNewOpen(true)}
        />
      </div>

      <Sheet open={state.sessionsOpen} onOpenChange={state.setSessionsOpen}>
        <SheetContent side="left" className="w-80 p-3">
          <SheetTitle className="sr-only">Daftar sesi</SheetTitle>
          <SessionList
            {...sessionListProps}
            onSelect={(id) => {
              sendActions.selectSession(id);
              state.setSessionsOpen(false);
            }}
            onNew={() => {
              sendActions.startFreshChat();
              state.setSessionsOpen(false);
            }}
            onNewWithFolder={() => {
              state.setNewOpen(true);
              state.setSessionsOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>

      <div className="flex items-center gap-2 lg:hidden">
        <Button variant="outline" size="sm" onClick={() => state.setSessionsOpen(true)}>
          <PanelLeftIcon data-icon="inline-start" />
          Sesi
        </Button>
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{activeTitle}</span>
      </div>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col rounded-xl bg-card ring-1 ring-foreground/10">
        {state.error && (
          <div className="p-3 pb-0">
            <Alert variant="destructive">
              <AlertTitle>Kesalahan</AlertTitle>
              <AlertDescription>{state.error}</AlertDescription>
            </Alert>
          </div>
        )}

        {showEmpty && (
          <ChatEmptyState
            recentSession={recentSession}
            showShortcutHints={settings.showShortcutHints}
            commands={state.commands}
            agents={state.agents}
            currentAgent={currentAgent}
            currentMode={currentMode}
            models={state.models}
            model={settings.defaultModel}
            backgroundCount={backgroundCount}
            onSend={sendActions.send}
            onStop={() => void sendActions.stop()}
            onSelectSession={sendActions.selectSession}
            onOpenQueue={() => state.setQueueOpen(true)}
            onOpenAdvanced={() => state.setAdvancedOpen(true)}
            onOpenBackground={() => state.setBackgroundOpen(true)}
            onModeChange={handleModeChange}
            onAgentChange={(next) => void sendActions.changeAgent(next)}
            onModelChange={(next) => setSetting("defaultModel", next)}
          />
        )}

        {!showEmpty && (
          <>
            {active && (
              <ChatHeader
                active={active}
                activeTitle={activeTitle}
                activeWorkshop={activeWorkshop}
                bundles={state.bundles}
                currentMode={currentMode}
                models={state.models}
                running={running}
                onChangeModel={(value) => void sendActions.changeModel(value)}
                onOpenTrash={() => void workspaceActions.openTrash()}
                onExportChat={() => void misc.exportChat()}
                onExportJson={() => void misc.exportJson()}
              />
            )}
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
            />
            {state.forms.map((form) => (
              <FormCard
                key={form.id}
                form={form}
                onSubmit={(answer) => misc.submitForm(form, answer)}
              />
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
                  onOpenDiff={() => state.setDiffOpen(true)}
                  showDiff={state.activeId !== null}
                  branch={state.branch}
                  queueCount={state.inbox.length}
                  onOpenQueue={() => state.setQueueOpen(true)}
                  onOpenAdvanced={() => state.setAdvancedOpen(true)}
                  running={running}
                  runningTools={runningTools}
                  backgroundCount={backgroundCount}
                  onOpenBackground={() => state.setBackgroundOpen(true)}
                  mode={currentMode}
                  onModeChange={handleModeChange}
                />
              }
            />
          </>
        )}
      </section>

      <ChatDialogs
        state={state}
        settings={settings}
        agents={state.agents}
        active={active}
        selectedWorkshop={selectedWorkshop}
        backgroundSessions={backgroundSessions}
        runningTools={runningTools}
        onCreate={sendActions.create}
        onRename={sendActions.rename}
        onRemove={sendActions.remove}
        onImport={misc.importSession}
        onRestoreTrash={workspaceActions.restoreTrash}
        onPurgeTrash={workspaceActions.purgeTrash}
        onAddWorkshop={workspaceActions.addWorkshop}
        onWorkshopsChanged={workspaceActions.reloadWorkshops}
        onRefreshSessions={sendActions.refreshSessions}
        onCancelInbox={misc.cancelInboxItem}
        onSendNow={misc.sendNow}
        onMoveQueue={misc.moveQueue}
        onApplyMode={workspaceActions.applyMode}
      />
    </div>
  );
}
