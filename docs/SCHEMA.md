# SCHEMA — opencode-todo

Dua database terpisah. Jangan dicampur.

## 1. DB hop (read-only)

Path: `~/.local/share/opencode/opencode-hop.db` — milik opencode-hop. App hanya membaca (`SQLITE_OPEN_READ_ONLY`). Skema tidak boleh diubah app.

Tabel yang relevan (diverifikasi saat implementasi modul terkait, jangan diasumsikan):

- sesi & pesan hop (untuk modul chat/sessions)
- rotation-state (dipakai guard/plugin v2)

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

### tabel `settings`

| Kolom | Tipe             | Keterangan   |
| ----- | ---------------- | ------------ |
| key   | TEXT PRIMARY KEY | nama setting |
| value | TEXT NOT NULL    | JSON value   |

Setting awal: `theme`, `todo.autoRun` (default `false`), `todo.timeoutMinutes` (default 30), `disabledSkills` (array id).

### tabel `schema_migrations`

| Kolom      | Tipe                | Keterangan   |
| ---------- | ------------------- | ------------ |
| version    | INTEGER PRIMARY KEY | versi skema  |
| applied_at | TEXT NOT NULL       | ISO-8601 UTC |

## 3. File yang disentuh app (di luar DB)

| File                                      | Akses                                      | Catatan                                                    |
| ----------------------------------------- | ------------------------------------------ | ---------------------------------------------------------- |
| `~/.config/opencode/opencode.json`        | baca; tulis (v0.2, backup + atomic rename) | untuk on/off MCP/plugin                                    |
| `~/.config/opencode/skills/<id>/`         | pindah folder (v0.2)                       | nonaktif → `<app_data_dir>/disabled-skills/<id>/`          |
| `~/.config/opencode/service-hop.json`     | baca                                       | password service; tidak pernah dikirim ke renderer/dicetak |
| `~/.local/share/opencode/opencode-hop.db` | baca read-only                             | DB hop                                                     |
| `~/.config/opencode/tjk-pool.txt`         | baca (v0.4)                                | key selalu dimask di UI/log                                |
