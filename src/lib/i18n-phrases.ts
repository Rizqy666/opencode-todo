import { EN_PHRASES_CHAT } from "@/lib/phrases/en-phrases-chat";
import { EN_PHRASES_CORE } from "@/lib/phrases/en-phrases-core";
import { EN_PHRASES_EXTRA } from "@/lib/phrases/en-phrases-extra";
import { EN_PHRASES_PAGES } from "@/lib/phrases/en-phrases-pages";

export const EN_PHRASES: Record<string, string> = {
  ...EN_PHRASES_CORE,
  ...EN_PHRASES_CHAT,
  ...EN_PHRASES_PAGES,
  ...EN_PHRASES_EXTRA,
};
