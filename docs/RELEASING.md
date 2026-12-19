# Rilis

1. Naikkan versi di `package.json`, `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`.
2. Perbarui `CHANGELOG.md` dan `src/data/changelog.ts`.
3. Jalankan verifikasi lengkap:
   ```bash
   npm run typecheck && npm run lint && npm test && npm run build
   cd src-tauri; cargo clippy -- -D warnings; cargo test
   ```
4. Build installer: `npm run tauri build`.
5. Buat checksum: `pwsh ./scripts/release-checksums.ps1` (menghasilkan `SHA256SUMS.txt`).
6. Tag dan push: `git tag v<versi> && git push origin main --tags` — workflow `.github/workflows/release.yml` membangun installer, checksum, dan membuat GitHub Release.
7. Manual (tanpa Actions): upload `*.exe`, `*.msi`, dan `SHA256SUMS.txt` ke release.

## Signing & auto-update (langkah berikutnya)

- **Code signing**: siapkan sertifikat Authenticode (EV/OV) dan konfigurasi `bundle.windows.certificateThumbprint` / `timestampUrl` di `tauri.conf.json` agar SmartScreen tidak memperingatkan.
- **Auto-update**: tambah `tauri-plugin-updater`, generate key pair (`npx tauri signer generate`), simpan public key di `plugins.updater.pubkey`, private key + password di GitHub Secrets, set `endpoints` ke `https://github.com/Rizqy666/opencode-todo/releases/latest/download/latest.json`, dan biarkan workflow rilis menandatangani artifact updater. Saat ini app baru melakukan **cek versi** lewat GitHub Releases API (`app_check_update`).
