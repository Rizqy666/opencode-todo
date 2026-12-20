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
  logsExport,
  todoAdd,
  todoQueueStart,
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

  const exportMarkdownFile = async () => {
    const active = sessions.find((session) => session.id === activeId) ?? null;
    if (!active) return;
    try {
      const markdown = buildChatMarkdown(messages, active.title);
      const path = await logsExport(`chat-${active.id}.md`, markdown);
      toast.add({
        title: "Chat disimpan ke file",
        description: path,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menyimpan .md", description: String(err), type: "error" });
    }
  };

  const saveAsTodo = async () => {
    const active = sessions.find((session) => session.id === activeId) ?? null;
    if (!active?.directory) {
      toast.add({
        title: "Sesi tanpa folder workspace",
        description: "Buat sesi dengan folder dulu agar jawaban bisa dijadikan todo.",
        type: "error",
      });
      return;
    }
    let text = "";
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const message = messages[i];
      if (message.role !== "assistant") continue;
      const body = (message.parts ?? [])
        .filter((part) => part.kind === "text" && part.text)
        .map((part) => part.text)
        .join("\n")
        .trim();
      if (body) {
        text = body;
        break;
      }
    }
    if (!text) {
      toast.add({ title: "Belum ada jawaban assistant", type: "error" });
      return;
    }
    try {
      const title = text.split("\n").map((line) => line.trim()).find(Boolean)?.slice(0, 80) ?? "Todo dari chat";
      await todoAdd({
        title,
        prompt: text.slice(0, 20000),
        projectDir: active.directory,
        model: active.model,
        agent: active.agent,
        priority: 1,
      });
      localStorage.setItem("opencode-todo.todo.queueActive", "1");
      await todoQueueStart().catch(() => null);
      toast.add({
        title: "Dijadikan todo & antrean dijalankan",
        description: title,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menambah todo", description: String(err), type: "error" });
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
    exportMarkdownFile,
    saveAsTodo,
    cancelInboxItem,
    sendNow,
    moveQueue,
  };
}
