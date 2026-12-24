# STATUS — opencode-todo

Terakhir diperbarui: 20 Des 2026

## Versi

- Versi lokal & rilis publik terakhir: **v0.9.0** (20 Des 2026).
- Catatan perubahan kecil setelah rilis dicatat di `docs/DEVLOG.md`; `CHANGELOG.md` + `src/data/changelog.ts` memuat entri rilis v0.9.0.

## Modul yang sudah ada

- ringkasan, chat (termasuk mode Kalem/Brutal + draft, model picker + variant + fallback + banding model, search full-text pesan, pratinjau artefak, split view, terminal, file explorer, memori workspace, prompt library, hooks, tangkap layar + OCR, input suara, auto-title), tugas (kanban + antrean + timeout + budget harian), pemantauan (layanan, pool + rotasi, farm), ekstensi (skill, MCP, plugin, agent, command, paket, skills.sh), git (status/diff/stage/commit/restore), log (tail + salin + ekspor), pengaturan (model stats, budget, auto-memory), tentang (changelog, backup/restore, updater publik tanpa token).
- Single-instance handoff TCP, restart aplikasi dari sidebar/command palette, updater repo publik lewat GitHub API asset, tray menu (todo cepat, chat, sesi terbaru), hotkey global Ctrl+Alt+T / Ctrl+Alt+Space.

## Pekerjaan yang sudah dipecah

- `src/lib/invoke.ts` → re-export dari `src/lib/invoke/*.ts`.
- `src-tauri/src/modules/chat/service.rs` → submodul `service/{prompt,inbox_ops,permissions,catalog,session_ops}.rs`.
- `src/modules/chat/MessageThread.tsx` → `MessageTextParts`, `MessageToolRow`, `MessageToolBlock`, `MessagePatchParts`, `MessageBodyParts`, `MessageGroupItem`, `DiffTraceItem`, `useThreadScroll`.
- `src/modules/chat/view.tsx` → `useChatState`, `useChatDataEffects`, `useChatLiveEffects`, `useChatSendActions`, `useChatMiscActions`, `useChatWorkspaceActions`, `ChatHeader`, `ChatEmptyState`, `ChatPermissions`, `ChatDialogs`, `chatUtils`.

## Diketahui belum / batasan

- Beberapa file legacy masih di atas batas target ukuran AGENTS (bukan dari batch ini): `src-tauri/src/modules/extensions/files.rs`, `src-tauri/src/modules/chat/parse.rs`, `src-tauri/src/core/backup.rs`, `src-tauri/src/modules/extensions/config.rs` — kandidat split berikutnya.
- `src-tauri/src/core/backup.rs` memicu `clippy::items_after_test_module` hanya saat `--all-targets`; clippy standar `cargo clippy -- -D warnings` bersih.
- Authenticode code-signing belum tersedia (SmartScreen warning diterima).
- Jalur install auto-update end-to-end belum diuji dengan rilis publik yang lebih baru (butuh rilis batch berikutnya).
- Repo `opencode-todo` publik untuk updater tanpa token; `opencode-hop` tetap privat dan sidecar diunduh CI lewat secret `HOP_TOKEN`.
- Rotasi force rotate membutuhkan `python` + `hop-keykeeper/rotate_now.py` di mesin.
