# Kontribusi

Terima kasih sudah mau bantu opencode-todo.

## Sebelum mulai

- Baca `docs/PRD.md`, `docs/SCHEMA.md`, dan `docs/ARCHITECTURE.md`.
- App ini lapisan desktop lokal untuk [opencode-hop](https://github.com/TkgJamuKeliling/opencode-hop); jangan menambah telemetry atau panggilan jaringan eksternal baru tanpa diskusi.
- Jangan pernah commit secret, API key, isi `service-hop.json`, `tjk-pool.txt`, atau file harvest.

## Alur kerja

1. Fork repo dan buat branch dari `main`.
2. Satu fitur = satu commit dengan Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
3. Jalankan pemeriksaan lokal:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   cd src-tauri; cargo clippy -- -D warnings; cargo test
   ```
4. Buka PR dengan menjelaskan apa yang berubah dan cara menguji.

## Gaya kode

- TypeScript strict, hindari `any` tanpa alasan.
- Rust: `Result<T, AppError>`, tanpa `unwrap()` di jalur runtime.
- UI Bahasa Indonesia santai; istilah teknis (MCP, skill, token, agent) tetap.
- Jangan tambah dependency baru tanpa diskusi di issue.
