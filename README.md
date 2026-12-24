# opencode-todo

Aplikasi desktop modular untuk [opencode-hop](https://github.com/TkgJamuKeliling/opencode-hop) — chat & riwayat sesi, kanban todo dengan antrean otomatis, kontrol layanan, pool akun, farm TokenHarbor, manajer ekstensi (skill, MCP, plugin, skills.sh), log viewer, dan pengaturan dalam satu app lokal Windows.

Dibangun dengan **Tauri 2** (Rust core + WebView2) dan **React + TypeScript + Vite + Tailwind CSS v4 + shadcn/ui**. Ringan, lokal, tanpa telemetry.

![opencode-todo — Chat dengan tool calls, diff, dan panel sesi](docs/screenshots/app.png)

## Fitur

- **Ringkasan** — status layanan hop, token in/out/cache/total, estimasi biaya, rincian per ruang kerja, budget per sesi + peringatan konteks.
- **Chat** - sesi dikelompokkan per hari, pin/rename/hapus ke Sampah (bisa dipulihkan), pindah ruang kerja, streaming SSE realtime, pagination pesan lama, antrean pesan (steer/queue/naik/turun/batal), slash command termasuk `/compact`, lampiran gambar/berkas (drag & drop ke seluruh area chat), blok Thinking/execute/Patch collapsible dengan diff side-by-side, markdown termasuk tabel, badge token/konteks, proses latar (shell/PTY), pesan pemadatan konteks (compaction), draft tersimpan per sesi, **pencarian full-text isi pesan**, **model picker + variant/reasoning effort + fallback chain + banding model**, **pratinjau artefak HTML/SVG/Markdown**, **split view dua sesi**, **prompt library**, **jadikan todo**, simpan chat `.md`, **tangkap layar + OCR**, **input suara**, **auto-title**, **memori workspace**, dan **hooks workspace** (turn end/manual).
- **Git** — panel per ruang kerja: status working tree, diff per file (staged/working), stage/unstage (satuan/semua), commit, restore file ke HEAD dengan konfirmasi.
- **Alat workspace di chat** — terminal (program langsung tanpa shell, timeout, output redacted), file explorer + editor teks (path dibatasi di dalam workspace, tulis atomik).
- **Mode agen Kalem / Brutal** - switch di toolbar chat: Kalem = hati-hati dan minta izin, Brutal = red team agresif untuk security testing dengan direktif + skill `red-team` otomatis (konfirmasi + badge RED TEAM); proteksi aplikasi tetap aktif.
- **Tugas** — kanban prioritas (Antrean / Berjalan / Selesai / Gagal), antrean dieksekusi hop otomatis berurutan di `projectDir`, resume antrean setelah restart.
- **Pemantauan** - satu halaman bertab: **Layanan** (status, start/stop/restart/reload, provider aktif), **Pool Akun** (key masked unik dari `tjk-pool.txt`, status guard, rotasi key + force rotate), **Farm** (status runner TokenHarbor slot 1, watchdog `INGEST`, start/restart, tail log).
- **Ekstensi** — on/off skill (folder nonaktif milik app), connect/disconnect MCP, tambah MCP (remote URL / lokal command) via CLI resmi, on/off plugin config dengan backup + tulis atomik, on/off agent & command markdown, katalog skills.sh (trending, cari, pagination, install) dengan audit keamanan sebelum pasang, paket skill bawaan (termasuk Red Team) + custom (multi-select). Perubahan ekstensi memakai satu tombol restart layanan (tidak ada dialog berulang per toggle).
- **Log** - tail log hop, farm runner, dan aplikasi (redacted), auto-scroll mengikuti baris terbaru, parsing timestamp/level/pesan, filter level + teks, salin + ekspor file.
- **Pengaturan** - username, ukuran font, preset, tema terang/gelap, preferensi blok chat, bahasa (ID/EN), default MCP/skill/plugin/paket/mode ruang kerja, timeout tugas, budget per sesi + harian (auto-stop), model fallback, auto-ringkas ke memori, statistik model, auto-restart farm, backup harian, pratinjau live; tersimpan di SQLite dan ikut backup/restore.
- **Preset development** - Easy / Medium / Expert / Superadvance: otomatis memilih MCP/skill/plugin dan memasang yang belum ada (skills.sh + CLI hop); upload file skill/JSON dengan audit keamanan sebelum diimpor.
- **Auto-update** - updater bertanda tangan dari release publik GitHub (tanpa token GitHub). Data app/hop dipisah per profil user di app data; build dev memakai folder `dev` sendiri.
- **Backup** - ekspor/impor JSON v2 berisi data app (todo, workshop, setting, pin, sampah) + data chat hop (project, session, message, part) dengan backup DB hop otomatis; backup harian ke folder data app (7 terakhir).
- **Lainnya** — splash auto-bootstrap (menyalakan service hop + farm runner), command palette (`Ctrl+K`), shortcut (`Ctrl+/`), hotkey global `Ctrl+Alt+T` (todo cepat) & `Ctrl+Alt+Space` (chat), tombol Restart aplikasi di sidebar, single-instance (klik ulang memfokuskan window yang ada), tray + notifikasi (menu todo cepat, chat, sesi terbaru), error boundary + diagnostik, changelog di Tentang, cek + install pembaruan rilis GitHub.

## Prasyarat

- Windows 10/11 x64 dengan WebView2.
- `opencode-hop.exe` di `~/bin/opencode-hop.exe` (atau `%USERPROFILE%\bin\opencode-hop.exe`) beserta service-nya. Installer **membundel opencode-hop.exe sebagai sidecar**; saat first-run aplikasi menyalinnya ke `~/bin`, membuat `service-hop.json` baru (password acak) bila belum ada, dan start service. File/config/DB yang sudah ada tidak ditimpa.
- Fallback tanpa hop: kalau hop gagal disiapkan, aplikasi tetap terbuka dalam **mode Todo** — hanya modul Tugas & Pengaturan yang tampil, data tersimpan lokal; pasang/provision hop lalu restart untuk membuka Chat, Ringkasan, Pemantauan, Farm, Ekstensi, Git, dan Log.
- Plugin multi-account opencode-hop (opsional, untuk rotasi akun) di `D:\Software\AI\opencode-multi-account\v2`, terdaftar di `opencode.json`.
- Untuk build dari source: Node.js 20+ (npm) dan Rust (toolchain `x86_64-pc-windows-msvc` + Visual Studio Build Tools).

## Unduh installer

Ambil installer dari halaman [Releases](https://github.com/Rizqy666/opencode-todo/releases):

- `opencode-todo_<versi>_x64-setup.exe` — installer NSIS.
- `opencode-todo_<versi>_x64_en-US.msi` — installer MSI.
- `SHA256SUMS.txt` — checksum SHA-256 untuk verifikasi unduhan.
- `latest.json` — manifest updater (mulai rilis dengan artifact updater; tombol **Cek pembaruan** di Tentang bisa mengunduh, memasang, dan relaunch otomatis bila repo/release bisa diakses publik).

## Build dari source

```bash
npm install
npm run tauri dev     # jalankan app (Vite + Rust) untuk development
npm run tauri build   # build installer release (NSIS + MSI) di src-tauri/target/release/bundle
```

Perintah lain:

```bash
npm run typecheck             # tsc --noEmit
npm run lint                  # eslint
npm test                      # vitest
npm run build                 # tsc + vite build
cd src-tauri; cargo clippy -- -D warnings
cd src-tauri; cargo test
```

## Struktur

```text
src/                    # frontend React
  app/                  # shell, sidebar, routing, bootstrap
  modules/              # view per modul (overview, chat, todo, pool, farm, service, extensions, logs, settings)
  components/           # komponen UI bersama (shadcn/ui base)
  lib/                  # wrapper invoke (src/lib/invoke/*), tipe share, settings, i18n
src-tauri/src/
  core/                 # paths, db, error, redact, http, state, commands, stream
  modules/              # satu folder per modul (Rust: service, commands, models, ...)
docs/                   # PRD, SCHEMA, ARCHITECTURE, DEVLOG, RELEASING
CHANGELOG.md
STATUS.md
```

## Catatan keamanan & data

- **Read-only ke data hop**: DB hop `~/.local/share/opencode/opencode-hop.db` dibaca read-only. State app (todo, pin, workshop, setting) ada di SQLite milik app.
- **Secret tidak pernah dikirim ke renderer atau ditulis ke log**: password service hop dibaca Rust dari `~/.config/opencode/service-hop.json`; key akun selalu dimask (`…abcd`).
- Penulisan `opencode.json` selalu backup (`opencode.json.bak-<timestamp>`) lalu tulis atomik; nonaktifkan plugin menyimpan entri di state app tanpa menghapus data asli.
- Aksi destruktif memakai dialog konfirmasi; restart service hop hanya atas aksi eksplisit user.
- Tidak ada telemetry/analytics; panggilan jaringan hanya ke service hop lokal, GitHub (cek versi), dan skills.sh (katalog skill).

## Dibangun di atas

- [opencode-hop](https://github.com/TkgJamuKeliling/opencode-hop) — binary + service hop yang dikelola app ini (API lokal `127.0.0.1:20672`).
- [OpenCode](https://github.com/sst/opencode) — basis upstream CLI/hop beserta protokol sesi, tool, dan MCP.
- Plugin multi-account opencode-hop v2 — rotasi akun dan pemilihan key.
- [Tauri](https://tauri.app), [React](https://react.dev), [Vite](https://vite.dev), [Tailwind CSS](https://tailwindcss.com), [shadcn/ui](https://ui.shadcn.com) — stack aplikasi.
- [skills.sh](https://skills.sh) — katalog dan audit skill pihak ketiga.
- [Lucide](https://lucide.dev) — ikon.

Terima kasih ke upstream opencode-hop/OpenCode dan kontributor plugin multi-account: app ini cuma lapisan desktop lokal di atas kerja mereka.

## Lisensi

[MIT](LICENSE) © 2026 Rizqy666. Lihat [CHANGELOG.md](CHANGELOG.md) untuk riwayat versi.
