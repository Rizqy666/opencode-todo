import { toast } from "@/components/ui/toast";
import {
  NEW_SESSION_MODE_KEY,
  sessionModeKey,
  type AgentMode,
} from "@/lib/agent-mode";
import { normalizeAdvanced } from "@/lib/advanced";
import {
  chatDetach,
  chatMoveSession,
  chatTrashList,
  chatTrashPurge,
  chatTrashRestore,
  extensionsApplyBundle,
  isTauri,
  workshopAdd,
  workshopApplyConfig,
  workshopList,
  workshopUpdate,
  type ChatSession,
  type Workshop,
  type WorkshopAdvanced,
} from "@/lib/invoke";
import type { ChatState } from "./useChatState";

export function useChatWorkspaceActions(
  state: ChatState,
  refreshSessions: () => Promise<void>,
) {
  const {
    activeId,
    sessions,
    workshops,
    setWorkshops,
    workshopId,
    setWorkshopId,
    setError,
    setSessions,
    setTrashOpen,
    setTrashLoading,
    setTrashItems,
    purgeTarget,
    setPurgeTarget,
    setRestoreTarget,
    refreshMode,
    setModeConfirmOpen,
  } = state;

  const moveSession = async (session: ChatSession, workshop: Workshop) => {
    try {
      await chatMoveSession(session.id, workshop.path);
      setSessions((prev) =>
        prev.map((item) =>
          item.id === session.id ? { ...item, directory: workshop.path, detached: false } : item,
        ),
      );
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const detachSession = async (session: ChatSession) => {
    const next = !session.detached;
    try {
      await chatDetach(session.id, next);
      setSessions((prev) =>
        prev.map((item) => (item.id === session.id ? { ...item, detached: next } : item)),
      );
      toast.add({
        title: next ? "Sesi dilepas dari ruang kerja" : "Sesi dipasang ke ruang kerja lagi",
        description: session.title,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal ubah workspace sesi", description: String(err), type: "error" });
    }
  };

  const reloadWorkshops = async () => {
    try {
      setWorkshops(await workshopList());
    } catch {
      // ignore
    }
  };

  const addWorkshop = async (name: string, path: string, advanced: WorkshopAdvanced | null) => {
    const workshop = await workshopAdd(name, path, advanced);
    setWorkshops((prev) => {
      const exists = prev.some((item) => item.id === workshop.id);
      return exists
        ? prev.map((item) => (item.id === workshop.id ? workshop : item))
        : [...prev, workshop];
    });
    if (workshopId !== null) setWorkshopId(workshop.id);
    if (
      advanced &&
      (advanced.mcp.length > 0 ||
        advanced.plugins.length > 0 ||
        (advanced.bundles ?? []).length > 0)
    ) {
      try {
        const summary = await workshopApplyConfig(workshop.id);
        toast.add({ title: "Config workspace diterapkan", description: summary, type: "success" });
      } catch (err: unknown) {
        toast.add({
          title: "Gagal menulis config project",
          description: String(err),
          type: "error",
        });
      }
    }
  };

  const openTrash = async () => {
    setTrashOpen(true);
    setTrashLoading(true);
    try {
      setTrashItems(await chatTrashList());
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setTrashLoading(false);
    }
  };

  const restoreTrash = async (session: ChatSession) => {
    setRestoreTarget(null);
    try {
      await chatTrashRestore(session.id);
      setTrashItems((prev) => prev.filter((item) => item.id !== session.id));
      await refreshSessions();
      toast.add({ title: "Sesi dipulihkan", description: session.title, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal memulihkan", description: String(err), type: "error" });
    }
  };

  const purgeTrash = async () => {
    if (!purgeTarget) return;
    const target = purgeTarget;
    setPurgeTarget(null);
    try {
      await chatTrashPurge(target.id);
      setTrashItems((prev) => prev.filter((item) => item.id !== target.id));
    } catch (err: unknown) {
      toast.add({ title: "Gagal hapus permanen", description: String(err), type: "error" });
    }
  };

  const applyMode = async (next: AgentMode) => {
    setModeConfirmOpen(false);
    try {
      if (next === "redteam" && isTauri()) {
        await extensionsApplyBundle("redteam").catch(() => {});
      }
      const active = sessions.find((session) => session.id === activeId) ?? null;
      const activeWorkshop = active?.detached
        ? undefined
        : workshops.find((workshop) => workshop.path === active?.directory);
      if (activeWorkshop) {
        const base = normalizeAdvanced(activeWorkshop.advanced);
        const updated = { ...base, mode: next === "redteam" ? ("redteam" as const) : undefined };
        const hasAdvanced =
          updated.mcp.length > 0 ||
          updated.skills.length > 0 ||
          updated.plugins.length > 0 ||
          updated.bundles.length > 0 ||
          updated.memoryProjects.length > 0 ||
          updated.mode === "redteam";
        const saved = await workshopUpdate(
          activeWorkshop.id,
          activeWorkshop.name,
          activeWorkshop.path,
          hasAdvanced ? updated : null,
        );
        setWorkshops((prev) => prev.map((item) => (item.id === saved.id ? saved : item)));
      } else if (activeId) {
        localStorage.setItem(sessionModeKey(activeId), next);
        refreshMode();
      } else {
        localStorage.setItem(NEW_SESSION_MODE_KEY, next);
        refreshMode();
      }
      toast.add({
        title: next === "redteam" ? "Mode Brutal aktif" : "Mode Kalem aktif",
        description:
          next === "redteam"
            ? "Agent berjalan sebagai red team untuk workspace/sesi ini."
            : "Agent kembali hati-hati dan minta izin sebelum aksi berisiko.",
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal ganti mode", description: String(err), type: "error" });
    }
  };

  return {
    moveSession,
    detachSession,
    reloadWorkshops,
    addWorkshop,
    openTrash,
    restoreTrash,
    purgeTrash,
    applyMode,
  };
}
