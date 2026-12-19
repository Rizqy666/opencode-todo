# Arsitektur opencode-todo

## Gambaran

```text
┌─────────────────────────── Tauri 2 (WebView2) ───────────────────────────┐
│ React + TS (src/)  ── invoke command bertipe ──►  Rust core (src-tauri) │
│   modules/*/view.tsx                              core/ + modules/*/     │
│     │ SSE event hop:event  ◄── stream.rs ──┐      │                      │
│     └── state lokal (settings, cache UI)   │      ├─ SQLite app (state) │
└────────────────────────────────────────────┼──────┼──────────────────────┘
                                             │      ├─ HTTP 127.0.0.1:20672 (opencode-hop)
                                             │      ├─ SQLite hop (read-only)
                                             │      ├─ opencode-hop.exe (service/mcp/run)
                                             │      └─ config opencode.json (backup + atomic)
```

## Modul

| Modul | Backend | Fungsi |
| --- | --- | --- |
| overview | core + chat/todo/farm/service | Dashboard status, token, biaya, aktivitas 7 hari |
| chat | modules/chat | Sesi, SSE, pesan + pagination, inbox, permission, model, fork, undo, compaction, trash, lampiran, antrean |
| todo | modules/todo | Kanban per workspace, runner hop CLI berurutan, progress event |
| monitor | gabungan pool + farm + service | Layanan hop, pool akun, farm runner |
| extensions | modules/extensions | Skill on/off, MCP connect/add, plugin toggle, katalog skills.sh + audit |
| logs | modules/logs | Tail log hop/farm/app (redacted), parsing level/pesan |
| settings | frontend + settings SQLite | Preferensi UI, default ruang kerja |
| about | core/backup + core/commands | Changelog, backup/restore, cek update |

## Data

- **DB app**: `<app_data>/opencode-todo.db` — tabel `todos`, `settings`, `pinned_sessions`, `workshops` (termasuk kolom `advanced` JSON MCP/skill/plugin), `trashed_sessions` (soft delete chat).
- **DB hop**: `~/.local/share/opencode/opencode-hop.db` — dibaca read-only untuk statistik/credential aktif; ditulis hanya saat impor backup eksplisit (dengan salinan `opencode-hop.db.bak-<ts>`).
- **Config hop**: `~/.config/opencode/opencode.json` — toggle plugin menulis lewat temp file + rename setelah `opencode.json.bak-<timestamp>`.
- **Secret**: password service hop hanya dipakai Rust untuk Basic auth; UI menerima data yang sudah dimask. Log di-redact sebelum dikirim ke UI.

## Chat pipeline

1. `hop_client` membaca `service-hop.json` → `HopClient` (Basic auth).
2. `core/stream.rs` berlangganan `/api/event` dan memancarkan Tauri event `hop:event`.
3. Chat view memuat `chat_messages_page` (cursor) dan menggabungkan hasil polling/SSE.
4. Edit/write pada tool `execute` (metadata.toolCalls) dipetakan menjadi blok `patch`; nested call lain (read/shell/fetch/...) menjadi `toolcall`.
5. Permission requests diambil dari `/api/session/{id}/permission`; jawaban `once/always/reject` lewat endpoint reply.

## Firmware/aturan keamanan

- CSP ketat di `tauri.conf.json`; capability minimal (`core:default`, `dialog:default`, `notification:default`).
- Spawn proses selalu arg array (`tokio::process::Command`), tanpa shell string.
- Semua path hop diambil dari `core/paths.rs` / `core/paths.ts`.
