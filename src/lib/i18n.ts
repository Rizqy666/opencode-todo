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

export function useI18n() {
  const settings = useAppSettings();
  const language: Language = settings.language === "en" ? "en" : "id";
  return (key: string) => translate(language, key);
}

const EN_PHRASES: Record<string, string> = {
  "Status sistem": "System status",
  "Kondisi layanan hop, farm, dan provider saat ini.":
    "Current hop service, farm, and provider status.",
  "Layanan hop": "Hop service",
  "Farm runner": "Farm runner",
  "Pool akun": "Account pool",
  Provider: "Provider",
  Aktif: "Online",
  Mati: "Stopped",
  Stagnan: "Stalled",
  Berjalan: "Running",
  Berhenti: "Stopped",
  kunci: "keys",
  "Token terpakai": "Tokens used",
  "Estimasi biaya": "Estimated cost",
  "Akumulasi seluruh sesi hop": "Accumulated across all hop sessions",
  Tugas: "Tasks",
  "Sesi aktif hari ini": "Active sessions today",
  "Aktivitas 7 hari": "7-day activity",
  "Sesi hop per hari.": "Hop sessions per day.",
  "Ruang kerja teratas": "Top workspaces",
  "Token dan biaya per workspace.": "Tokens and cost per workspace.",
  "Rincian token": "Token breakdown",
  "Akumulasi seluruh sesi hop.": "Accumulated across all hop sessions.",
  "Lokasi hop": "Hop locations",
  "Path yang dipakai aplikasi untuk membaca data hop.": "Paths used by the app to read hop data.",
  "Hop binary": "Hop binary",
  Config: "Config",
  Data: "Data",
  "DB hop": "Hop DB",
  "Service config": "Service config",
  "App data": "App data",
  "Masuk (in)": "Input (in)",
  "Keluar (out)": "Output (out)",
  "Cache read": "Cache read",
  "prompt + konteks terkirim": "prompt + sent context",
  "balasan agen": "agent reply",
  "konteks dari cache": "context from cache",
  "Total token (in + out)": "Total tokens (in + out)",
  "Belum ada sesi.": "No sessions yet.",
  "Preset development": "Development presets",
  "Pilih tingkatan — skill/MCP yang belum terpasang otomatis dipasang dari skills.sh / CLI hop, lalu dipilihkan sesuai level.":
    "Pick a level — missing skills/MCP are installed from skills.sh / hop CLI and selected for that level.",
  "MCP server": "MCP servers",
  "Server MCP yang aktif untuk ruang kerja baru.": "MCP servers enabled for new workspaces.",
  Skill: "Skills",
  "Skill yang dilampirkan otomatis ke prompt ruang kerja.":
    "Skills attached automatically to workspace prompts.",
  Plugin: "Plugins",
  "Plugin config yang dipakai ruang kerja baru.": "Config plugins used by new workspaces.",
  "Tambahkan MCP, skill, atau plugin default untuk ruang kerja baru.":
    "Add default MCPs, skills, or plugins for new workspaces.",
  "Tambah manual (nama MCP / skill id)": "Add manually (MCP name / skill id)",
  Tambah: "Add",
  "Upload file": "Upload file",
  aktif: "active",
  nonaktif: "inactive",
  dipilih: "selected",
  "dipilih.": "selected.",
  "Audit file sebelum diimpor": "Audit file before importing",
  "Lolos audit: tidak ditemukan pola berbahaya.": "Audit passed: no dangerous patterns found.",
  "Tidak lolos audit — impor diblokir": "Audit failed — import blocked",
  Batal: "Cancel",
  Impor: "Import",
  "Simpan token": "Save token",
  "Hapus token": "Remove token",
  "Token belum diatur": "Token not set",
  "Token GitHub tersimpan": "GitHub token saved",
  "Pembaruan & GitHub": "Updates & GitHub",
  Pembaruan: "Updates",
  Pengaturan: "Settings",
  "Muat ulang": "Reload",
  "Gagal memuat": "Failed to load",
  Gagal: "Failed",
  Selesai: "Done",
  Menunggu: "Pending",
  Terblokir: "Blocked",
  Dibatalkan: "Cancelled",
  tinggi: "high",
  rendah: "low",
  "Lihat output": "View output",
  "Buka chat": "Open chat",
  "Kosong.": "Empty.",
  Antrean: "Queue",
  "Semua ruang kerja": "All workspaces",
  "Tambah tugas": "Add task",
  "Buka kanban": "Open kanban",
  "Belum ada tugas": "No tasks yet",
  "terakhir:": "last:",
  antre: "queued",
  jalan: "running",
  selesai: "done",
  gagal: "failed",
  "Auto-run": "Auto-run",
  "Start antrean": "Start queue",
  Pause: "Pause",
  "Todo baru": "New todo",
  "Tugas baru": "New task",
  Judul: "Title",
  "Ruang kerja": "Workspace",
  "Folder project": "Project folder",
  "Folder lain…": "Other folder…",
  Prompt: "Prompt",
  Model: "Model",
  Agen: "Agent",
  Prioritas: "Priority",
  Normal: "Normal",
  Tinggi: "High",
  Rendah: "Low",
  "Opsional.": "Optional.",
  "Tambah ke antrean": "Add to queue",
  "Hapus tugas": "Delete task",
  Hapus: "Delete",
  Pindahkan: "Move",
  Pulihkan: "Restore",
  "Pulihkan sesi": "Restore session",
  "Hapus permanen": "Delete permanently",
  Sampah: "Trash",
  "Sampah chat": "Chat trash",
  "Sampah kosong.": "Trash is empty.",
  "Impor sesi": "Import session",
  "Chat baru": "New chat",
  "Cari sesi...": "Search sessions...",
  "Semua workspace": "All workspaces",
  "Pesan baru": "New message",
  "Belum ada sesi": "No sessions yet",
  "Mulai percakapan baru dengan hop.": "Start a new conversation with hop.",
  "Sesi dengan folder…": "Session with folder…",
  "Ganti nama": "Rename",
  Sematkan: "Pin",
  "Lepas sematan": "Unpin",
  "Duplikat (fork)": "Duplicate (fork)",
  "Pindahkan ke ruang kerja": "Move to workspace",
  "Belum ada ruang kerja": "No workspaces yet",
  "Hapus sesi": "Delete session",
  "Pindahkan ke Sampah": "Move to Trash",
  "Pulihkan sesi dari Sampah?": "Restore session from Trash?",
  "Ekspor chat markdown": "Export chat markdown",
  "Ekspor JSON sesi": "Export session JSON",
  Kirim: "Send",
  Hentikan: "Stop",
  "Tulis pesan untuk hop…": "Write a message for hop…",
  "Lampirkan berkas": "Attach file",
  "Lepaskan file untuk melampirkan": "Drop files to attach",
  "Enter kirim · Shift+Enter baris baru · drag/paste lampiran":
    "Enter to send · Shift+Enter new line · drag/paste attachments",
  "Hop sedang bekerja — pesan akan masuk antrean…": "Hop is working — message will be queued…",
  "Pesan baru akan masuk antrean": "New message will be queued",
  "Hop bekerja · klik spinner untuk berhenti": "Hop working · click spinner to stop",
  "Proses latar": "Background processes",
  Lanjutan: "Advanced",
  Perubahan: "Changes",
  berjalan: "running",
  "Menunggu jawaban…": "Waiting for reply…",
  "Konteks diringkas": "Context compacted",
  "Konteks sedang diringkas…": "Compacting context…",
  "Pemadatan konteks gagal": "Context compaction failed",
  "Tampilkan pesan lama": "Load older messages",
  "Muat pesan lama": "Load older messages",
  Tampilkan: "Show",
  "pesan sebelumnya": "older messages",
  Patched: "Patched",
  "Pertanyaan ke pengguna": "Question to user",
  Tool: "Tool",
  input: "input",
  output: "output",
  "Mau kerjakan apa?": "What do you want to work on?",
  "Lanjutkan:": "Continue:",
  Rename: "Rename",
  Simpan: "Save",
  Tutup: "Close",
  "Kirim jawaban": "Send answer",
  "Izin diperlukan:": "Permission required:",
  "Izinkan sekali": "Allow once",
  "Selalu izinkan": "Always allow",
  Tolak: "Reject",
  "Sesi di-fork": "Session forked",
  "Pesan terakhir di-undo": "Last message undone",
  "Sesi diimpor": "Session imported",
  "Jawaban form terkirim": "Form answer sent",
  "Export gagal": "Export failed",
  "Import gagal": "Import failed",
  "Backup dipulihkan": "Backup restored",
  "Ekspor backup": "Export backup",
  "Impor backup": "Import backup",
  Changelog: "Changelog",
  "Cek pembaruan": "Check for updates",
  "Cek…": "Checking…",
  "Sudah versi terbaru": "Already up to date",
  "Cek pembaruan gagal": "Update check failed",
  Layanan: "Service",
  "Pool Akun": "Account Pool",
  Farm: "Farm",
  Segarkan: "Refresh",
  "Tambah MCP": "Add MCP",
  "Tambah server MCP": "Add MCP server",
  Nama: "Name",
  URL: "URL",
  "Remote (URL)": "Remote (URL)",
  "Lokal (command)": "Local (command)",
  Putuskan: "Disconnect",
  Hubungkan: "Connect",
  Terpasang: "Installed",
  Pasang: "Install",
  Cari: "Search",
  Sebelumnya: "Previous",
  Berikutnya: "Next",
  "Skill ({n})": "Skills ({n})",
  MCP: "MCP",
  "skills.sh": "skills.sh",
  "Belum ada skill": "No skills yet",
  "Folder skills di config masih kosong.": "Skills folder in config is empty.",
  Nonaktifkan: "Disable",
  Aktifkan: "Enable",
  "Belum ada server MCP": "No MCP servers yet",
  "Tambah MCP lewat tombol Tambah MCP.": "Add an MCP server with the Add MCP button.",
  "Cari skill di skills.sh… (mis. react, supabase)":
    "Search skills on skills.sh… (e.g. react, supabase)",
  "Sedang trending di skills.sh": "Trending on skills.sh",
  "Tidak ada hasil.": "No results.",
  "Katalog skill": "Skill catalog",
  "Plugin di config": "Config plugins",
  "Plugin berjalan": "Running plugins",
  Semua: "All",
  Error: "Error",
  Warn: "Warn",
  Info: "Info",
  Debug: "Debug",
  "Filter teks…": "Filter text…",
  "Ikuti line terbaru": "Follow latest line",
  "Auto: aktif": "Auto: on",
  "Auto: mati": "Auto: off",
  baris: "lines",
  "baris.": "lines.",
  Kosong: "Empty",
  Ringkasan: "Overview",
  Chat: "Chat",
  Pemantauan: "Monitoring",
  Ekstensi: "Extensions",
  Log: "Log",
  "Tema terang": "Light theme",
  "Tema gelap": "Dark theme",
  Tentang: "About",
  "Tentang aplikasi": "About app",
  Kembali: "Back",
  "Tampilkan N pesan sebelumnya": "Show older messages",
  Background: "Background",
  "Aktivitas latar": "Background activity",
  "Proses dan pekerjaan yang sedang berjalan di belakang layar.":
    "Processes and jobs currently running in the background.",
  "Tidak ada aktivitas latar.": "No background activity.",
  "Tidak ada": "None",
  "Tidak ada key diblok.": "No blocked keys.",
  "Pool kosong.": "Pool is empty.",
  "Kredensial hop": "Hop credentials",
  "Total key pool": "Total pool keys",
  "Key thk": "thk keys",
  "Guard bad": "Guard bad",
  "Key pool": "Pool keys",
  "Key diblok guard": "Guard-blocked keys",
  "Key yang diblok guard (long-term bad).": "Keys blocked by guard (long-term bad).",
  "Runner farm": "Farm runner",
  "Status proses harvest TokenHarbor (slot 1).": "TokenHarbor harvest process status (slot 1).",
  "Restart runner": "Restart runner",
  "Lihat log": "View log",
  "Mulai ulang layanan hop": "Restart hop service",
  "Mulai ulang": "Restart",
  Mulai: "Start",
  "Provider aktif": "Active providers",
  Profile: "Profile",
  Daftar: "List",
  Jumlah: "Count",
  Lokasi: "Location",
  Refresh: "Refresh",
  Statistik: "Statistics",
  Total: "Total",
  "Tambah ruang kerja": "Add workspace",
  "Ruang kerja baru": "New workspace",
  "Petakan folder kerja. Sesi dan tugas di folder itu masuk ruang kerja ini.":
    "Map a working folder. Sessions and tasks in that folder belong to this workspace.",
  Folder: "Folder",
  "Pilih…": "Browse…",
  "Folder harus sudah ada.": "Folder must already exist.",
  "Lanjutan · MCP, skill, plugin": "Advanced · MCP, skills, plugins",
  "Default dari Pengaturan. Biarkan kosong untuk memakai default.":
    "Defaults from Settings. Leave empty to use defaults.",
  "Memuat…": "Loading…",
  "Menyimpan…": "Saving…",
  "Menyalin…": "Copying…",
  "Memulai ulang…": "Restarting…",
  "Memulai…": "Starting…",
  "Menghentikan…": "Stopping…",
  "Nama MCP wajib diisi": "MCP name is required",
  "Header (opsional, satu key=value per baris)": "Headers (optional, one key=value per line)",
  "Env (opsional, satu key=value per baris)": "Env (optional, one key=value per line)",
  "Command (satu argumen per baris, baris pertama = program)":
    "Command (one argument per line, first line = program)",
  "Pilih file": "Pick file",
  "Gagal memuat log": "Failed to load logs",
  "Gagal memuat status": "Failed to load status",
  "Gagal memuat pool": "Failed to load pool",
  "Gagal memuat farm": "Failed to load farm",
  "Gagal memuat ringkasan": "Failed to load overview",
  "Gagal memuat ekstensi": "Failed to load extensions",
  "Aksi gagal": "Action failed",
  "Antrean dijeda": "Queue paused",
  "Todo yang sedang berjalan diselesaikan dulu, lalu antrean berhenti.":
    "The running todo finishes first, then the queue stops.",
  "Backup harian": "Daily backup",
  "Budget per sesi (USD)": "Per-session budget (USD)",
  "Preset tampilan": "Display preset",
  Comfortable: "Comfortable",
  Compact: "Compact",
  "Bahasa antarmuka": "Interface language",
  Indonesia: "Indonesian",
  "English (beta)": "English (beta)",
  "Label utama (navigasi) mengikuti bahasa ini.": "Main labels follow this language.",
  "Nama pengguna": "Display name",
  "Ukuran font": "Font size",
  "Profil & tampilan": "Profile & appearance",
  "Blok pesan": "Message blocks",
  "Perilaku & antrean": "Behavior & queue",
  "Default ruang kerja": "Workspace defaults",
  Reasoning: "Reasoning",
  Terbuka: "Expanded",
  Tertutup: "Collapsed",
  Pratinjau: "Preview",
  "Judul saja": "Headline only",
};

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
  const hit = EN_PHRASES[trimmed];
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
    const hit = EN_PHRASES[current.trim()];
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
