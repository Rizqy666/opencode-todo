# SCHEMA — opencode-todo

Dua database terpisah. Jangan dicampur.

## 1. DB hop (read-only)

Path: `~/.local/share/opencode/opencode-hop.db` — milik opencode-hop. App hanya membaca (`SQLITE_OPEN_READ_ONLY`). Skema tidak boleh diubah app.

Tabel yang relevan (dibaca lewat `modules/pool`, `modules/farm`, `modules/overview`):

- sesi & pesan hop (chat)
- kredensial/credential provider (key aktif dimask)
- token/usage untuk statistik biaya

## 2. DB state app (read-write)

Path: `<app_data_dir>/opencode-todo.db` (Windows: `%APPDATA%\com.rizqy666.opencode-todo\opencode-todo.db`).

### tabel `todos`

| Kolom          | Tipe             | Keterangan                                                          |
| -------------- | ---------------- | ------------------------------------------------------------------- |
| id             | TEXT PRIMARY KEY | UUID v4                                                             |
| title          | TEXT NOT NULL    | judul singkat                                                       |
| prompt         | TEXT NOT NULL    | instruksi yang dikirim ke hop                                       |
| project_dir    | TEXT NOT NULL    | working directory eksekusi                                          |
| model          | TEXT NULL        | opsional, format `provider/model#variant`                           |
| agent          | TEXT NULL        | opsional                                                            |
| status         | TEXT NOT NULL    | `pending` / `running` / `done` / `failed` / `blocked` / `cancelled` |
| sort_order     | INTEGER NOT NULL | urutan antrean (ascending)                                          |
| session_id     | TEXT NULL        | sesi hop yang dipakai/dibuat                                        |
| output_summary | TEXT NULL        | ringkasan hasil (redacted, max ~8KB)                                |
| error          | TEXT NULL        | error ringkas (redacted)                                            |
| created_at     | TEXT NOT NULL    | ISO-8601 UTC                                                        |
| started_at     | TEXT NULL        | ISO-8601 UTC                                                        |
| finished_at    | TEXT NULL        | ISO-8601 UTC                                                        |

Index: `idx_todos_status_order (status, sort_order)`.

Aturan:

- Hanya satu baris berstatus `running` pada satu waktu.
- `prompt` dan `output_summary` tidak pernah memuat API key; redact sebelum simpan.
- Hapus todo = hard delete (setelah konfirmasi user).
- Timeout per tugas dibaca dari setting `todo.timeoutMinutes` (default 30, range UI 1–600; diisi dari Pengaturan → Perilaku).

### tabel `workshops`

| Kolom      | Tipe             | Keterangan                                                                 |
| ---------- | ---------------- | -------------------------------------------------------------------------- |
| id         | TEXT PRIMARY KEY | UUID v4                                                                    |
| name       | TEXT NOT NULL    | nama ruang kerja                                                           |
| path       | TEXT NOT NULL    | folder kerja (unik)                                                        |
| created_at | TEXT NOT NULL    | ISO-8601 UTC                                                               |
| advanced   | TEXT NULL        | JSON `WorkshopAdvanced` (mcp, skills, plugins, bundles, mode, memoryProjects, permissionPreset) |

`advanced.mode` bernilai `"redteam"` untuk mode Brutal; kosong/calm untuk mode Kalem. `advanced.permissionPreset` bernilai `"allow_edits"` atau `"allow_all"`; kosong = tanya.

### tabel `settings`

| Kolom | Tipe             | Keterangan   |
| ----- | ---------------- | ------------ |
| key   | TEXT PRIMARY KEY | nama setting |
| value | TEXT NOT NULL    | JSON value   |

Key yang dipakai app:

- `ui_settings` — JSON `AppSettings` (font, tema, bahasa, default ruang kerja termasuk `defaultMode`, `defaultModel`, `defaultModelVariant`, `fallbackModels`, `budgetUsd`, `dailyBudgetUsd`, `autoMemory`, `todoTimeoutMinutes`, dll).
- `todo.autoRun`, `todo.timeoutMinutes` (default 30).
- `budget.dailyUsd` — batas biaya harian (0 = nonaktif), dipakai runner todo untuk menjeda antrean.
- `workspace_hooks` — JSON map `workspaceId -> [{ id, name, command, trigger }]` (trigger `turn_end` | `manual`), ikut backup/restore.
- `skill_bundles` — array `SkillBundle` custom (paket bawaan ada di kode).
- `workspace_project_config` — peta MCP/plugin yang ditulis app ke `opencode.json` project per workspace.
- `github_token` - token GitHub **pengguna** untuk updater repo private (fine-grained PAT Contents: Read-only; tidak pernah dikirim balik ke renderer; UI hanya menerima status + mask; tidak ikut backup). Token admin/rilis tidak disimpan di app.
- `disabled_plugins` (entri plugin yang dinonaktifkan), `disabledSkills` (legacy), `workspace_project_config`.

### tabel `prompts`

| Kolom      | Tipe             | Keterangan                    |
| ---------- | ---------------- | ----------------------------- |
| id         | TEXT PRIMARY KEY | UUID v4                       |
| title      | TEXT NOT NULL    | judul prompt (maks 120)       |
| body       | TEXT NOT NULL    | isi prompt (maks 20.000)      |
| created_at | TEXT NOT NULL    | ISO-8601 UTC                  |

Dipakai fitur Prompt library di chat; ikut backup/restore (versi 2+).

### tabel lain

- `pinned_sessions` — sesi hop yang di-pin di UI.
- `trashed_sessions` — sesi yang dipindah ke Sampah (soft delete).
- `detached_sessions` — sesi yang dilepas dari pengelompokan ruang kerja.
- `schema_migrations` — versi skema + waktu apply.

## 3. File yang disentuh app (di luar DB)

| File                                                   | Akses                                          | Catatan                                                                                     |
| ------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `~/.config/opencode/opencode.json`                     | baca; tulis (backup + atomic rename)           | on/off MCP/plugin; `opencode.json.bak-<timestamp>` sebelum tulis                            |
| `~/.config/opencode/skills/<id>/`                      | pindah folder / tulis skill bawaan             | nonaktif → `<app_data_dir>/disabled-skills/<id>/`; `red-team/SKILL.md` ditulis dari paket bawaan |
| `~/.config/opencode/agents/*.md`, `agent/*.md`         | pindah file (on/off)                           | nonaktif → `<app_data_dir>/disabled-agents/...`                                             |
| `~/.config/opencode/commands/*.md`, `command/*.md`     | pindah file (on/off)                           | nonaktif → `<app_data_dir>/disabled-commands/...`                                           |
| `~/.config/opencode/service-hop.json`                  | baca                                           | password service; tidak pernah dikirim ke renderer/dicetak                                   |
| `~/.local/share/opencode/opencode-hop.db`              | baca read-only (+ tulis hanya saat impor backup) | DB hop                                                                                       |
| `~/.config/opencode/tjk-pool.txt`                       | baca                                           | key selalu dimask di UI/log                                                                  |
| `~/.config/opencode/hop-helpers/guard-*.json`           | baca                                           | status guard + hasil rotasi terakhir (label dimask)                                          |
| `<app_data_dir>/exports/<nama-aman>`                   | tulis (ekspor log)                             | Hanya lewat `logs_export` dengan nama file tersanitasi; konten redacted, cap 8 MB             |
| `<app_data_dir>/backups/`                              | baca/tulis                                     | backup harian (7 terakhir)                                                                  |
| `<app_data_dir>/logs/app.log`                           | tulis                                          | log aplikasi (redacted)                                                                     |
