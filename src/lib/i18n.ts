import { useAppSettings } from "@/lib/settings";

const MESSAGES: Record<"id" | "en", Record<string, string>> = {
  id: {
    "nav.overview": "Ringkasan",
    "nav.chat": "Chat",
    "nav.todo": "Tugas",
    "nav.monitor": "Pemantauan",
    "nav.extensions": "Ekstensi",
    "nav.logs": "Log",
    "nav.settings": "Pengaturan",
    "common.refresh": "Muat ulang",
    "common.loading": "Memuat…",
  },
  en: {
    "nav.overview": "Overview",
    "nav.chat": "Chat",
    "nav.todo": "Tasks",
    "nav.monitor": "Monitoring",
    "nav.extensions": "Extensions",
    "nav.logs": "Logs",
    "nav.settings": "Settings",
    "common.refresh": "Reload",
    "common.loading": "Loading…",
  },
};

export function translate(language: "id" | "en", key: string): string {
  return MESSAGES[language][key] ?? MESSAGES.id[key] ?? key;
}

export function useI18n() {
  const settings = useAppSettings();
  const language = settings.language === "en" ? "en" : "id";
  return (key: string) => translate(language, key);
}
