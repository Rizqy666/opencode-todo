import { toast } from "@/components/ui/toast";
import { chatMessages, chatRevert, type ChatFileInput } from "@/lib/invoke";
import { messageText } from "./chatUtils";
import type { ChatState } from "./useChatState";

type SendFn = (text: string, files?: ChatFileInput[]) => Promise<void>;

export function useChatEditActions(state: ChatState, send: SendFn) {
  const { activeId, messages, setMessages, setError, activeIds } = state;

  const reloadAfterRevert = async (sessionId: string) => {
    const page = await chatMessages(sessionId);
    setMessages(page.messages);
  };

  const busyGuard = (action: string) => {
    if (!activeId || !activeIds.includes(activeId)) return false;
    toast.add({
      title: "Sesi sedang berjalan",
      description: `Tunggu atau stop dulu sebelum ${action}.`,
      type: "error",
    });
    return true;
  };

  const editMessage = async (messageId: string, text: string) => {
    const trimmed = text.trim();
    if (!activeId || !trimmed || busyGuard("edit")) return;
    try {
      await chatRevert(activeId, messageId, false);
      await reloadAfterRevert(activeId);
      await send(trimmed, []);
    } catch (err: unknown) {
      setError(String(err));
      toast.add({ title: "Gagal edit pesan", description: String(err), type: "error" });
    }
  };

  const replayMessage = async (assistantMessageId: string) => {
    if (!activeId || busyGuard("ulangi")) return;
    const index = messages.findIndex((message) => message.id === assistantMessageId);
    let userMessage: (typeof messages)[number] | null = null;
    for (let i = index >= 0 ? index : messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === "user") {
        userMessage = messages[i];
        break;
      }
    }
    const text = userMessage ? messageText(userMessage) : "";
    if (!userMessage || !text) {
      toast.add({
        title: "Pesan user tidak ditemukan",
        description: "Tidak ada pertanyaan sebelum jawaban ini.",
        type: "error",
      });
      return;
    }
    try {
      await chatRevert(activeId, userMessage.id, false);
      await reloadAfterRevert(activeId);
      await send(text, []);
    } catch (err: unknown) {
      setError(String(err));
      toast.add({ title: "Gagal ulangi jawaban", description: String(err), type: "error" });
    }
  };

  return { editMessage, replayMessage };
}
