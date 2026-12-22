import { toast } from "@/components/ui/toast";
import { chatContextUsage, chatSend, chatSetModel, type ChatFileInput } from "@/lib/invoke";
import { fallbackCandidates, isFallbackError, parseModelValue } from "@/lib/modelRouting";
import type { AppSettings } from "@/lib/settings";
import type { ChatState } from "./useChatState";

function variantKey(sessionId: string) {
  return `opencode-todo.chat.variant.${sessionId}`;
}

export function useChatModelActions(state: ChatState, settings: AppSettings) {
  const { activeId, sessions, setSessions, setUsage, setVariant } = state;

  const applyDefaultModel = async (sessionId: string): Promise<string | null> => {
    const value = settings.defaultModel.trim();
    const parsed = parseModelValue(value);
    if (!parsed) return null;
    const variant = settings.defaultModelVariant.trim();
    try {
      await chatSetModel(sessionId, parsed.providerId, parsed.modelId, variant || undefined);
      if (variant) localStorage.setItem(variantKey(sessionId), variant);
      return value;
    } catch {
      return null;
    }
  };

  const sendWithFallback = async (
    sessionId: string,
    text: string,
    files: ChatFileInput[],
    delivery: "steer" | "queue" | undefined,
    skills: string[],
    currentModel: string,
  ) => {
    const attempt = () => chatSend(sessionId, text, files, delivery, skills);
    try {
      await attempt();
      return;
    } catch (firstError) {
      const candidates = fallbackCandidates(settings.fallbackModels).filter(
        (candidate) => candidate !== currentModel,
      );
      if (!isFallbackError(String(firstError)) || candidates.length === 0) throw firstError;
      let lastError: unknown = firstError;
      for (const candidate of candidates) {
        const parsed = parseModelValue(candidate);
        if (!parsed) continue;
        try {
          await chatSetModel(sessionId, parsed.providerId, parsed.modelId, parsed.variant);
          if (parsed.variant) localStorage.setItem(variantKey(sessionId), parsed.variant);
          else localStorage.removeItem(variantKey(sessionId));
          await attempt();
          chatContextUsage(sessionId)
            .then(setUsage)
            .catch(() => {});
          const label = `${parsed.providerId}/${parsed.modelId}`;
          setSessions((prev) =>
            prev.map((item) => (item.id === sessionId ? { ...item, model: label } : item)),
          );
          toast.add({
            title: "Fallback model",
            description: `Pindah ke ${label} setelah model sebelumnya gagal.`,
            type: "success",
          });
          return;
        } catch (err: unknown) {
          lastError = err;
        }
      }
      throw lastError;
    }
  };

  const changeModel = async (value: string, variant?: string) => {
    if (!activeId || !value) return;
    const parsed = parseModelValue(value);
    if (!parsed) return;
    const nextVariant = variant ?? "";
    try {
      await chatSetModel(activeId, parsed.providerId, parsed.modelId, nextVariant || undefined);
      if (nextVariant) localStorage.setItem(variantKey(activeId), nextVariant);
      else localStorage.removeItem(variantKey(activeId));
      setVariant(nextVariant);
      setSessions((prev) =>
        prev.map((item) => (item.id === activeId ? { ...item, model: value } : item)),
      );
      chatContextUsage(activeId)
        .then(setUsage)
        .catch(() => {});
      toast.add({ title: "Model diganti", description: value, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal ganti model", description: String(err), type: "error" });
    }
  };

  const changeVariant = async (variant: string) => {
    if (!activeId) return;
    const session = sessions.find((item) => item.id === activeId);
    if (!session?.model) return;
    await changeModel(session.model, variant);
  };

  return { applyDefaultModel, sendWithFallback, changeModel, changeVariant };
}
