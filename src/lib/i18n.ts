import { EN_PHRASES } from "@/lib/i18n-phrases";
import { translatePattern } from "@/lib/i18n-patterns";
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
    "common.theme.light": "Tema terang",
    "common.theme.dark": "Tema gelap",
    "common.about": "Tentang",
    "overview.title": "Ringkasan",
    "overview.desc": "Desktop modular opencode-hop.",
    "overview.status": "Status sistem",
    "overview.statusDesc": "Kondisi layanan hop, farm, dan provider saat ini.",
    "overview.tokens": "Token terpakai",
    "overview.cost": "Estimasi biaya",
    "overview.tasks": "Tugas",
    "overview.activeToday": "Sesi aktif hari ini",
    "overview.activity": "Aktivitas 7 hari",
    "overview.activityDesc": "Sesi hop per hari.",
    "overview.workspaces": "Ruang kerja teratas",
    "overview.workspacesDesc": "Token dan biaya per workspace.",
    "overview.tokenDetail": "Rincian token",
    "overview.tokenDetailDesc": "Akumulasi seluruh sesi hop.",
    "overview.hopPaths": "Lokasi hop",
    "overview.hopPathsDesc": "Path yang dipakai aplikasi untuk membaca data hop.",
    "todo.title": "Tugas",
    "todo.desc":
      "Antrean tugas per ruang kerja yang dieksekusi hop berurutan (1 dalam satu waktu).",
    "todo.new": "Todo baru",
    "todo.autoRun": "Auto-run",
    "todo.startQueue": "Start antrean",
    "todo.pause": "Pause",
    "monitor.title": "Pemantauan",
    "monitor.desc": "Layanan hop, pool akun, dan farm dalam satu halaman.",
    "monitor.service": "Layanan",
    "monitor.pool": "Pool Akun",
    "monitor.farm": "Farm",
    "extensions.title": "Ekstensi",
    "extensions.desc": "Skill, MCP server, dan plugin yang tersedia untuk hop.",
    "logs.title": "Log",
    "logs.desc": "Tail log hop, farm runner, dan aplikasi (secret dimask).",
    "settings.title": "Pengaturan",
    "settings.desc": "Tampilan, perilaku chat, blok pesan, dan default.",
    "settings.profile": "Profil & tampilan",
    "settings.profileDesc": "Identitas dan ukuran tampilan percakapan.",
    "settings.blocks": "Blok pesan",
    "settings.blocksDesc": "Kondisi awal saat blok pesan muncul di chat.",
    "settings.defaults": "Default ruang kerja",
    "settings.defaultsDesc":
      "Dipakai otomatis saat membuat ruang kerja baru di Chat. Tiap ruang kerja tetap bisa menimpanya lewat bagian Lanjutan.",
    "settings.behavior": "Perilaku & antrean",
    "settings.behaviorDesc": "Shortcut, budget, antrean tugas, farm, dan backup.",
    "settings.language": "Bahasa antarmuka",
    "settings.username": "Nama pengguna",
    "settings.fontSize": "Ukuran font",
    "settings.preset": "Preset tampilan",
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
    "common.theme.light": "Light theme",
    "common.theme.dark": "Dark theme",
    "common.about": "About",
    "overview.title": "Overview",
    "overview.desc": "Modular desktop for opencode-hop.",
    "overview.status": "System status",
    "overview.statusDesc": "Current state of the hop service, farm, and providers.",
    "overview.tokens": "Tokens used",
    "overview.cost": "Estimated cost",
    "overview.tasks": "Tasks",
    "overview.activeToday": "Active sessions today",
    "overview.activity": "7-day activity",
    "overview.activityDesc": "Hop sessions per day.",
    "overview.workspaces": "Top workspaces",
    "overview.workspacesDesc": "Tokens and cost per workspace.",
    "overview.tokenDetail": "Token breakdown",
    "overview.tokenDetailDesc": "Accumulated across all hop sessions.",
    "overview.hopPaths": "Hop locations",
    "overview.hopPathsDesc": "Paths used by the app to read hop data.",
    "todo.title": "Tasks",
    "todo.desc": "Per-workspace task queue executed by hop one at a time.",
    "todo.new": "New todo",
    "todo.autoRun": "Auto-run",
    "todo.startQueue": "Start queue",
    "todo.pause": "Pause",
    "monitor.title": "Monitoring",
    "monitor.desc": "Hop service, account pool, and farm on one page.",
    "monitor.service": "Service",
    "monitor.pool": "Account Pool",
    "monitor.farm": "Farm",
    "extensions.title": "Extensions",
    "extensions.desc": "Skills, MCP servers, and plugins available to hop.",
    "logs.title": "Logs",
    "logs.desc": "Tail of hop, farm runner, and app logs (secrets masked).",
    "settings.title": "Settings",
    "settings.desc": "Appearance, chat behavior, message blocks, and defaults.",
    "settings.profile": "Profile & appearance",
    "settings.profileDesc": "Identity and conversation display size.",
    "settings.blocks": "Message blocks",
    "settings.blocksDesc": "Initial state when message blocks appear in chat.",
    "settings.defaults": "Workspace defaults",
    "settings.defaultsDesc":
      "Applied automatically when creating a new workspace in Chat. Each workspace can override via Advanced.",
    "settings.behavior": "Behavior & queue",
    "settings.behaviorDesc": "Shortcuts, budget, task queue, farm, and backup.",
    "settings.language": "Interface language",
    "settings.username": "Display name",
    "settings.fontSize": "Font size",
    "settings.preset": "Display preset",
  },
};

export type Language = "id" | "en";

export function translate(language: Language, key: string): string {
  return MESSAGES[language][key] ?? MESSAGES.id[key] ?? key;
}

export function translateText(language: Language, text: string): string {
  if (language !== "en" || text.trim() === "") return text;
  const trimmed = text.trim();
  const hit = EN_PHRASES[trimmed] ?? translatePattern(trimmed);
  return hit ? text.replace(trimmed, hit) : text;
}

export function useI18n() {
  const settings = useAppSettings();
  const language: Language = settings.language === "en" ? "en" : "id";
  return (key: string) => translate(language, key);
}

function isSkipped(node: Node): boolean {
  let el: Element | null =
    node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  while (el) {
    if (
      el.matches(
        "code, pre, textarea, script, style, [contenteditable], [data-no-i18n], .markdown, [data-slot='message-scroller-viewport'], .log-scroll, .font-mono",
      )
    ) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

type TranslatedEntry = { original: string; translated: string };

const textState = new WeakMap<Text, TranslatedEntry>();
const attrState = new WeakMap<Element, Map<string, TranslatedEntry>>();
const ATTRS = ["placeholder", "title", "aria-label"] as const;

function applyText(node: Text, locale: Language) {
  const state = textState.get(node);
  const current = node.textContent ?? "";
  if (locale === "id") {
    if (state && current === state.translated && current !== state.original) {
      node.textContent = state.original;
    }
    textState.delete(node);
    return;
  }
  if (state && current === state.translated) {
    return;
  }
  const trimmed = current.trim();
  const hit = EN_PHRASES[trimmed] ?? translatePattern(trimmed);
  if (!hit) {
    textState.delete(node);
    return;
  }
  const translated = current.replace(trimmed, hit);
  if (translated === current) return;
  textState.set(node, { original: current, translated });
  node.textContent = translated;
}

function applyAttrs(el: Element, locale: Language) {
  let map = attrState.get(el);
  for (const attr of ATTRS) {
    const current = el.getAttribute(attr);
    if (current === null) continue;
    const state = map?.get(attr);
    if (locale === "id") {
      if (state && current === state.translated && current !== state.original) {
        el.setAttribute(attr, state.original);
      }
      map?.delete(attr);
      continue;
    }
    if (state && current === state.translated) continue;
    const hit = EN_PHRASES[current.trim()] ?? translatePattern(current.trim());
    if (!hit) {
      map?.delete(attr);
      continue;
    }
    if (!map) {
      map = new Map();
      attrState.set(el, map);
    }
    map.set(attr, { original: current, translated: hit });
    el.setAttribute(attr, hit);
  }
}

function walk(root: Node, locale: Language) {
  if (root.nodeType === Node.TEXT_NODE) {
    if (!isSkipped(root)) applyText(root as Text, locale);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_NODE) return;
  if (root instanceof Element) {
    if (isSkipped(root)) return;
    applyAttrs(root, locale);
  }
  for (const child of Array.from(root.childNodes)) walk(child, locale);
}

export function applyDomTranslation(locale: Language) {
  if (typeof document === "undefined") return () => {};
  let applying = false;
  const run = (node: Node) => {
    applying = true;
    try {
      walk(node, locale);
    } finally {
      applying = false;
    }
  };
  run(document.body);
  if (locale === "id") return () => {};
  const observer = new MutationObserver((mutations) => {
    if (applying) return;
    for (const mutation of mutations) {
      if (mutation.type === "characterData") {
        const parent = mutation.target.parentElement;
        if (parent && !isSkipped(parent)) run(mutation.target.parentNode ?? mutation.target);
      } else if (mutation.type === "childList") {
        for (const added of Array.from(mutation.addedNodes)) run(added);
      } else if (mutation.type === "attributes" && mutation.target instanceof Element) {
        run(mutation.target);
      }
    }
  });
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [...ATTRS],
  });
  return () => observer.disconnect();
}
