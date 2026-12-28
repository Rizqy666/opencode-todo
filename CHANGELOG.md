# Changelog

## v0.16.0 - 28 Des 2026

### Added

- **Tambah proxy bulk di Gretong**: textarea multi-baris (1 proxy per baris, komentar `#` diabaikan) di kartu Proxy/Exit route; semua proxy divalidasi lalu deduplikasi sebelum masuk pool. Ada command `gretong_proxy_add_bulk`.

## v0.15.0 - 28 Des 2026

### Added

- **Manajemen proxy Gretong di app**: kartu Proxy/Exit route di halaman Gretong — daftar pool (`~/.gretong/pools/<nama>.txt`), tombol pakai pool (salin ke `~/.gretong/proxies.txt`, live-reload), tambah proxy (input `user:pass@host:port`/URL) ke pool aktif/baru, hapus proxy, dan status health `proxies: N/M good` dari `gretong doctor`. Proxy dimask (`http://***@host:port`).
- Command backend: `gretong_proxy_state`, `gretong_proxy_add`, `gretong_proxy_remove`, `gretong_proxy_use`.

## v0.14.0 - 28 Des 2026

### Added

- **Monitor Gretong upstream**: modul Gretong read-only kembali di app — status layanan/versi/farming/routes/model, daftar slot/key yang didapat (masked dari `slots.json` + `catalog.json`, ukuran & waktu update `pool.enc`), dan log `serve.out` yang diterjemahkan (event farm/rotasi/diagnostik).
- **Log Gretong di halaman Log**: sumber log baru `Gretong (serve.out)` dengan aturan terjemahan event `evt-farm-*` dan `evt-port/catalog/config/pool`.
- Backend: command `gretong_status`, `gretong_accounts`, `gretong_doctor` (baca saja; start/stop tetap lewat opencode-hop upstream).

## v0.13.0 - 25 Des 2026

### Changed

- **Full migrasi farming ke Gretong upstream**: modul Farm TH custom (backend/frontend, watchdog/auto-restart, log farm, setting auto-restart farm, kartu Farm/akun di Overview) dihapus. Farming akun, rotasi, dan exit route sekarang ditangani Gretong bawaan `opencode-hop` v2.6.7+; app tidak lagi menjalankan `opencode-hop-farm-runner`/`run_headless.js`.
- Halaman Log tinggal sumber Hop + Aplikasi; modul Pool tetap untuk key TH dan guard.

## v0.12.0 - 25 Des 2026

### Changed

- **Upstream opencode-hop v2.6.7**: sidecar diambil dari rilis publik `TkgJamuKeliling/opencode-hop` (`opencode-hop-windows-x64.exe` + verifikasi `SHA256SUMS`, tanpa secret `HOP_TOKEN`); `hop_ensure` memperbarui binary di `~/bin` kalau ukuran bundled beda.
- **Hapus modul Gretong custom**: halaman Gretong, kartu akun Gretong di Pool/Overview, command/backend gretong, dan terjemahan log khusus Gretong dihapus. Gretong sekarang dikelola `opencode-hop` upstream; model `@grt/*` tampil dari service hop.

## v0.11.5 - 24 Des 2026

### Fixed

- **Farm TH tidak di-restart paksa saat masih kerja**: status farm menambah `lastActivityAgeSeconds` (mtime log worker terbaru/pool/harvest); auto-restart app dan indikator Overview hanya menganggap stagnan kalau log worker juga >10 menit. Worker yang masih lewat security check tidak lagi dibunuh tiap 5 menit.

## v0.11.4 - 24 Des 2026

### Fixed

- **Rollback isolasi profil**: release kembali membaca data hop global pengguna (`~/.config/opencode`, `~/.local/share/opencode/opencode-hop.db`) supaya chat/sesi/konfigurasi TH yang sudah ada langsung kebaca dan tidak tampak seperti fresh install. Folder `profile/` dari v0.11.3 tidak dihapus (masih ada sebagai salinan).
- **Dipertahankan dari v0.11.3**: updater publik tanpa token GitHub, field token GH dihapus, default username dev/placeholder dinetralkan.

## v0.11.3 - 24 Des 2026

### Fixed

- **Isolasi data per user**: build release menyimpan semua data hop/gretong/farm/registrar di `<app_data>/profile` (config, data, state, binary, pool sendiri; service hop port 20673) dan spawn `opencode-hop` membawa env `XDG_*` + `OPENCODE_*`. Build dev memakai folder `dev` dan path global operator, jadi data dev tidak tampil di aplikasi release/fresh install.
- **Updater tanpa token GitHub**: repo publik, cek/install pembaruan tidak butuh token; field token GitHub di Pengaturan dihapus dan token lama dibersihkan dari SQLite saat app start.
- **Bersih-bersih default dev**: username default `Bian` dan placeholder path `D:\laragon\...` diganti netral.

## v0.11.2 - 24 Des 2026

### Changed

- **Catatan rilis dari CHANGELOG (bisa diedit)**: workflow Release mengambil section `## v<versi>` dari `CHANGELOG.md` + link Full Changelog sebagai isi GitHub Release, bukan daftar commit otomatis. Catatan rilis bisa diedit lewat file ini lalu rilis ulang.
- **CI & rilis sidecar**: workflow CI dan Release mengambil `opencode-hop.exe` lewat `scripts/fetch-hop-sidecar.ps1` dengan secret `HOP_TOKEN` (repo sidecar privat); build lokal v0.11.1 sudah sinkron dengan fitur sidecar, Mode Todo, dan backup lewat file.

## v0.11.1 - 23 Des 2026

### Fixed

- **opencode-hop dibundel sebagai sidecar**: installer membawa `opencode-hop.exe`; first-run menyalin binary ke `~/bin`, membuat `service-hop.json` dengan password acak bila belum ada, lalu menyalakan service. File/config/DB yang sudah ada tidak ditimpa.
- **Mode Todo tanpa opencode-hop**: kalau binary/config hop tidak tersedia atau provisioning gagal, splash tidak mencoba menyalakan service dan aplikasi masuk mode Todo (hanya Tugas + Pengaturan); modul yang butuh hop disembunyikan, pencarian sesi chat dilewati, dan antrean todo tidak otomatis jalan.

### Changed

- **Ekspor/Impor backup lewat file**: Ekspor membuka dialog Simpan dan menulis file JSON langsung dari Rust; Impor membuka dialog buka file dan membacanya di Rust (maks 512 MB). Tidak ada lagi clipboard/textarea JSON besar yang bikin UI not responding.

## v0.11.0 - 22 Des 2026

### Added

- **Log model Gretong**: `model-calls.log` mencatat setiap request model `@grt/*` (alias + raw, status 200 OK / error, latency, alasan error) dan ditampilkan di panel Log Gretong bersama `serve.out` + diag; baris log diterjemahkan jadi "Model ... berhasil (200 OK)" / "gagal (4xx)".
- **Pool dan Ringkasan gabungan**: halaman Pool menampilkan key TH dan slot Gretong sekaligus; Overview menampilkan kartu Farm TokenHarbor + Farm Gretong dan total pool gabungan.
- **Cron**: tombol jeda/lanjutkan (`cron_set_enabled`), stop (`cron_stop`), dan panel log cron dengan terjemahan + filter/cari.
- **Log readable**: `src/lib/logText.ts` + `ReadableLogList` menerjemahkan baris log hop/farm/gretong/cron ke bahasa sehari-hari dengan badge tone; log Farm/Logs menggabungkan worker terbaru + runner.
- **Ekstensi**: setiap tab (Skills, MCP, Plugins, Agent/Command, Bundles) punya pencarian + pagination 8 item/halaman.

### Changed

- **Git**: pemilih ruang kerja menampilkan nama (bukan ID), preview file untracked, ringkasan statistik diff, dan label status yang lebih jelas.
- **Chat**: tombol hapus duplikat di header chat dihapus (cukup di daftar sesi); helper format Gretong dideduplikasi.
- **Farm TH**: ringkasan aktivitas terakhir + panel log gabungan worker/runner dengan penjelasan kalimat.

### Fixed

- Perbaiki beberapa `SelectValue` yang masih menampilkan ID mentah.
- Perbaiki tampilan log Gretong/Farm/Cron agar error dan aktivitas mudah dibaca.
- Perbaiki pemrosesan body request di adapter Gretong lokal (Unicode/body besar tidak lagi memicu `400 Could not parse JSON body`) dan logging status model.

## v0.10.0 - 22 Des 2026

### Added

- **Modul Gretong**: halaman **Gretong** (status/doctor, mulai/stop farm, model `@grt/*`, port & API dari `~/.gretong/store/config.json`, fallback daftar model dari `catalog.json`), **Ringkasan akun** (total/aktif/nonaktif slot + ukuran/umur `pool.enc`), **Log realtime** (tail `serve.out` + `diag-*.log`, poll 2 dtk, redaksi email/token), dan mutual exclusion dengan Farm TH.
- **Farm TH**: modul sidebar sendiri + tombol **Jeda / Lanjutkan farm** (tugas terjadwal `opencode-hop-farm-runner`, konfirmasi, auto-restart & notifikasi stagnan di-skip saat dijeda).
- **Chat edit & ulangi**: tombol **Edit** di pesan user (edit inline lalu kirim ulang setelah revert) dan **Ulangi** di jawaban agent (revert ke pertanyaan user lalu kirim ulang), disabled saat sesi berjalan.
- **Konteks per model**: picker model menampilkan token context per model dari `/api/model`, toolbar mengikuti limit model yang dipilih, usage di-refresh setelah ganti model/fallback.
- **Estimasi biaya DeepSeek**: `src/lib/pricing.ts` menghitung cache hit/miss + output dengan tarif peak/off-peak (00:30–08:30 UTC+8); ditampilkan di toolbar chat, Ringkasan, dan Statistik model.

### Changed

- **Diff per baris**: `DiffView` + `lib/diff.ts` menampilkan nomor baris lama/baru, warna `+`/`-`, hunk, header file, dan ringkasan `+N -M`; dipakai di kartu Git, dialog Perubahan chat, dan trace Perubahan.
- Model default tidak lagi di-hardcode ke TH (default kosong; nilai lama `tokenharbor/deepseek-v4.1-flash:free` dimigrasikan ke kosong); preview Pengaturan mengikuti model default yang dipilih.

### Fixed

- Model id chat menerima karakter `@` (model Gretong `@grt/*`), fallback daftar model Gretong saat CLI `gretong models` kosong.

## v0.9.1 - 20 Des 2026

### Added

- **Auto-ringkas konteks**: pengaturan baru **Auto-ringkas konteks (%)** (default 70, 0 = nonaktif). Saat pemakaian konteks sesi aktif melewati ambang, sesi dipadatkan otomatis ketika tidak ada balasan berjalan (tidak diulang sebelum naik 10 poin lagi) + notifikasi. Mencegah sesi besar menghabiskan free allowance satu akun dalam sekali kirim.
- **Rotasi key otomatis & manual**: kartu Rotasi key di Pool kini punya saklar **Rotasi otomatis (guard)** untuk mengaktifkan/menonaktifkan tugas terjadwal `opencode-hop-guard` (cek tiap 2 menit) plus tombol **Rotasi manual**; di chat, menu **⋯ → Akun → Rotasi key sekarang** tersedia untuk rotate cepat saat kena limit (dengan konfirmasi).
- **Indikator chat**: pill proses latar menampilkan rincian `↓ N script · N shell · N sesi` (termasuk tool `execute`/shell yang sedang berjalan), dan pemakaian konteks ditampilkan sebagai `292.7K/1M 29%`.

### Fixed

- Fix layout layar kecil: scroll horizontal chat dihilangkan (deskripsi trace shrink/truncate, composer min-w-0), aksi header boleh wrap (halaman Tugas & Log), padding shell p-3 di mobile + overflow-x-hidden, pemilih default fleksibel, tabel statistik model menyembunyikan kolom token/cache di mobile, split view/pane artefak tampil penuh di layar <lg, lebar modal sesi dibatasi 88vw, dialog Berkas workspace stack vertikal dan form Hooks wrap di mobile.

## v0.9.0 - 20 Des 2026

### Added

- **Model & routing**: pemilih model di chat baru + default `tokenharbor/deepseek-v4.1-flash:free`, pemilih variant/effort, fallback chain otomatis saat model kena limit/error, dialog **Bandingkan model** (2–3 model berdampingan), dan kartu **Statistik model** di Pengaturan.
- **Panel Git** baru: status working tree per ruang kerja, diff per file (staged/working), stage/unstage, commit, dan restore file ke HEAD dengan konfirmasi.
- **Pencarian full-text chat**: cari isi pesan user/assistant lintas sesi dari DB hop, hasil tampil di sidebar dan klik membuka sesi.
- **Alat workspace di chat**: terminal (program langsung tanpa shell), file explorer + editor teks, pratinjau artefak HTML/SVG/Markdown, memori workspace (`AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.opencode/memory.md`) + auto-ringkas, prompt library, tombol **Jadikan todo**, simpan chat `.md`, hooks workspace (turn end/manual), split view dua sesi.
- **Multimodal**: tangkap layar + OCR (Windows OCR) dan input suara (Windows Speech Recognition) langsung dari composer.
- **Budget guard**: budget per sesi menghentikan sesi otomatis, budget harian menolak kirim chat + menjeda antrean todo, notifikasi saat terlampaui.
- **Tray & shortcut**: menu tray Tambah todo cepat / Buka chat / Sesi terbaru; hotkey global `Ctrl+Alt+T` (todo cepat) dan `Ctrl+Alt+Space` (chat); auto-title sesi generik; preset izin tool per ruang kerja (tanya / izin edit / izin semua).

### Changed

- **Toolbar composer chat di-redesign**: model + effort jadi satu pill dropdown, agent & mode Kalem/Brutal jadi pill ringkas, branch + konteks jadi teks mono kecil, semua aksi sekunder (antrean, diff, proses latar, lanjutan, bandingkan model, prompt library, terminal, berkas, memori, hooks) masuk satu menu **⋯**, dan lampirkan/tangkapan layar/input suara digabung jadi satu menu lampiran.
- **Header chat dirapikan**: pemilih model ganda dihapus (hanya di composer), aksi ekspor Markdown/JSON digabung ke satu menu unduh.
- **Indikator proses latar** amber (`● latar N`) muncul di header chat dan empty state selama ada shell/PTY hop atau sesi lain yang berjalan di belakang, terpisah dari badge `running`; klik membuka dialog Proses latar.
- **Sinkronisasi chat ↔ kanban tugas**: tugas pending otomatis dijalankan (kecuali user menekan Pause), runner emit status Berjalan saat mengambil tugas, `session_id` ditautkan dari output streaming sehingga tombol "Buka chat" aktif lebih awal, chat refresh daftar sesi saat event todo/window focus, "Jadikan todo" langsung menyalakan antrean, dan indikator antrean/tugas berjalan tampil di header chat + empty state.

### Fixed

- Fix pemilih model dobel di header dan composer.
- Fix todo tetap "Menunggu" sampai selesai dan "Jadikan todo" tidak men-trigger antrean.
- Fix "Buka chat" dari todo membuka sesi yang belum masuk daftar chat.

## v0.8.0 - 20 Des 2026

### Added

- Mode agen **Kalem / Brutal (red team)**: switch di toolbar chat, badge RED TEAM, dialog konfirmasi, state per ruang kerja + override sesi + default di Pengaturan; skill `red-team` dan paket bawaan Red Team terpasang otomatis, directif mode dikirim lewat synthetic context dan skill ikut ke prompt.
- Ekstensi: tab **Agent** dan **Command** (scan `agents/agent` + `commands/command`, on/off pindah ke folder nonaktif) dan paket skill bawaan/custom (Caveman, Ponytail, Hemat Token, Audit Aman, Berpikir Jelas, Red Team) yang menerapkan skill/MCP/plugin otomatis; preset development Easy–Superadvance.
- Pemantauan → Pool: kartu **Rotasi key** (riwayat guard/keykeeper) dan tombol **Force rotate** dengan konfirmasi.
- Log: tombol **Salin** dan **Ekspor** (ditulis ke `<app_data_dir>/exports`); chat: draft tersimpan per sesi; tombol **Restart aplikasi** di sidebar footer + command palette.
- Pengaturan: input **Timeout tugas (menit)** (1–600) dan switch **Mode agen default**; label bahasa menjadi English dengan frasa/notifikasi/dialog/toast/error ikut diterjemahkan.
- Jadwal & Cron, link memori codebase antar sesi, dan i18n Indonesia/English diperluas ke seluruh halaman.

### Changed

- Restart service hop di halaman Ekstensi di-debounce menjadi satu tombol "Restart layanan (N)" — tidak ada dialog berulang per toggle ekstensi.
- Updater repo private mengambil release + `latest.json` lewat GitHub API (tanpa BOM) dan menukar URL installer ke API asset; token GitHub tidak pernah dikirim ke renderer.
- Single-instance handoff TCP lokal untuk memfokuskan window yang sudah jalan; auto-restart farm memakai cooldown 5 menit bersama antar komponen.
- Struktur kode dipecah: `src/lib/invoke/*`, modul `chat/service/*`, komponen pesan chat, dan hook chat view.
- Ekspor log dibatasi ke `<app_data_dir>/exports/<nama-aman>`; impor config MCP dibatasi ke executable yang diizinkan (`npx/node/python/uvx/uv/bun/bunx/deno`); daftar pola audit skill/config diperluas.
- `settings_get/settings_set` memakai allowlist key; `github_token` tidak pernah ikut backup/export dan restore backup divalidasi (versi, key setting, `project_dir`, status todo).

### Fixed

- Fix chat menumpuk saat ganti sesi: root `MessageThread` memakai ulang satu DOM thread (tidak meninggalkan thread lama di bawah header).
- Fix mode Kalem/Brutal tidak mengirim directif untuk sesi baru/non-workspace: key signature injeksi dipisah dari key state mode.
- Fix watchdog farm tidak jalan saat runner hang (fallback umur ingest, heartbeat beku dianggap stalled, `taskkill /T` membunuh child worker, worker macet dibunuh helper runner).
- Fix Cek pembaruan gagal 'invalid json' di repo private (fetch manifest via GitHub API asset, strip BOM, rewrite URL installer) dan fix dua instance jalan bersamaan.
- Hardening temuan red-team: path instalasi skill menolak traversal Windows + canonicalize di dalam folder skill, `logs_export` sandbox, allowlist settings, backup tanpa token, validasi import/restore, socket single-instance dibatasi 64 byte + timeout, URL hop dari env hanya loopback http/https, dan redaksi log key-value/token panjang.

## v0.6.0 - 19 Des 2026

- Modul baru Jadwal & Cron (sidebar Pemantauan): daftar scheduled task Windows non-Microsoft (state Running/Ready/Disabled, jadwal + interval, run terakhir + hasil, run berikutnya + countdown, command), tombol Jalankan dengan konfirmasi, auto-refresh 10 detik, dan panel Log cron (membaca ~/.oci/cron.log & ~/.oci/night-apply.log).
- Link memori codebase antar sesi/workspace: di dialog Lanjutan workspace pilih project terindeks codebase-memory-mcp; saat sesi pertama kali mengirim pesan, app menyuntikkan synthetic context agar agent bisa membaca index project lain lewat MCP (list_projects/search_graph project=...).

## v0.5.4 - 19 Des 2026

- Fix judul & isi chat tidak mengikuti sesi yang diklik: penerjemah DOM otomatis (i18n) tidak lagi memulihkan teks lama saat teks React berubah/atribut title berubah; state terjemahan kini hanya menyimpan teks yang benar-benar diterjemahkan dan observer nonaktif saat bahasa Indonesia.

## v0.5.3 - 19 Des 2026

- Kelola ruang kerja: dialog baru (ikon gear di samping tombol + ruang kerja) untuk ubah nama/folder dan hapus workspace (dengan konfirmasi; sesi & tugas tidak ikut terhapus).
- Sesi bisa dilepas dari ruang kerja / dipasang lagi label workspace lewat menu sesi (disimpan di tabel detached_sessions, ikut backup); tombol X untuk melepas filter ruang kerja di daftar chat.
- Watchdog farm global di app: cek tiap 60 detik (runner mati atau INGEST terakhir >10 menit → auto-restart runner dengan cooldown 5 menit + toast), sehingga slot yang hang di security check tidak diam 40+ menit.
- Filter ruang kerja tidak lagi otomatis mengunci ke workspace baru saat menambah workspace; dialog Lanjutan tidak lagi reset saat chat streaming (defaults pakai ref).

## v0.5.2 - 19 Des 2026

- i18n ID/EN diperluas ke seluruh UI lewat kamus frasa + terjemahan DOM otomatis (semua halaman, dialog, tombol, label; konten chat/pre/code tidak diterjemahkan).
- README: screenshot aplikasi (docs/screenshots/app.png).

## v0.5.1 - 19 Des 2026

- Auto-update untuk repo private: token GitHub (fine-grained PAT / classic) disimpan di SQLite lewat Pengaturan → Pembaruan & GitHub (dimask, tidak dibalikkan ke UI), dipakai Rust untuk fetch latest.json + unduh installer bertanda tangan.
- Preset development (Easy/Medium/Expert/Superadvance) di Pengaturan → Default ruang kerja dan dialog Lanjutan workspace: otomatis memilih MCP/skill/plugin sesuai level dan memasang yang belum ada (skill dari skills.sh, MCP via CLI hop: sequential-thinking, memory, code-review, systematic-debugging, webapp-testing, security-audit, dll).
- Upload file di Default ruang kerja: skill markdown (SKILL.md) atau JSON definisi MCP/plugin, wajib lolos audit pola berbahaya dulu (perintah hapus, pipe ke shell, eval/process, registry/task, prompt injection, URL http) sebelum diimpor.
- Chat: dropdown model bisa di-scroll (max-height + overscroll-contain) dan nama model panjang berjalan (marquee) saat hover.
- Sampah chat: konfirmasi sebelum Pulihkan dan Hapus permanen; ikon diperbaiki (ArchiveRestore untuk Sampah).
- Ringkasan → Lokasi hop: tombol ikon folder di tiap kartu untuk membuka path di File Explorer.
- Cek pembaruan di Tentang kini memakai updater Rust ber-token: unduh, verifikasi signature, pasang, lalu relaunch; fallback cek versi GitHub API ikut pakai token bila ada.

## v0.5.0 - 19 Des 2026

- MCP & plugin per ruang kerja diterapkan nyata: saat workspace dibuat dengan Lanjutan berisi MCP/plugin, app menulis `<workspace>/opencode.json` (merge dari config global, backup `opencode.json.bak-*`, tulis atomik) dan melacak entri yang dikelola.
- Auto-update: tauri-plugin-updater + plugin-process, endpoint `latest.json` GitHub Releases, tombol Cek pembaruan kini mengunduh, memasang, dan relaunch otomatis; script `latest.json` + workflow Release menandatangani artifact updater (butuh secret TAURI_SIGNING_PRIVATE_KEY di GitHub).
- i18n ID/EN diperluas: navigasi, header & deskripsi halaman, Ringkasan, Tugas, Pemantauan, Ekstensi, Log, dan Pengaturan mengikuti bahasa antarmuka.
- Chat: jendela render pesan (120 terakhir) + tombol 'Tampilkan N pesan sebelumnya' untuk riwayat panjang.
- Test tambah: parser nested tool calls + compaction (Rust), terjemahan i18n (frontend).

## v0.4.1 - 19 Des 2026

- Form interaktif hop: form dari sesi (string/pilihan, angka, boolean, multiselect) tampil di atas composer dan bisa dijawab langsung (kirim jawaban ke endpoint form reply).
- Ekspor JSON sesi format hop (session export) via tombol di header chat; impor sesi JSON lewat tombol Impor sesi di daftar chat (session import).

## v0.4.0 - 19 Des 2026

- Paritas chat CLI: prompt izin hop (Izinkan sekali / Selalu izinkan / Tolak), pemilih model sesi, fork sesi, slash /undo, /fork, /compact; skill ruang kerja otomatis dilampirkan ke prompt.
- Blok tool: nested toolCalls (read/shell/fetch/websearch/grep/glob) tampil sebagai baris toolcall dengan target + status; preview output di baris judul; label tool terbaca; tool question tampil sebagai kartu tanya-jawab.
- Chat: saat dropdown/menu dibuka di dekat bawah, area chat otomatis scroll agar menu terlihat.
- Header: indikator 'N berjalan' untuk proses latar (shell/PTY), antrean tugas, dan sesi chat aktif dengan dialog detail.
- Ringkasan: rincian token jadi bar per baris (persen + total, tidak ada ruang kosong), alert setup opencode-hop belum lengkap.
- Scrollbar chat/log lebih kontras; tombol muat ulang spin minimal 650ms; kolom kanban lebih ramping; gap kartu konsisten di semua halaman.
- Pool Akun: status key aktif dibaca dari kredensial TokenHarbor hop (credential.active), mask unik 14+4 karakter, kartu Kredensial hop.
- Pengaturan default ruang kerja bergaya daftar ekstensi (switch per item + tambah manual).
- Sampah chat lebih mudah diakses: tombol di header chat dan daftar sesi, plus toast setelah hapus ke Sampah.
- Backup: dialog ekspor dengan opsi sertakan chat hop, konfirmasi sebelum impor, backup DB hop otomatis.
- i18n dasar ID/EN untuk navigasi lewat Pengaturan, aria-live untuk streaming chat, dukungan prefers-reduced-motion, hemat render log (content-visibility).
- Test: parser log frontend + test Rust trash, workshop advanced, backup import generik.
- Repo siap publik: GitHub Actions CI & Release, script SHA256SUMS, LICENSE MIT, CONTRIBUTING, template issue/PR, docs/ARCHITECTURE.md & docs/RELEASING.md.

## v0.3.0 - 19 Des 2026

- Sidebar: ikon app tetap ukuran penuh saat sidebar di-collapse.
- Ringkasan dirombak: status sistem, KPI token/biaya/tugas, grafik aktivitas 7 hari, ranking ruang kerja, rincian token.
- Tombol muat ulang di semua halaman jadi ikon putar (animasi saat loading) lalu konten menampilkan skeleton.
- Ruang kerja: bagian Lanjutan untuk MCP/skill/plugin custom + default di Pengaturan; tersimpan per workspace.
- Chat: slash /compact memanggil endpoint compaction hop dan pesan compaction tampil.
- Chat: drag & drop file ke mana saja di halaman chat (bukan cuma gambar).
- Chat: menu titik tiga sesi lebih besar, hover jelas, menu lebih lebar.
- Chat: judul menampilkan nama ruang kerja + Sampah chat (pulihkan / hapus permanen).
- Tugas: daftar ruang kerja dulu, kanban per workspace, tombol Buka chat dari tugas yang punya sesi.
- Pool Akun: masking key menampilkan awalan + akhiran unik sehingga tiap key beda.
- Pemantauan: Layanan, Pool Akun, dan Farm digabung jadi satu halaman bertab.
- Log: auto-scroll mengikuti baris terbaru, parsing timestamp/level/pesan, filter level, tampilan lebih terbaca.
- Pengaturan: layout dirapikan (profil, blok pesan, default ruang kerja, perilaku) + pratinjau sticky.
- Backup/ekspor: JSON v2 berisi data app lengkap (todos, workshops, settings, pin, sampah) + chat hop (project, session, message, part); impor memulihkan semuanya dengan backup DB hop otomatis. Backup harian disimpan ke folder data app (7 terakhir).

## v0.2.0 — 18 Des 2026

- Splash auto-bootstrap: menyalakan layanan hop & farm runner otomatis dengan teks status.
- Pengaturan persist ke SQLite, ikut backup/restore, plus pratinjau live di sisi kanan.
- Sidebar dikelompokkan: Utama, Pemantauan, Sistem (Pool Akun, Log, Ekstensi, Pengaturan).
- Chat: pagination pesan lama (cursor), markdown tabel, patch side-by-side ber-highlight, Thinking terbaca, auto-scroll stabil.
- Chat: antrean pesan (kirim sekarang/naik/turun/batal), pindah sesi ke ruang kerja, pencarian sesi di Ctrl+K.
- Live SSE realtime, indikator berjalan berkedip, daftar proses latar (shell/PTY), lampiran gambar + drag/paste.
- Farm: watchdog berbasis INGEST terakhir, auto-restart, mulai ulang manual, log tail; Pool Akun (key masked + guard).
- Ekstensi: skills.sh trending + pencarian + pagination + install, MCP connect/disconnect, skill on/off.
- Ringkasan: rincian token in/out/cache/total + estimasi biaya; budget per sesi + peringatan konteks.
- Tugas: prioritas, auto-run, resume antrean setelah restart; tema terang/gelap, tray, notifikasi, backup/restore.
- UI Bahasa Indonesia, modul Log (hop/farm/app), lazy-load modul, error boundary + diagnostik.
- Chat: pesan pemadatan konteks (compaction) tampil dengan status + ringkasan.
- Ekstensi: form tambah MCP (remote URL / lokal command), on/off plugin config (backup + tulis atomik), audit skills.sh sebelum pasang.
- Tentang: tombol Cek pembaruan ke rilis GitHub.

## v0.1.0 — 18 Des 2026

- Rilis awal: scaffold Tauri 2 + React + shadcn/ui, shell/sidebar, Ringkasan, Layanan, Tugas kanban, Chat, Farm, Ekstensi.
