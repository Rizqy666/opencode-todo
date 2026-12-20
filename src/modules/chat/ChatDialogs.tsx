import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { AgentMode } from "@/lib/agent-mode";
import type {
  ChatAgent,
  ChatSession,
  Workshop,
  WorkshopAdvanced,
} from "@/lib/invoke";
import type { AppSettings } from "@/lib/settings";
import { AdvancedDialog } from "./AdvancedDialog";
import { BackgroundDialog } from "./BackgroundDialog";
import { DiffDialog } from "./DiffDialog";
import { ImportSessionDialog } from "./ImportSessionDialog";
import { NewSessionDialog } from "./NewSessionDialog";
import { QueueDialog } from "./QueueDialog";
import { RenameDialog } from "./RenameDialog";
import { TrashDialog } from "./TrashDialog";
import { WorkshopDialog } from "./WorkshopDialog";
import { WorkspaceManagerDialog } from "./WorkspaceManagerDialog";
import type { ChatState } from "./useChatState";

type ChatDialogsProps = {
  state: ChatState;
  settings: AppSettings;
  agents: ChatAgent[];
  active: ChatSession | null;
  selectedWorkshop: Workshop | null;
  backgroundSessions: ChatSession[];
  runningTools: string[];
  onCreate: (title: string | null, directory: string | null, agentId: string | null) => Promise<void>;
  onRename: (title: string) => Promise<void>;
  onRemove: () => Promise<void>;
  onImport: (jsonText: string) => Promise<void>;
  onRestoreTrash: (session: ChatSession) => Promise<void>;
  onPurgeTrash: () => Promise<void>;
  onAddWorkshop: (
    name: string,
    path: string,
    advanced: WorkshopAdvanced | null,
  ) => Promise<void>;
  onWorkshopsChanged: () => Promise<void>;
  onRefreshSessions: () => Promise<void>;
  onCancelInbox: (id: string) => Promise<void>;
  onSendNow: (id: string) => Promise<void>;
  onMoveQueue: (index: number, delta: number) => Promise<void>;
  onApplyMode: (mode: AgentMode) => Promise<void>;
};

export function ChatDialogs({
  state,
  settings,
  agents,
  active,
  selectedWorkshop,
  backgroundSessions,
  runningTools,
  onCreate,
  onRename,
  onRemove,
  onImport,
  onRestoreTrash,
  onPurgeTrash,
  onAddWorkshop,
  onWorkshopsChanged,
  onRefreshSessions,
  onCancelInbox,
  onSendNow,
  onMoveQueue,
  onApplyMode,
}: ChatDialogsProps) {
  return (
    <>
      <NewSessionDialog
        open={state.newOpen}
        onClose={() => state.setNewOpen(false)}
        onCreate={onCreate}
        agents={agents}
        initialDirectory={selectedWorkshop?.path ?? ""}
      />
      <QueueDialog
        open={state.queueOpen}
        items={state.inbox}
        onCancel={(id) => void onCancelInbox(id)}
        onSendNow={(id) => void onSendNow(id)}
        onMove={(index, delta) => void onMoveQueue(index, delta)}
        onClose={() => state.setQueueOpen(false)}
      />
      <WorkspaceManagerDialog
        open={state.managerOpen}
        workshops={state.workshops}
        onClose={() => state.setManagerOpen(false)}
        onChanged={async () => {
          await onWorkshopsChanged();
          await onRefreshSessions();
        }}
        onAdd={() => {
          state.setManagerOpen(false);
          state.setWorkshopOpen(true);
        }}
        onDeleted={(id) => {
          if (state.workshopId === id) state.setWorkshopId(null);
        }}
      />
      <WorkshopDialog
        open={state.workshopOpen}
        onClose={() => state.setWorkshopOpen(false)}
        defaults={{
          mcp: settings.defaultMcp,
          skills: settings.defaultSkills,
          plugins: settings.defaultPlugins,
          bundles: settings.defaultBundles ?? [],
          mode: settings.defaultMode === "redteam" ? "redteam" : undefined,
          memoryProjects: [],
        }}
        onCreate={onAddWorkshop}
      />
      <ImportSessionDialog
        open={state.importOpen}
        onClose={() => state.setImportOpen(false)}
        onImport={onImport}
      />
      <TrashDialog
        open={state.trashOpen}
        items={state.trashItems}
        loading={state.trashLoading}
        onClose={() => state.setTrashOpen(false)}
        onRestore={(session) => state.setRestoreTarget(session)}
        onPurge={(session) => state.setPurgeTarget(session)}
      />
      <ConfirmDialog
        open={state.restoreTarget !== null}
        title="Pulihkan sesi"
        message={`Pulihkan sesi "${state.restoreTarget?.title ?? ""}" dari Sampah? Sesi akan muncul lagi di daftar chat.`}
        confirmLabel="Pulihkan"
        onConfirm={() => {
          if (state.restoreTarget) void onRestoreTrash(state.restoreTarget);
        }}
        onCancel={() => state.setRestoreTarget(null)}
      />
      <ConfirmDialog
        open={state.purgeTarget !== null}
        title="Hapus permanen"
        message={`Hapus permanen sesi "${state.purgeTarget?.title ?? ""}" dari hop? Tidak bisa dipulihkan lagi.`}
        confirmLabel="Hapus permanen"
        danger
        onConfirm={() => void onPurgeTrash()}
        onCancel={() => state.setPurgeTarget(null)}
      />
      <AdvancedDialog open={state.advancedOpen} onClose={() => state.setAdvancedOpen(false)} />
      <BackgroundDialog
        open={state.backgroundOpen}
        sessions={backgroundSessions}
        tools={runningTools}
        onClose={() => state.setBackgroundOpen(false)}
      />
      <RenameDialog
        key={state.renameTarget?.id ?? "none"}
        open={state.renameTarget !== null}
        initialTitle={state.renameTarget?.title ?? ""}
        onClose={() => state.setRenameTarget(null)}
        onRename={onRename}
      />
      <ConfirmDialog
        open={state.deleteTarget !== null}
        title="Pindahkan ke Sampah"
        message={`Pindahkan sesi "${state.deleteTarget?.title ?? ""}" ke Sampah? Bisa dipulihkan kapan saja.`}
        confirmLabel="Pindahkan"
        danger
        onConfirm={() => void onRemove()}
        onCancel={() => state.setDeleteTarget(null)}
      />
      <DiffDialog
        open={state.diffOpen}
        sessionId={state.activeId}
        directory={active?.directory}
        onClose={() => state.setDiffOpen(false)}
      />
      <ConfirmDialog
        open={state.modeConfirmOpen}
        title="Aktifkan mode Brutal?"
        message="Agent akan menerima instruksi red team agresif dan skill red-team untuk workspace/sesi ini: boleh mencoba payload/exploit/PoC tanpa banyak aturan. Proteksi aplikasi (konfirmasi aksi destruktif, redaksi secret) tetap aktif."
        confirmLabel="Aktifkan Brutal"
        danger
        onConfirm={() => void onApplyMode("redteam")}
        onCancel={() => state.setModeConfirmOpen(false)}
      />
    </>
  );
}
