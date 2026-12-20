import { toast } from "@/components/ui/toast";
import {
  chatCancelInbox,
  chatExportJson,
  chatFormReply,
  chatFork,
  chatImportJson,
  chatInbox,
  chatMessagesPage,
  chatPermissionReply,
  chatReorderInbox,
  chatSetInboxDelivery,
  type FormInfo,
  type PermissionRequest,
} from "@/lib/invoke";
import { buildChatMarkdown } from "./format";
import type { ChatState } from "./useChatState";

export function useChatMiscActions(state: ChatState, selectSession: (id: string) => void) {
  const {
    activeId,
    sessions,
    messages,
    setPermissions,
    setForms,
    setSessions,
    setError,
    inbox,
    setInbox,
  } = state;

  const replyPermission = async (
    request: PermissionRequest,
    decision: "once" | "always" | "reject",
  ) => {
    if (!activeId) return;
    try {
      await chatPermissionReply(activeId, request.id, decision);
      setPermissions((prev) => prev.filter((item) => item.id !== request.id));
    } catch (err: unknown) {
      toast.add({ title: "Gagal menjawab izin", description: String(err), type: "error" });
    }
  };

  const exportJson = async () => {
    if (!activeId) return;
    try {
      const json = await chatExportJson(activeId);
      await navigator.clipboard.writeText(json);
      toast.add({
        title: "JSON sesi disalin",
        description: `${(json.length / 1024).toFixed(0)} KB — format session export hop.`,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Ekspor JSON gagal", description: String(err), type: "error" });
    }
  };

  const importSession = async (jsonText: string) => {
    const session = await chatImportJson(jsonText);
    setSessions((prev) => [session, ...prev]);
    selectSession(session.id);
    toast.add({ title: "Sesi diimpor", description: session.title, type: "success" });
  };

  const submitForm = async (form: FormInfo, answer: Record<string, unknown>) => {
    if (!activeId) return;
    await chatFormReply(activeId, form.id, answer);
    setForms((prev) => prev.filter((item) => item.id !== form.id));
    toast.add({ title: "Jawaban form terkirim", description: form.title, type: "success" });
  };

  const forkSession = async (sessionId: string) => {
    try {
      const forked = await chatFork(sessionId);
      setSessions((prev) => [forked, ...prev]);
      selectSession(forked.id);
      toast.add({ title: "Sesi di-fork", description: forked.title, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal fork sesi", description: String(err), type: "error" });
    }
  };

  const exportChat = async () => {
    const active = sessions.find((session) => session.id === activeId) ?? null;
    if (!active) return;
    try {
      const markdown = buildChatMarkdown(messages, active.title);
      await navigator.clipboard.writeText(markdown);
      toast.add({
        title: "Chat diekspor",
        description: "Markdown disalin ke clipboard.",
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Export gagal", description: String(err), type: "error" });
    }
  };

  const cancelInboxItem = async (inboxId: string) => {
    if (!activeId) return;
    try {
      await chatCancelInbox(activeId, inboxId);
      setInbox((prev) => prev.filter((item) => item.id !== inboxId));
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const sendNow = async (inboxId: string) => {
    if (!activeId) return;
    try {
      await chatSetInboxDelivery(activeId, inboxId, "steer");
      const items = await chatInbox(activeId);
      setInbox(items);
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const moveQueue = async (index: number, delta: number) => {
    if (!activeId) return;
    const target = index + delta;
    if (target < 0 || target >= inbox.length) return;
    const next = [...inbox];
    [next[index], next[target]] = [next[target], next[index]];
    setInbox(next);
    try {
      await chatReorderInbox(
        activeId,
        next.map((item) => item.id),
      );
      const items = await chatInbox(activeId);
      setInbox(items);
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const loadOlder = async () => {
    const { activeId, olderCursor, loadingOlder, setLoadingOlder, setMessages, setOlderCursor } =
      state;
    if (!activeId || !olderCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await chatMessagesPage(activeId, olderCursor);
      setMessages((prev) => {
        const ids = new Set(prev.map((message) => message.id));
        const older = page.messages.filter((message) => !ids.has(message.id));
        return [...older, ...prev];
      });
      setOlderCursor(page.previousCursor ?? null);
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setLoadingOlder(false);
    }
  };

  return {
    replyPermission,
    loadOlder,
    exportJson,
    importSession,
    submitForm,
    forkSession,
    exportChat,
    cancelInboxItem,
    sendNow,
    moveQueue,
  };
}
