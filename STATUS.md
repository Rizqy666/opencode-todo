# STATUS — opencode-todo

Terakhir diperbarui: 20 Des 2026

## Versi

- Versi lokal: **0.7.5** (belum di-push; rilis publik terakhir **v0.6.0**).
- Catatan perubahan lokal ada di `docs/DEVLOG.md`; `CHANGELOG.md` + `src/data/changelog.ts` tetap di v0.6.0 sampai rilis batch berikutnya.

## Modul yang sudah ada

- ringkasan, chat (termasuk mode Kalem/Brutal + draft), tugas (kanban + antrean + timeout), pemantauan (layanan, pool + rotasi, farm), ekstensi (skill, MCP, plugin, agent, command, paket, skills.sh), log (tail + salin + ekspor), pengaturan, tentang (changelog, backup/restore, updater + token GitHub).
- Single-instance handoff TCP, restart aplikasi dari sidebar/command palette, updater repo private lewat GitHub API asset.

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
- Token GitHub fine-grained yang tersimpan read-only (tidak bisa menghapus/mengganti asset rilis lama lewat API).
- Rotasi force rotate membutuhkan `python` + `hop-keykeeper/rotate_now.py` di mesin.
