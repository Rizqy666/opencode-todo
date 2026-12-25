# PRD — opencode-todo (desktop modular opencode-hop)

Status: draft v0.1 (18 Des 2026). Sumber kebenaran fitur sampai user memutuskan lain.

## 1. Tujuan

Aplikasi desktop Windows untuk operator tunggal yang membungkus `opencode-hop` (CLI) dengan tiga nilai utama:

1. **Todo queue** — user menumpuk tugas (mis. "buatkan auth", "buatkan landing"), hop mengeksekusinya otomatis satu per satu sampai selesai.
2. **Extension manager** — tambah / on-off / hapus **skills, MCP server, plugin** (dan agent) tanpa edit file manual.
3. **Kontrol hop** — status service, start/stop/restart, log, dan (fase lanjut) pool/rotation/farm, plus chat sesi hop layaknya OpenCode desktop.

Prinsip: cepat, ringan (Tauri 2, Rust core + WebView2), sumber data = file/DB/API hop yang sudah ada.

## 2. Pengguna & lingkungan

- Single operator lokal, tanpa login, tanpa telemetry.
- Windows 11 `DESKTOP-PB0UUFP`; hop binary `C:\Users\Bian\bin\opencode-hop.exe`; service lokal `http://127.0.0.1:20672`.
- Data hop: config `~/.config/opencode`, DB `~/.local/share/opencode/opencode-hop.db`, pool `~/.config/opencode/tjk-pool.txt`.

## 2b. Keputusan arsitektur (18 Des 2026)

- **Dari nol (Tauri 2)**, bukan fork OpenCode Desktop: upstream desktop v2.6 sudah pindah ke Rune (Rust, codebase >1.3 juta baris, MIT) dan server-nya v2.6, sedangkan opencode-hop adalah binary-only fork opencode **v2.5.1** tanpa source. Semua fitur hop-specific (todo queue, extension toggles, pool/rotation/farm) toh harus dibuat sendiri.
- **Chat**: pakai **Web UI milik hop** yang sudah disajikan service hop di `http://127.0.0.1:20672/` (SPA OpenCode, SolidJS) — di-embed di webview/tab, bukan ditulis ulang. API hop di `/api/*` memakai Basic auth `opencode:<password dari service-hop.json>`; root SPA tidak butuh auth.
- Bahasa/stack: Tauri 2 (Rust core + React/TS/Vite/Tailwind v4), bukan Electron.

## 3. Definisi "modular"

- **Ekstensi pengguna**: skills (`~/.config/opencode/skills/<id>/SKILL.md`), MCP (`opencode.json` → `mcp.<id>`), plugins (`opencode.json` → `plugins[]`, `~/.config/opencode/plugins/*`), agents (`~/.config/opencode/agents/`). Bisa di-list, ditambah, di-on/off, dihapus (dengan konfirmasi).
- **Modul internal**: tiap panel = folder modul mandiri (Rust module + view React + manifest), terdaftar di registry, tanpa hardcode nama modul di core.

## 4. Batasan teknis yang diketahui

- Hop membaca config + plugin saat service start; belum ada hot-reload.
  **Solusi**: app adalah proses terpisah → setelah toggle, app minta konfirmasi lalu panggil `opencode-hop service restart`, poll `opencode-hop service status` sampai siap. Toggle beruntun di-debounce jadi satu restart.
- CLI resmi tersedia dan dipakai untuk mutasi: `opencode-hop mcp list/add`, `opencode-hop plugin list/add/remove`, `opencode-hop service start|restart|status|stop`, `opencode-hop session list|export`, `opencode-hop run`.
- Skill tidak punya CLI → app kelola folder: nonaktif = pindah ke folder disabled milik app (state dicatat), aktif = pindah balik ke `skills/`.
- Farming akun dikelola Gretong upstream (`opencode-hop`); app tidak menjalankan farm runner sendiri.
- Service hop tidak boleh direstart dari proses hop sendiri; app desktop adalah proses terpisah (aman).

## 5. Scope MVP (v0.1)

| #   | Fitur               | Ringkasan                                                                                                                                                                                                                                                                                                           | Kriteria selesai                                                                                   |
| --- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| M1  | App shell + core    | Window Tauri 2, sidebar modul dari registry, routing, theme, path/log/app-DB core                                                                                                                                                                                                                                   | App jalan `npm run tauri dev`, sidebar menampilkan modul terdaftar                                 |
| M2  | Service             | Status service (online/offline + URL), start/stop/restart dengan konfirmasi, info provider aktif (masked)                                                                                                                                                                                                           | Aksi memanggil CLI/API resmi, status ter-refresh                                                   |
| M3  | Todo queue (Kanban) | Board kanban 4 kolom (Antrean / Berjalan / Selesai / Gagal). Tambah todo (title + prompt + projectDir + model/agent opsional), reorder di kolom Antrean, hapus (konfirmasi), antrean jalan berurutan (concurrency 1), pause/retry/cancel, status `pending/running/done/failed/blocked/cancelled`, progres streaming | Tambah 3 todo -> runner eksekusi satu-satu via `opencode-hop run`, hasil tersimpan, UI update live |
| M4  | Logs (ringan)       | Tail log hop + log app (redacted), filter modul                                                                                                                                                                                                                                                                     | Nggak pernah menampilkan key/password                                                              |
| M5  | Settings            | Path hop (read-only default dari env), preferensi UI (tema, auto-run todo)                                                                                                                                                                                                                                          | Tersimpan di app DB                                                                                |

## 6. Fase berikutnya

- v0.2 **Extensions**: list/tambah/on-off/hapus skills, MCP, plugins, agents + restart flow terkonfirmasi.
- v0.3 **Chat**: sesi percakapan hop (list sesi, buka sesi, kirim pesan, stream jawaban, pilih model/combo) via API/CLI hop.
- v0.4 **Pool / Rotation**: daftar key masked, status cooldown, guard state, force rotate (farm akun dipindah ke Gretong upstream `opencode-hop`).
- v0.5 Packaging: installer (`tauri build`), ikon.

## 7. Non-goal

- Bukan fork engine hop; tidak mengubah DB/skema hop, tidak mengubah plugin multi-account.
- Tidak multi-user, tidak cloud sync, tidak telemetry.
- Tidak menawarkan farm runner custom di app.
- Tidak menulis key/secret ke disk milik app dalam bentuk plaintext yang tidak perlu.

## 8. Alur utama

### 8.1 Todo queue

1. User buka modul Todo, klik "Tambah todo", isi title + prompt + projectDir (+ model/agent opsional) → status `pending`.
2. User klik Start (atau auto-run jika diaktifkan) → runner mengambil `pending` paling atas, set `running`, jalankan `opencode-hop run --session <id> --format json --title <title> <prompt>` dengan cwd `projectDir`.
3. Output diparse streaming → event `todo:progress` ke UI; ringkasan disimpan di todo.
4. Exit 0 → `done`; non-zero/timeout → `failed` + error ringkas; rate-limit/quota yang tidak teratasi → `blocked` (tidak retry otomatis).
5. Runner lanjut ke `pending` berikutnya. Pause = tidak mengambil todo baru; todo yang sedang jalan diselesaikan atau di-cancel sesuai aksi user.

### 8.2 Extensions (v0.2)

1. User buka tab Extensions → daftar per kategori (Skills, MCP, Plugins, Agents) dengan status aktif/nonaktif.
2. Toggle off: backup config (untuk MCP/plugin) / pindah folder (skill) → status `butuh restart`.
3. User klik "Restart service" → konfirmasi → `opencode-hop service restart` → poll status sampai online → badge clear.

## 9. Keputusan terbuka

- Auto-run todo: langsung jalan setelah todo ditambah, atau tombol Start manual? (default rekomendasi: manual Start, auto-run opt-in di Settings)
- Timeout per todo (default rekomendasi: 30 menit, configurable).
- Apakah todo `failed` otomatis lanjut ke todo berikutnya atau stop antrean? (default rekomendasi: lanjut, dengan retry manual)
- Chat v0.3: pakai service hop yang sama (sesi sama dengan TUI) — perlu riset API.
