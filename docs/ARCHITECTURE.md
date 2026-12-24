# Arsitektur opencode-todo

## Gambaran

```text
┌──────────────── Tauri 2 (WebView2) ────────────────┐
│  React + TS (src/)  ── invoke command bertipe ──▶  Rust core (src-tauri) │
│    modules/*/view.tsx                               core/ + modules/*/   │
│      │ SSE event hop:event  ◀── stream.rs ──▶        │                   │
│      └── state lokal (settings, cache UI)     │      ├─ SQLite app (state) │
│                                               │      ├─ HTTP 127.0.0.1:20672 (opencode-hop) │
│                                               │      ├─ SQLite hop (read-only) │
│                                               │      ├─ opencode-hop.exe (service/mcp/run) │
│                                               │      └─ config opencode.json (backup + atomic) │
└──────────────────────────────────────────────────────────┘
```

## Modul

| Modul | Backend | Fungsi |
| --- | --- | --- |
| overview | core + chat/todo/farm/gretong/service | Dashboard status, token, biaya, aktivitas 7 hari; kartu status Farm TokenHarbor + Farm Gretong + pool gabungan |
| chat | modules/chat | Sesi, SSE, pesan + pagination, inbox, permission (+ preset izin per workspace), model + variant + fallback chain + banding model, statistik model, fork, undo, compaction, trash, lampiran, antrean, mode Kalem/Brutal (injeksi instruksi + skill red-team), draft tersimpan per sesi, pencarian full-text pesan, pratinjau artefak, split view, prompt library, jadikan todo, simpan .md, tangkap layar + OCR, input suara, auto-title, memori workspace, hooks workspace, auto-ringkas konteks (compaction otomatis saat ambang terlewati), indikator latar rinci (script/shell/sesi), konteks format terpakai/limit + persen |
| search | modules/search | Cari isi pesan lintas sesi (DB hop read-only), statistik biaya/token per model, biaya harian |
| git | modules/git | Status/diff/stage/unstage/commit/restore per ruang kerja (arg array, path relatif aman); preview file baru (untracked) + ringkasan statistik diff |
| files | modules/files | File explorer + baca/tulis teks di dalam workspace (atomic write, batas ukuran) |
| terminal | modules/terminal | Eksekusi program langsung tanpa shell per workspace (timeout, output redacted) |
| prompts | modules/prompts | Prompt library di DB app |
| hooks | modules/hooks | Hook per workspace (`turn_end` / manual) di setting `workspace_hooks` |
| capture | modules/capture | Tangkap layar, OCR (Windows.Media.Ocr), input suara (System.Speech) |
| todo | modules/todo | Kanban per workspace, runner hop CLI berurutan, progress event, timeout dari Pengaturan |
| monitor | gabungan pool + farm + service | Layanan hop, pool akun (+ rotasi key otomatis via tugas terjadwal guard, rotasi manual) |
| gretong | modules/gretong | Gateway model free-tier lokal (OpenAI-compatible, port/API dari `~/.gretong/store/config.json`, model `@grt/*`): status/doctor + `farming_enabled`, mulai/stop farm Gretong, ringkasan akun (`gretong_accounts` dari slots+catalog, slot dimask), tampil juga di halaman Pool, log realtime (`gretong_logs` tail `model-calls.log` + `serve.out` + diag, redacted, diterjemahkan; `model-calls.log` mencatat model, status 200/error, latency, dan alasan error), mutual exclusion dengan Farm TH |
| farm | modules/farm | Halaman Farm TH: runner TokenHarbor, jeda/lanjutkan via tugas terjadwal, aktivitas terakhir + log tail gabungan worker (`runs/run-*.log`) dan runner dengan terjemahan bahasa sehari-hari |
| extensions | modules/extensions | Skill on/off, MCP connect/add, plugin toggle, agent & command markdown on/off, katalog skills.sh + audit, paket skill (bawaan + custom, termasuk Red Team); setiap tab punya pencarian + pagination (8 item/halaman) |
| logs | modules/logs | Tail log hop/farm/app (redacted), terjemahan baris ke bahasa sehari-hari + ringkasan tone, sumber farm menggabungkan worker terbaru + runner, salin + ekspor file |
| cron | modules/cron | Daftar scheduled task Windows, jalankan, jeda/lanjutkan (`cron_set_enabled`), stop (`cron_stop`), log cron diterjemahkan + filter/cari |
| settings | frontend + settings SQLite | Preferensi UI, default ruang kerja (mode default, paket), timeout tugas |
| about | core/backup + core/commands | Changelog, backup/restore, cek update + install |

## Data

- **DB app**: `<app_data>/opencode-todo.db` (dev: `<app_data>/dev/opencode-todo.db`) — tabel `todos`, `settings`, `pinned_sessions`, `workshops` (kolom `advanced` JSON: mcp, skills, plugins, bundles, mode, memoryProjects), `trashed_sessions`, `detached_sessions`. Detail di `docs/SCHEMA.md`.
- **Profil user (release)**: semua data hop/gretong/farm/registrar ada di `<app_data>/profile` — config `profile/.config/opencode`, data `profile/.local/share/opencode`, state `profile/.local/state/opencode`, binary `profile/bin/opencode-hop.exe`, pool `profile/.config/opencode/tjk-pool.txt`. Spawn `opencode-hop` selalu membawa env `XDG_*` + `OPENCODE_CONFIG_DIR`/`OPENCODE_DB`/`OPENCODE_TJK_POOL` sesuai profil. Build dev memakai home global (`~/.config/opencode`, `~/.local/share/opencode`) dan app data `dev`, jadi data dev tidak nyampur dengan aplikasi release.
- **DB hop**: `profile/.local/share/opencode/opencode-hop.db` (dev: `~/.local/share/opencode/opencode-hop.db`) — dibaca read-only untuk statistik/credential aktif; ditulis hanya saat impor backup eksplisit (dengan salinan `opencode-hop.db.bak-<ts>`).
- **Config hop**: `profile/.config/opencode/opencode.json` (dev: global) — toggle plugin menulis lewat temp file + rename setelah `opencode.json.bak-<timestamp>`.
- **Secret**: password service hop hanya dipakai Rust untuk Basic auth; UI menerima data yang sudah dimask. Log di-redact sebelum dikirim ke UI.

## Chat pipeline

1. `hop_client` membaca `service-hop.json` → `HopClient` (Basic auth).
2. `core/stream.rs` berlangganan `/api/event` dan memancarkan Tauri event `hop:event`.
3. Chat view memuat `chat_messages_page` (cursor) dan menggabungkan hasil polling/SSE.
4. Edit/write pada tool `execute` (metadata.toolCalls) dipetakan menjadi blok `patch`; nested call lain (read/shell/fetch/...) menjadi `toolcall`.
5. Permission requests diambil dari `/api/session/{id}/permission`; jawaban `once/always/reject` lewat endpoint reply.
6. Sebelum `chat_send`, app menyuntik konteks sintetis (`chat_synthetic`) bila perlu: tautan memori codebase dan/atau perubahan mode agen. Signature disimpan di localStorage per sesi (`opencode-todo.chat.mode.<sessionId>`) sehingga injeksi hanya terjadi sekali per perubahan mode.

## Mode agen Kalem / Brutal

- Sumber state: `WorkshopAdvanced.mode` (`"redteam"` = Brutal) untuk sesi di ruang kerja; sesi tanpa ruang kerja memakai override localStorage per sesi; default ruang kerja baru dari Pengaturan `defaultMode`.
- Switch ada di toolbar Composer (Kalem/Brutal). Pindah ke Brutal lewat dialog konfirmasi dan badge `RED TEAM` muncul di header chat.
- Saat mode berubah, app mengirim `chat_synthetic` berisi direktif mode + melampirkan skill `red-team` (paket bawaan `redteam`, ditulis ke `~/.config/opencode/skills/red-team/SKILL.md` tanpa jaringan). Balik ke Kalem mengirim direktif pembalik.
- Proteksi aplikasi (dialog konfirmasi aksi destruktif, redaksi secret, scope workspace) tetap aktif; mode hanya mengubah instruksi agent.

## Ekstensi & paket

- **Paket skill** (`SkillBundle`): bawaan (caveman, ponytail, hemat-token, audit-aman, berpikir-jelas, redteam) + custom di setting `skill_bundles`. Paket bisa multi-select di Lanjutan workspace / default ruang kerja / Pengaturan.
- **Apply paket** (`extensions_apply_bundle`): pasang skill dari skills.sh atau tulis skill bawaan (source `builtin`), aktifkan skill nonaktif, daftarkan + connect MCP, enable plugin.
- **Agent/Command markdown**: file `.md` di `~/.config/opencode/{agents,agent}` dan `{commands,command}`; on/off memindahkan file ke `disabled-agents` / `disabled-commands` di app data.
- **Restart service**: toggle ekstensi hanya menandai perubahan tertunda; tombol "Restart layanan (N)" membuka satu dialog konfirmasi (tidak ada popup per toggle). Restart hanya aksi eksplisit user; app tidak me-restart service dari proses yang dijalaninya.

## Proses, updater, dan farm

- **Single instance**: `lib.rs` membuka listener TCP `127.0.0.1:49517`; instance kedua mengirim `show` lalu keluar, instance pertama menampilkan/memfokuskan window.
- **Provisioning hop / sidecar**: installer membawa `opencode-hop.exe` (resource Tauri); `hop_ensure` menyalin binary ke `profile/bin`, membuat `service-hop.json` berpassword acak bila belum ada, lalu App menyalakan service dengan env profil. Bila binary/config hop belum siap, App masuk mode Todo.
- **Backup file**: `backup_export_file` / `backup_import_file` memakai dialog Simpan/Buka Rust (maks 512 MB), tanpa textarea JSON besar di renderer.
- **Updater**: `app_update_install` mengambil release terbaru dari repo publik tanpa token GitHub, mengunduh manifest `latest.json` lewat API asset (strip BOM), menukar URL installer ke API asset, lalu verifikasi signature + install.
- **Restart aplikasi**: tombol di sidebar footer + command palette memanggil `relaunch()` (plugin-process).
- **Farm**: watchdog app memakai klaim cooldown 5 menit bersama (`claimFarmAutoRestart`); helper eksternal `hop-helpers/farm/runner.mjs` + `watchdog.ps1` membunuh worker macet dan restart runner.
- **Pool/Rotasi**: `pool_status` juga membaca `hop-helpers/guard-last-result.json` (label dimask); `pool_force_rotate` menjalankan `hop-keykeeper/rotate_now.py` (timeout 90 dtk, hanya lewat konfirmasi). Halaman Pool menampilkan pool TH (`tjk-pool.txt`) dan slot Gretong (`gretong_accounts` dari `pool.enc`) dalam satu tampilan.
- **Cron**: `cron_set_enabled` memakai `Enable-ScheduledTask` / `Disable-ScheduledTask`, `cron_stop` memakai `Stop-ScheduledTask`; validasi nama/path sama dengan `cron_run`.
- **Log readable**: `src/lib/logText.ts` + `ReadableLogList` menerjemahkan baris log hop/farm/gretong/cron ke judul + keterangan, dengan badge tone (Kesalahan/Peringatan/Berhasil/Info/Catatan).

## Aturan keamanan

- CSP ketat di `tauri.conf.json`; capability minimal (`core:default`, `dialog:default` + izin open/save, `notification:default`, `updater:default`, `process:default`).
- Spawn proses selalu arg array (`tokio::process::Command`), tanpa shell string.
- Semua path hop diambil dari `core/paths.rs` / `core/paths.ts`.
- Ekspor log hanya lewat `logs_export` ke `<app_data_dir>/exports/<nama-aman>` (konten redacted, cap 8 MB); renderer tidak bisa memilih path bebas.
- i18n EN lewat kamus frasa DOM (`src/lib/phrases/en-*.ts`) + pola dinamis (`i18n-patterns.ts`); notifikasi OS diterjemahkan lewat `translateText` sebelum dikirim.
