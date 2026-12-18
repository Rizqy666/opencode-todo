# AGENTS.md — opencode-todo (desktop modular opencode-hop)

Dokumen ini adalah **satu-satunya sumber aturan kerja** untuk proyek ini. Konflik antara chat dan dokumen ini -> berhenti dan tanya user, jangan pilih sendiri.

Repo: `https://github.com/Rizqy666/opencode-todo.git` (branch kerja: `main`).

---

## 0. RINGKAS PROYEK

- Aplikasi **desktop modular** untuk `opencode-hop` (sebelumnya CLI-only): chat/sesi hop, layanan hop, rotasi akun multi-account, farm TokenHarbor, guard/keykeeper, log — **plus extension manager** untuk menambah/mematikan **skill, MCP server, dan plugin** layaknya OpenCode desktop. Untuk operator tunggal di mesin Windows ini.
- **Definisi "modular" di proyek ini:** pengguna bisa menambah, mengatur, dan **on/off** ekstensi (skills, MCP, plugins, agents/commands) tanpa edit file manual; di sisi internal, tiap panel bawaan juga berupa modul folder mandiri (manifest + service + view).
- Stack: **Tauri 2 — Rust core (`src-tauri/`) + React + TypeScript + Vite + Tailwind CSS v4** di WebView2. Backend Rust menangani proses hop, HTTP service lokal, SQLite, config JSON, dan antrean todo; UI memanggil backend lewat Tauri commands bertipe. Versi exact dibaca dari `package.json` dan `src-tauri/Cargo.toml`.
- Sumber kebenaran fitur: `docs/PRD.md` (belum ada — wajib dibuat sebelum fitur pertama). Kalau kode berbeda dari dokumen itu, dokumen menang sampai user memutuskan lain.
- **Sudah ada:** scaffold Tauri 2 + React/TS/Vite/Tailwind v4 + shadcn/ui; core (paths, service info, hop HTTP client, SQLite state); modul `overview`, `chat` (history per hari, pin/rename/delete, agent, stop, trace thought/tool, token usage, diff), `todo` (kanban + queue runner), `farm` (pool/harvest/guard/runner), `extensions` (skills on/off, MCP connect/disconnect, daftar plugin), `service`; docs `docs/PRD.md`, `docs/SCHEMA.md`, `DESIGN.md`.
- **Belum ada:** modul `logs`, `pool` (hanya ringkasan di farm), `rotation`, `settings`; chat markdown penuh; packaging installer. Jangan anggap modul itu sudah ada.
- Target database: **SQLite hop `~/.local/share/opencode/opencode-hop.db` dibaca read-only** + state app (tabel `todos`, preferensi) di SQLite milik app di app data dir. Test memakai direktori temp/fixture, tidak pernah menyentuh DB hidup.
- Catatan lingkungan: Windows 11, mesin `DESKTOP-PB0UUFP`, shell agent **bukan admin**. Node v26.13.0, npm 11.20.0, Rust 1.100.1 (toolchain `x86_64-pc-windows-msvc` + VS 2022 Community), WebView2 `157.0.4341.60`, Python 3.12.10 tersedia; **tidak ada** bun/pnpm/go. Node dipakai untuk build frontend (Vite).
- Yang **tidak** dipakai project ini: PHP/Laravel, Livewire, React Native, Docker, framework web server, **Electron** (berat, ditolak), Python untuk kode app (hanya helper legacy hop).

### Konteks hop yang relevan (fakta, jangan diubah tanpa cek)

- Binary: `C:\Users\Bian\bin\opencode-hop.exe` (upstream TkgJamuKeliling/opencode-hop).
- Service hop: HTTP lokal, kredensial di `~/.config/opencode/service-hop.json` (berisi password — **jangan pernah di-print/commit**).
- DB hop: `~/.local/share/opencode/opencode-hop.db` (baca `mode=ro`).
- Pool key: `~/.config/opencode/tjk-pool.txt` (format `thk <key>` per baris); harvest: `~/.opencode-registrar/API-Keys-TokenHarbor.txt`.
- Plugin multi-account v2: `D:\Software\AI\opencode-multi-account\v2` (TypeScript ESM, `exports ./src/index.ts` tanpa build; berisi `selection.ts` pure functions yang bisa dipakai ulang).
- Helper yang sudah jalan (referensi perilaku, bukan untuk diedit): `~/.config/opencode/hop-helpers/guard.mjs`, `hop-helpers/farm/runner.mjs`, `hop-helpers/hop-keykeeper/`.
- Farm: **slot wajib 1** (worker menolak paralel: satu mailbox limit per mesin). Laju ~1 akun / 2 menit.
- Perubahan konfigurasi hop/plugin baru aktif setelah service hop di-restart — **jangan restart service hop dari dalam proses yang dijalaninya**.

---

## 1. ATURAN KERAS

> Tidak ada pengecualian. Kalau ragu, berhenti dan tanya user.

1. **Branch `main` only.** Dilarang commit/push ke branch lain tanpa perintah. **Jangan push ke remote tanpa perintah eksplisit user**; cukup commit lokal setelah verifikasi lulus. Push ditolak karena remote lebih baru -> `git pull --rebase origin main`, lalu push lagi. Konflik saat rebase -> **STOP, lapor user**. `git push --force` dilarang.
2. **Dilarang membuat worktree baru.** Semua kerja langsung di working directory ini.
3. **Satu fitur = satu commit.** Format Conventional Commits (section 4). Dilarang `git add .`; stage file relevan saja.
4. **Dilarang menambah dependency** (npm) tanpa konfirmasi user (section 7).
5. **Dilarang commit kalau verifikasi gagal**: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` harus bersih.
6. **Dilarang menebak.** Tidak yakin soal file/behavior/maksud user -> cari/baca dulu atau tanya. Jangan asumsikan versi library: baca `package.json` sebelum memakai API yang berbeda antar versi.
7. **Stop dan lapor kalau salah satu terjadi:**
   - Error yang sama muncul 2x berturut-turut.
   - Lebih dari 2 turn baca/riset tanpa minimal 1 edit file atau laporan blocker.
   - File yang sama dibaca > 2x tanpa progress.
   - Satu item todo > ~15 tool call belum selesai.
   Cara lapor: ringkas yang dipahami, yang menghalangi, lalu tanya arah.
8. **Dilarang membuat file melebihi hard limit** (section 5). Mendekati batas -> split dulu.
9. **Semua komunikasi pakai Bahasa Indonesia santai** ("bro", "gw/lu"). Kode, nama variabel, class English.
10. **Dilarang kerja di luar scope.** Tiap todo wajib mencantumkan file target. Perlu edit di luar daftar -> catat todo `pending` dan tanya user.
11. **Dilarang desain AI slop.** Tanpa hero generik, gradient biru-ungu, glassmorphism, blob dekoratif, emoji sebagai ikon. Cek referensi atau tanya user sebelum membuat layar baru.
12. **Dilarang membaca/mengedit:** `.env*`, `package-lock.json`, `node_modules/`, `dist/`, `out/`, `release/`, aset biner lewat tool baca teks. **Dilarang print/commit isi secret**: `~/.config/opencode/service-hop.json`, `tjk-pool.txt`, `API-Keys-*.txt`, `hop_keykeeper_state.json`. Butuh variabel? Baca `.env.example` atau `docs/FILES.md`. Dilarang list direktori rekursif dari root; cari file pakai search.
13. **Dilarang rewrite seluruh isi file** kalau perubahan < 30 baris. Pakai edit/patch.
14. **KEAMANAN (WAJIB):**
    - Jangan pernah commit secret, API key, password, atau isi `.env`. Key akun yang tampil di UI selalu **dimask** (`thk_…abcd`).
    - Semua input user divalidasi di main process, bukan hanya renderer. IPC handler wajib cek tipe & whitelist channel.
    - Tauri: capabilities minimal (hanya command yang terdaftar), CSP ketat, dilarang `dangerousDisableAssetCspModification` / konfigurasi longgar. Renderer hanya akses lewat command Tauri.
    - Dilarang mengeksekusi string shell dari input user. Spawn proses pakai `execFile`/arg array, bukan `exec` dengan concat.
    - Dilarang `shell.openExternal`/load URL tanpa whitelist.
    - Dilarang menulis ke DB hop atau pool tanpa aksi eksplisit user; operasi baca pakai koneksi read-only.
    - Aksi destruktif (hapus key, reset state, stop service, force rotate massal) wajib **alert dialog di tengah layar** (Esc batal, Enter ya).
    - Log aplikasi tidak boleh memuat key/password (redact sebelum tulis).
15. **Data user adalah milik user.** Ekspor/impor state harus format terbuka yang bisa dipulihkan tanpa layanan pihak ketiga.
16. **Dilarang meninggalkan debug**: `console.log`, `debugger`, `dd()`, dsb.
17. **Scope fitur ikut `docs/PRD.md`.** Fitur fase berikutnya dilarang dibangun tanpa persetujuan user.
18. **Satu sumber kebenaran state:** state hop dibaca dari file/DB/API hop yang ada; app tidak membuat state duplikat yang bisa drift (kecuali state UI/preferensi sendiri).

---

## 2. RITUAL AWAL SESSION

1. Baca `AGENTS.md` ini sampai habis.
2. Recall transcript session terakhir kalau tool-nya tersedia; kalau tidak -> skip, jangan berhenti.
3. Jalankan `git log --oneline -5` dan `git status --short`.
4. Balas user dengan rangkuman status repo, lalu tanya: *"Session ini mau fokus ke apa?"*
5. Setelah scope disepakati -> **buat todo list dulu** sebelum membaca file apa pun.
6. Setelah user konfirmasi todo -> mulai item pertama.

> **Jangan sentuh kode sebelum langkah 1-6 selesai.**

---

## 3. ANTI CONTEXT-LOSS

1. Pesan kosong / < 5 kata tanpa instruksi jelas -> jangan tebak. Minta klarifikasi.
2. Implementasi besar (>= 3 file / fitur baru) atau instruksi >= 3 item -> tulis todo list lengkap dulu.
3. Context hilang -> baca todo, lanjut dari item `in_progress` terakhir.
4. Setiap pesan dibaca sampai selesai sebelum eksekusi.
5. 1 session = 1 fokus. Session > 600 pesan -> sarankan user tutup dan mulai session baru.

---

## 4. ATURAN KERJA

### Todo
- Dibuat sebelum mulai dan di-update real-time.
- Tiap item mencantumkan **file target** yang boleh disentuh.
- Hanya satu item `in_progress` sekaligus.
- Mark `completed` setelah benar-benar selesai, bukan niat.

### Format Commit (Conventional Commits)
```
feat: <deskripsi singkat>
fix: <deskripsi singkat>
refactor: <deskripsi singkat>
style: <deskripsi singkat>
chore: <deskripsi singkat>
docs: <deskripsi singkat>
test: <deskripsi singkat>
```

### Review Diff Sebelum Commit
1. `git diff --stat` -> cek daftar file berubah.
2. `git diff` (kalau panjang, per file) -> cek isi.
3. Ada perubahan di luar file target -> revert hanya kalau itu hasil kerja agent sendiri (`git checkout -- <file>`). Tidak yakin -> tanya user.
4. Pastikan tidak ada debug, tidak ada secret/`.env*` ter-stage.

### Definition of Done (per fitur)
1. Happy path jalan di app Tauri (desktop dan window sempit).
2. `npm test` lulus, `npm run typecheck` lulus, `npm run lint` bersih.
3. `npm run build` sukses.
4. Diff sudah direview, tidak ada output debug.
5. Commit dengan format benar. **Push hanya jika user minta eksplisit.**
6. `docs/` diperbarui kalau file itu punya dokumentasi.

### Cara Bertanya
- Maksimal 2 pertanyaan sekaligus.
- Tiap pertanyaan beri opsi + rekomendasi, supaya user cukup jawab "A" atau "B".

### Laporan Akhir Turn
Maksimal 5 baris: apa yang berubah, status test/typecheck/build, next step. Jangan tempel ulang kode/diff.

### Dokumentasi Status
- `STATUS.md` dan `docs/` **dikelola dan di-update setiap fitur selesai**.
- Sumber acuan: `docs/PRD.md` dan `docs/SCHEMA.md`.

### Akhir Session
1. Todo bersih: tidak ada `in_progress`. Sisa ditandai `pending`.
2. Commit perubahan yang selesai.
3. History panjang -> sarankan `/compact`. User selesai -> sarankan session baru.

---

## 5. CODING STANDARDS

### Prinsip Umum
- **Readability first.** Explicit over implicit. No magic numbers.
- **Single Responsibility** — 1 module/class/fungsi/komponen = 1 tanggung jawab.
- **DRY** — extract logic berulang ke service/helper/komponen.
- Jangan tinggalkan debug di commit.
- Jangan tambah komentar kecuali diminta; kode harus jelas dari penamaan.
- Ikuti konvensi Electron/React sebelum membuat abstraksi baru.

### Arsitektur Modular (WAJIB)
Ada **dua lapis modularitas** yang keduanya wajib:

**A. Modul internal (panel bawaan)**
- Struktur backend: `src-tauri/src/core/` (paths, logger, registry, redact, error, state) dan `src-tauri/src/modules/<nama>/` (Rust: `mod.rs`, `service.rs`, `commands.rs`). Frontend: `src/modules/<nama>/` (`manifest.ts`, `view.tsx` + komponen).
- Satu modul = manifest frontend (id, label, ikon, komponen view) + modul Rust dengan command bernama `<module>_<action>`. Modul tidak boleh import langsung modul lain; komunikasi lewat `core` atau event bertipe. Registry modul di `src-tauri/src/core/registry.rs` + `src/modules/registry.ts`.
- Daftar modul initial (sesuai PRD, bukan final): `chat`, `extensions`, `service`, `pool`, `rotation`, `farm`, `logs`, `settings`.
- Tambah modul baru = tambah folder + daftar di registry; tidak boleh ada `if` hardcoded nama modul di core.

**B. Ekstensi pengguna (on/off + tambah) — inti fitur "modular"**
- Modul `extensions` memindai dan mengelola sumber ekstensi hop yang nyata di mesin ini:
  - **Skills**: `~/.config/opencode/skills/<id>/SKILL.md` (+ skill project `.opencode/skills` bila ada).
  - **MCP server**: `~/.config/opencode/opencode.json` → key `mcp.<id>` (bentuk: `command`, `type`, dst).
  - **Plugins**: `~/.config/opencode/opencode.json` → `plugins[]` (`package`, `options`) dan `~/.config/opencode/plugins/*`.
  - **Agents/commands**: `~/.config/opencode/agents/` (dan folder terkait di config).
- Aksi yang didukung: list (status aktif/nonaktif), tambah (import folder skill / tambah entri MCP / daftarkan plugin), on/off, hapus (dengan konfirmasi).
- **Cara on/off yang benar**: jangan hapus data asli. Nonaktifkan dengan menyimpan salinan/entri di state aplikasi + menulis ulang config hop secara atomik setelah backup (`opencode.json.bak-<timestamp>`), atau memindahkan folder skill ke lokasi nonaktif yang dikelola app. Satu mekanisme dipilih dan didokumentasikan di `docs/ARCHITECTURE.md`; jangan campur dua mekanisme.
- **Solusi batasan restart (sudah diputuskan)**: config + plugin dibaca saat service start, belum ada hot-reload. Karena app desktop adalah **proses terpisah** dari service hop, setelah on/off app boleh memanggil `opencode-hop service restart` (CLI resmi; subcommand `start/restart/status/stop` ada) **hanya setelah konfirmasi user** dan menunggu service siap dengan polling `opencode-hop service status`. Toggle beruntun di-debounce jadi satu restart. Dilarang restart service hop dari proses yang dijalaninya.
- **Pakai CLI resmi untuk mutasi** di mana tersedia: `opencode-hop mcp list/add`, `opencode-hop plugin list/add/remove`, `opencode-hop service ...`; jangan bikin ulang format config sendiri kalau CLI sudah bisa. Skill tidak punya CLI → kelola folder sendiri (pindah ke disabled dir).
- Semua penulisan config: backup dulu, tulis atomik (temp file + rename), validasi JSON sebelum menyimpan, dan jangan pernah menimpa key lain yang tidak terkait.

### Batas Ukuran File
| Tipe | Batas | Hard Limit |
| --- | --- | --- |
| Modul Rust (`service.rs`/`commands.rs`) | 250 baris | 350 baris |
| Core Rust / helper | 200 baris | 300 baris |
| Manifest / registry TS | 150 baris | 200 baris |
| Modul JS/TS helper | 200 baris | 300 baris |
| Halaman/View renderer | 200 baris | 300 baris |
| Komponen / partial | 150 baris | 200 baris |
| Type / DTO | 150 baris | 250 baris |

- File > hard limit -> dilarang; tanya user dulu.

### Naming Convention
| Konteks | Format | Contoh |
| --- | --- | --- |
| Modul folder | kebab-case | `src/modules/pool/`, `src-tauri/src/modules/pool/` |
| Service / struct | PascalCase + `Service`/`Manager` | `PoolService` |
| Tauri command | `<module>_<action>` (snake_case) | `pool_list` |
| Event Rust→UI | `<module>:<event>` | `todo:progress` |
| Type / interface | PascalCase | `PoolKey` |
| File komponen | PascalCase | `PoolTable.tsx` |
| Hook | camelCase + `use` | `usePool` |
| Fungsi / variabel | camelCase | `maskKey()` |
| Konstanta | UPPER_SNAKE_CASE | `MAX_LOG_LINES` |
| Tabel & kolom DB hop | snake_case (existing, jangan diubah) | `rotation_state` |

### Rust (Tauri core) & TypeScript (UI)
- TS `strict: true`; Rust bebas warning (`cargo clippy -- -D warnings`). Dilarang `any` tanpa alasan tertulis; Rust pakai `Result<T, AppError>` (dilarang `unwrap()` di jalur runtime).
- Semua command Tauri didaftarkan eksplisit di `invoke_handler`; payload divalidasi di Rust (serde + validasi manual). Dilarang command generik yang mengeksekusi path/shell arbitrer.
- Path hop/HOME diambil dari satu modul `core/paths.rs` + `core/paths.ts` (bisa dioverride test), bukan hardcode tersebar.
- Spawn proses: `tokio::process::Command`/`std::process::Command` dengan arg array, timeout, output yang sudah di-redact. Dilarang shell string.
- HTTP ke service hop: `reqwest` ke `http://127.0.0.1:<port>`; password dari `service-hop.json` tidak pernah dikirim ke renderer atau ditulis ke log.
- SQLite: `rusqlite` untuk DB hop (read-only) dan DB state app (read-write, di app data dir).
- Error ke UI harus aman (tanpa stack trace); detail lengkap hanya ke log lokal.
- Jangan simpan key/secret di state app atau localStorage renderer.
- Semua akses file/DB/HTTP/proses dari Rust; renderer hanya lewat `invoke` command bertipe dan event Tauri.

### Database / State
- DB hop hanya dibaca read-only (`{ readonly: true }` / URI `mode=ro`).
- Perubahan skema DB hop bukan urusan app ini; kalau butuh kolom baru, itu perubahan di opencode-hop/plugin, tanya user dulu.
- State app (preferensi UI, posisi window) di `app.getPath('userData')`; skema state didokumentasikan di `docs/SCHEMA.md`.
- Dilarang menjalankan migrasi/delete DB tanpa izin user.
- Test memakai fixture/temp dir, bukan data hidup user.

### Frontend
- Tailwind CSS v4 only. Inline style hanya untuk nilai dinamis.
- Hindari class utility > 8 per elemen tanpa extract ke komponen.
- Default ke komponen; jangan duplikasi markup form/tabel.
- State server (status hop, pool, log) lewat query/refetch; jangan simpan salinan permanen yang bisa drift.
- Form/aksi destructive wajib konfirmasi dialog tengah layar (Esc batal, Enter ya).
- Tampilkan error di dekat aksi + ringkasan di atas.
- Jangan pernah render full key; selalu `maskKey()`.

### Styling
- Fokus UI: target sentuh besar, kontras tinggi, minim klik.
- Layout aman saat window diperkecil (sampai ~900px; di bawah itu stack).
- A11y minimum: kontras memadai, label eksplisit, elemen interaktif terjangkau keyboard.
- Jangan pakai emoji sebagai ikon fungsional; pakai SVG inline stroke konsisten.
- Palet: **belum ditentukan** — tetapkan di `DESIGN.md` sebelum layar pertama; setelah ada, jangan tambah gradient/glassmorphism/blob dekoratif.

---

## 6. EFISIENSI TOKEN

### Cara Membaca File
1. **Search dulu, baru baca.** Cari nama class/method/string, lalu buka area sekitarnya.
2. **Baca per chunk max 50 baris.** Baca file utuh hanya kalau perlu.
3. Kalau `codebase-memory-mcp` tersedia, cek lewat MCP dulu sebelum buka file baru.
4. Jangan baca ulang file yang sudah ada di context, kecuali sudah berubah.
5. Dokumen besar dibaca per bagian sesuai kebutuhan; jangan dump seluruh file.

### Cara Mengedit File
1. **Edit/patch baris spesifik.** Jangan baca 300 baris lalu tulis ulang 300 baris.
2. **Rewrite penuh hanya untuk file baru** atau kalau perubahan menyentuh sebagian besar isi.
3. Satu edit = satu tujuan.

### Jaga Cache Prompt
- **Dilarang mengubah `AGENTS.md` di tengah session** kecuali user minta.
- Usulan perubahan aturan -> sampaikan ke user, jangan langsung diedit.

---

## 7. DEPENDENCY MANAGEMENT

Sebelum menambah package baru, **konfirmasi user** dengan tiga pertanyaan:
1. Perlu gak? Bisa pakai yang sudah ada?
2. Aktif di-maintain? Lisensi OK?
3. Ukurannya proporsional dengan fungsinya?

Kalau disetujui:
- Pin constraint yang jelas, lalu commit manifest + lockfile.
- Jangan install package yang hanya dipakai sekali lalu ditinggalkan.

---

## 8. QA CHECKLIST (sebelum commit fitur)

- [ ] Happy path jalan di app Tauri (desktop dan window sempit)
- [ ] Input kosong / null / tidak valid di-handle, pesan error tampil
- [ ] Validasi ada di main process, bukan hanya renderer
- [ ] Channel IPC baru terdaftar di schema + whitelist preload
- [ ] Aksi destruktif pakai dialog konfirmasi (Esc batal, Enter ya)
- [ ] Key/secret termask dan tidak muncul di log
- [ ] DB hop dibaca read-only; tidak ada tulis ke hidup tanpa aksi user
- [ ] Tidak ada `console.log`/`debugger` tertinggal
- [ ] `npm test` lulus, `npm run typecheck` lulus, `npm run lint` bersih
- [ ] `npm run build` sukses
- [ ] `git diff --stat` dicek, tidak ada perubahan di luar scope
- [ ] A11y minimum: kontras, label, akses keyboard

---

## 9. DEV COMMANDS

```bash
npm run tauri dev    # jalankan app (Vite + Rust) untuk development
npm run dev          # Vite dev server saja (frontend)
npm run build        # tsc + vite build (frontend)
cd src-tauri; cargo check           # Rust typecheck
cd src-tauri; cargo test            # unit test Rust
cd src-tauri; cargo clippy -- -D warnings
npm test             # vitest (frontend)
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run format       # prettier
npm run tauri build  # build installer (fase akhir)
```

Catatan lingkungan: Windows, shell agent bukan admin, PowerShell. Gunakan `npm` (bukan bun/pnpm).
Perintah di atas mengikuti `package.json` setelah scaffold; kalau beda, `package.json` yang menang.

### Aturan Output Terminal
Jangan tempel atau baca log penuh. Batasi output sesuai shell (mis. PowerShell: `... 2>&1 | Select-Object -First 20`).
- Ambil baris pertama saja. Jangan filter hanya kata "error".
- Perbaiki error dari batch itu, lalu jalankan ulang.
- Perintah sukses -> cukup lapor "lulus" tanpa menempel output.

---

## 10. TECH STACK

| Layer | Pilihan |
| --- | --- |
| Bahasa | Rust (backend) + TypeScript (frontend) |
| Framework | Tauri 2 (Rust core + WebView2) |
| UI | React + Vite |
| Styling | Tailwind CSS v4 |
| HTTP client | `reqwest` (ke service hop lokal) |
| Database | `rusqlite` — SQLite hop read-only + SQLite state app; test: fixture/temp |
| Testing | `cargo test` + Vitest |
| Lint/Format | `cargo clippy` + ESLint + Prettier |
| Packaging | `tauri build` (fase akhir) |
| Auth | n/a (app lokal; password service hop dibaca dari file service-hop.json, tidak pernah dikirim keluar) |

> Versi exact selalu dibaca dari `package.json`, jangan diasumsikan.

---

## 11. STRUKTUR APLIKASI

```
src/                    # frontend React
  app/                  # shell, sidebar/nav, routing
  modules/              # view per modul (manifest.ts, view.tsx + komponen)
    chat/ extensions/ todo/ service/ pool/ rotation/ farm/ logs/ settings/
  components/ui/        # komponen bersama
  lib/                  # invoke wrapper, tipe share
  shared/               # tipe & schema IPC
src-tauri/
  Cargo.toml
  tauri.conf.json
  capabilities/default.json
  src/
    main.rs / lib.rs    # entry, invoke_handler
    core/               # paths, logger, registry, redact, error, state
    modules/            # satu folder per modul: mod.rs, service.rs, commands.rs
      chat/ extensions/ todo/ service/ pool/ rotation/ farm/ logs/ settings/
docs/
  PRD.md
  SCHEMA.md
  ARCHITECTURE.md
```

- Layar/fitur baru yang sudah jadi wajib dicatat di `docs/ARCHITECTURE.md` bila file itu ada.
- Jangan membuat folder baru sebelum ada kebutuhan nyata.

---

## 12. CATATAN KHUSUS PROYEK

- **Domain**: tooling lokal operator untuk mengelola `opencode-hop` dan ekosistemnya (plugin multi-account v2, farm TokenHarbor, guard/keykeeper).
- **Role di kode**: single operator lokal (tanpa login).
- **Aturan bisnis yang mengikat**:
  - Farm **slot = 1**; app tidak boleh menawarkan slot > 1.
  - Rotasi memilih key **terbaru** dari harvest, cooldown key yang kena limit; pool dibaca dari `tjk-pool.txt`.
  - Jangan restart service hop dari dalam proses yang dijalaninya; restart hanya aksi eksplisit user.
  - Perubahan config hop/plugin baru aktif setelah restart service.
- **Roadmap modul (usulan, tunggu PRD):**
  0. `chat` — sesi percakapan hop (daftar sesi, stream jawaban, model/combo), inti "opencode desktop".
  0b. `extensions` — list/tambah/on-off/hapus skills, MCP, plugins, agents; backup + atomic config rewrite + restart service terkonfirmasi.
  0c. `todo` — antrean todo user (mis. "buatkan auth", "buatkan landing") yang dieksekusi hop otomatis berurutan: tabel `todos` di state app (SQLite/JSON di userData), kolom: id, title, prompt, projectDir, status (`pending/running/done/failed/blocked`), order, model/agent, sessionId, timestamps, error. Runner di main process menjalankan **1 todo pada satu waktu** via `opencode-hop run --session <id> --format json` di `projectDir`, stream progres, lalu lanjut ke pending berikutnya. Aksi: tambah, reorder, pause/resume antrean, retry, cancel, hapus (konfirmasi). Todo tidak boleh menyentuh/mengubah file di luar `projectDir`.
  1. `service` — status, start/stop/restart/reload (dengan konfirmasi), API provider aktif.
  2. `pool` — daftar key (masked), jumlah, status cooldown/aktif, sumber harvest.
  3. `rotation` — status plugin v2, guard state, force rotate, riwayat rotasi.
  4. `farm` — status runner, added/poolThk, start/stop, tail log.
  5. `sessions` — daftar sesi hop, status stuck/retry, interrupt.
  6. `logs` — viewer log hop + helper (redacted, tail).
  7. `settings` — path hop, kredensial service (masked), preferensi UI.
- **Pertanyaan yang masih terbuka** (jangan menebak; tanya user):
  - **Stack diputuskan (18 Des 2026): Tauri 2** (Rust core + React/TS/Vite/Tailwind v4 di WebView2). Electron ditolak (berat).
  - `docs/PRD.md` belum ada — modul mana yang masuk MVP (chat + extensions dulu, atau kontrol hop dulu)?
  - Mekanisme on/off ekstensi: tulis ulang `opencode.json` + pindah folder skill nonaktif (rekomendasi) vs overlay config terpisah?
  - **Chat diputuskan (18 Des 2026):** embed Web UI hop di `http://127.0.0.1:20672/` (SPA OpenCode sudah tersedia di service hop; API `/api/*` memakai Basic auth `opencode:<password>` dari `service-hop.json`). Bukan fork OpenCode Desktop.
  - Todo runner: concurrency 1 (rekomendasi — aman untuk limit akun) dan auto-run menyala otomatis setelah user tambah todo, atau tombol Start manual?
  - Apakah app boleh menulis ke pool file/hop (aksi mutasi) di MVP, atau read-only + kontrol proses dulu?
  - Desain/palet belum ditentukan.
- **Desain** mengikuti `DESIGN.md` setelah dibuat.
- **Data pribadi/secret** wajib tidak keluar mesin; app tanpa telemetry/analytics/panggilan API eksternal.
- **Integrasi pihak ketiga**: belum ada; dilarang menambah telemetry/analytics/panggilan API eksternal diam-diam.
- **Jangan commit artefak build** (`dist/`, `out/`, `release/`).
- `.env`, `service-hop.json`, pool key, harvest key, dan state runtime adalah data lokal; jangan commit isinya.

---

## Anti-Slop Design Rules

Kalau skill `antislop`, `antislop-ui`, `antislop-copywriting`, `antislop-human`, `antislop-layoutmobile`, atau `antislop-code` tersedia di environment, baca dan terapkan sebelum mengubah UI. Kalau tidak tersedia, terapkan prinsip berikut secara manual.

Tujuan: desain terasa dibuat oleh designer, bukan digenerate AI.

- Dilarang hero section generik, landing template, atau dashboard template tanpa arah.
- Dilarang gradient biru-ungu, glassmorphism, blob dekoratif, dan glow tanpa alasan fungsional.
- Dilarang emoji sebagai ikon fungsional; pakai SVG inline dengan stroke konsisten.
- Wajib pakai skala spacing dan ukuran font yang konsisten, bukan angka acak per elemen.
- Konten harus nyata (label, satuan, data contoh yang masuk akal), bukan lorem ipsum.
- Prioritaskan efisiensi operasional: informasi padat, aksi jelas, minim klik, target sentuh besar.
- Jangan commit placeholder "Coming soon" kecuali user minta.
