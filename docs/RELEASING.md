# Rilis

1. Naikkan versi di `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`.
2. Perbarui `CHANGELOG.md` dan `src/data/changelog.ts`.
3. Jalankan verifikasi lengkap:
   ```bash
   npm run typecheck && npm run lint && npm test && npm run build
   cd src-tauri; cargo clippy -- -D warnings; cargo test
   ```
4. Build installer: `npm run tauri build`.
   - **Fetch sidecar opencode-hop**: workflow Release mengunduh `opencode-hop.exe` dari rilis terbaru `Rizqy666/opencode-hop` ke `src-tauri/resources/opencode-hop.exe` (di-ignore git) lewat `scripts/fetch-hop-sidecar.ps1` memakai secret `HOP_TOKEN` (repo sidecar privat). Untuk build lokal tanpa workflow, unduh/salin file yang sama ke path itu sebelum build.
   - **Catatan rilis**: workflow Release mengambil section `## v<versi>` dari `CHANGELOG.md` lewat `scripts/release-notes.ps1` sebagai body GitHub Release, ditambah link Full Changelog. Tidak memakai catatan otomatis dari commit.
5. Buat checksum: `pwsh ./scripts/release-checksums.ps1` (menghasilkan `SHA256SUMS.txt`).
6. Tag dan push: `git tag v<versi> && git push origin main --tags` — workflow `.github/workflows/release.yml` membangun installer, checksum, dan membuat GitHub Release.
7. Manual (tanpa Actions): upload `*.exe`, `*.msi`, dan `SHA256SUMS.txt` ke release.

## Signing & auto-update

- **Updater sudah terpasang** (`tauri-plugin-updater` + `tauri-plugin-process`):
  - Public key ada di `tauri.conf.json` → `plugins.updater.pubkey`; endpoint `https://github.com/Rizqy666/opencode-todo/releases/latest/download/latest.json`.
  - Private key updater dibuat lokal di `C:\Users\Bian\.config\opencode\opencode-todo-updater.key` (tanpa password, **jangan commit**). Tambahkan isi file itu ke GitHub Secrets `TAURI_SIGNING_PRIVATE_KEY` (secret `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` boleh kosong).
  - Build lokal: set env `TAURI_SIGNING_PRIVATE_KEY=C:\Users\Bian\.config\opencode\opencode-todo-updater.key` sebelum `npm run tauri build` agar artifact `.sig` + updater dihasilkan. Workflow Release menjalankan `scripts/make-latest-json.ps1` dan mengunggah `latest.json` + `.sig`.
  - **Repo private**: auto-update memakai token GitHub yang diisi user di **Pengaturan → Pembaruan & GitHub** (fine-grained PAT, izin Contents: Read-only). Token disimpan di SQLite lokal dan hanya dipakai Rust untuk fetch `latest.json` + unduh installer.
- **Code signing** (belum ada sertifikat): siapkan sertifikat Authenticode (EV/OV), set `bundle.windows.certificateThumbprint` / `timestampUrl` di `tauri.conf.json` agar SmartScreen tidak memperingatkan.

## Token GitHub: admin vs user

- **Admin / rilis**: pakai `secrets.GITHUB_TOKEN` bawaan GitHub Actions (permission `contents: write`) plus secret `TAURI_SIGNING_PRIVATE_KEY`; push lokal memakai Git Credential Manager. Token admin tidak disimpan di aplikasi.
- **User / updater**: fine-grained PAT per pengguna, akses repo `Rizqy666/opencode-todo`, izin `Contents: Read-only` dan `Metadata: Read-only`. Disimpan di SQLite app masing-masing profil Windows (`github_token`), tidak ikut backup, dan tidak bisa push/rilis.
- Kalau release/repo bisa diakses publik, field token user boleh dikosongkan.

