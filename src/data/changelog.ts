export type ChangelogEntry = { version: string; date: string; changes: string[] };

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "0.16.0",
    date: "28 Des 2026",
    changes: [
      "Tambah proxy bulk di Gretong: textarea multi-baris, validasi + deduplikasi, komentar # diabaikan.",
    ],
  },
  {
    version: "0.15.0",
    date: "28 Des 2026",
    changes: [
      "Manajemen proxy Gretong di app: pool proxy (~/.gretong/pools), pakai pool live-reload ke proxies.txt, tambah/hapus proxy, dan health proxies: N/M good dari gretong doctor.",
    ],
  },
  {
    version: "0.14.0",
    date: "28 Des 2026",
    changes: [
      "Monitor Gretong upstream: status layanan/versi/farming/routes, daftar slot/key didapat (masked slots+catalog, ukuran/waktu pool.enc), dan log serve.out yang diterjemahkan.",
      "Halaman Log: sumber baru Gretong (serve.out) dengan terjemahan event evt-farm-* dan diagnostik.",
    ],
  },
  {
    version: "0.13.0",
    date: "25 Des 2026",
    changes: [
      "Full migrasi farming ke Gretong upstream: modul Farm TH custom, watchdog/auto-restart, log farm, setting auto-restart, dan kartu Farm/Overview dihapus.",
      "Farming akun, rotasi, dan exit route ditangani Gretong bawaan opencode-hop v2.6.7+; Log tinggal Hop + Aplikasi, Pool tetap untuk key TH/guard.",
    ],
  },
  {
    version: "0.12.0",
    date: "25 Des 2026",
    changes: [
      "Upstream opencode-hop v2.6.7: sidecar dari rilis publik TkgJamuKeliling/opencode-hop + verifikasi SHA256SUMS, tanpa HOP_TOKEN; binary ~/bin ikut diperbarui jika beda.",
      "Modul Gretong custom dihapus (halaman, kartu Pool/Overview, command backend, log khusus); Gretong dikelola opencode-hop upstream dan model @grt/* tampil dari service hop.",
    ],
  },
  {
    version: "0.11.5",
    date: "24 Des 2026",
    changes: [
      "Farm TH tidak di-restart paksa saat worker masih kerja: auto-restart & Overview cek lastActivityAgeSeconds (log worker/pool/harvest), bukan cuma waktu tambah akun terakhir.",
    ],
  },
  {
    version: "0.11.4",
    date: "24 Des 2026",
    changes: [
      "Rollback isolasi profil: release kembali membaca data hop global pengguna agar chat/sesi/konfigurasi TH langsung kebaca; folder profile v0.11.3 tidak dihapus.",
      "Updater publik tanpa token GitHub dan default netral dari v0.11.3 tetap dipakai.",
    ],
  },
  {
    version: "0.11.3",
    date: "24 Des 2026",
    changes: [
      "Isolasi data per user: build release menyimpan data hop/gretong/farm di <app_data>/profile dengan port hop 20673 dan env XDG/OPENCODE sendiri; build dev memakai folder dev + path global operator.",
      "Updater publik tanpa token GitHub; field token GH di Pengaturan dihapus dan token lama dibersihkan dari SQLite saat start.",
      "Default username dev Bian dan placeholder D:\\laragon diganti netral.",
    ],
  },
  {
    version: "0.11.2",
    date: "24 Des 2026",
    changes: [
      "Catatan rilis diambil dari CHANGELOG.md (bisa diedit) + link Full Changelog, bukan daftar commit otomatis.",
      "CI & Release fetch sidecar opencode-hop.exe lewat scripts/fetch-hop-sidecar.ps1 dengan secret HOP_TOKEN; build lokal v0.11.1 sudah sinkron dengan fitur sidecar, Mode Todo, dan backup lewat file.",
    ],
  },
  {
    version: "0.11.1",
    date: "23 Des 2026",
    changes: [
      "opencode-hop sidecar: installer membawa opencode-hop.exe; first-run menyalin binary ke ~/bin, membuat service-hop.json dengan password acak bila belum ada, lalu menyalakan service tanpa menimpa file/config/DB yang sudah ada.",
      "Mode Todo tanpa opencode-hop: kalau binary/config hop tidak tersedia atau provisioning gagal, splash tidak mencoba menyalakan service dan aplikasi langsung masuk Tugas + Pengaturan; modul yang butuh hop disembunyikan dan antrean todo tidak otomatis jalan.",
      "Ekspor/Impor backup lewat file: dialog Simpan/Buka di Rust (maks 512 MB), tidak lagi clipboard/textarea JSON besar yang bikin UI not responding.",
    ],
  },
  {
    version: "0.11.0",
    date: "22 Des 2026",
    changes: [
      "Log model Gretong: model-calls.log mencatat alias/raw model @grt/*, status 200 OK/error, latency, dan alasan error; tampil di panel Log Gretong dengan terjemahan berhasil/gagal.",
      "Pool & Ringkasan gabungan: key TH + slot Gretong dalam satu halaman Pool, kartu Farm TokenHarbor + Farm Gretong dan total pool di Overview.",
      "Cron: jeda/lanjutkan (cron_set_enabled), stop (cron_stop), panel log cron dengan terjemahan dan filter.",
      "Log readable: terjemahan baris log hop/farm/gretong/cron dengan badge tone; log Farm/Logs menggabungkan worker terbaru + runner.",
      "Ekstensi: pencarian + pagination 8 item per halaman di semua tab.",
      "Git: pemilih ruang kerja pakai nama, preview file untracked, statistik diff, label status jelas; fix SelectValue ID mentah.",
      "Chat: hapus tombol hapus duplikat di header; deduplikasi helper format Gretong.",
      "Fix adapter Gretong lokal: body request Unicode/besar diproses sebagai Buffer (tidak lagi 400 Could not parse JSON body) dan logging status model aktif.",
    ],
  },
  {
    version: "0.10.0",
    date: "22 Des 2026",
    changes: [
      "Modul Gretong: halaman Gretong (status/doctor, mulai/stop, model @grt/*, port dinamis), Ringkasan akun (total/aktif/nonaktif slot + pool.enc), Log realtime (serve.out + diag, redaksi), dan mutual exclusion dengan Farm TH.",
      "Farm TH: modul sidebar sendiri + tombol Jeda/Lanjutkan farm lewat tugas terjadwal (konfirmasi, auto-restart & notifikasi stagnan di-skip saat dijeda).",
      "Chat: edit pesan user inline lalu kirim ulang, dan Ulangi jawaban agent (revert ke pertanyaan user) supaya konteks tetap lurus.",
      "Model: picker menampilkan max context per model dari /api/model, toolbar ikut model terpilih, default model tidak hardcode TH (dimigrasikan), preview Pengaturan dinamis.",
      "Estimasi biaya DeepSeek: cache hit/miss + output dengan tarif peak/off-peak (00:30-08:30 UTC+8) di toolbar chat, Ringkasan, dan Statistik model.",
      "Diff per baris: nomor baris lama/baru, warna +/-, hunk, header file, ringkasan +N -M di Git, dialog Perubahan, dan trace Perubahan.",
      "Fix: model id chat menerima @ (model Gretong), fallback daftar model Gretong dari catalog.json saat CLI kosong.",
    ],
  },
  {
    version: "0.9.1",
    date: "20 Des 2026",
    changes: [
      "Auto-ringkas konteks: pengaturan Auto-ringkas konteks (%) default 70 (0 = nonaktif) — sesi aktif dipadatkan otomatis saat konteks melewati ambang ketika idle, tidak diulang sebelum naik 10 poin, plus notifikasi.",
      "Rotasi key: saklar Rotasi otomatis (guard) di kartu Rotasi key (tugas terjadwal opencode-hop-guard), tombol Rotasi manual di Pool, dan menu chat ⋯ → Akun → Rotasi key sekarang dengan konfirmasi.",
      "Indikator chat: pill proses latar menampilkan rincian ↓ N script · N shell · N sesi (termasuk tool execute/shell berjalan) dan konteks tampil sebagai terpakai/limit persen (mis. 292.7K/1M 29%).",
      "Fix layout layar kecil: scroll horizontal chat hilang, header/aksi wrap di Tugas & Log, padding mobile, statistik model tanpa kolom token di mobile, split view/artefak penuh di layar <lg, modal sesi 88vw, dialog Berkas workspace & form Hooks rapi di mobile.",
    ],
  },
  {
    version: "0.9.0",
    date: "20 Des 2026",
    changes: [
      "Model & routing: pemilih model di chat baru + default tokenharbor/deepseek-v4.1-flash:free, variant/effort, fallback chain otomatis, dialog Bandingkan model, dan kartu Statistik model di Pengaturan.",
      "Panel Git baru (status, diff per file, stage/unstage, commit, restore) dan pencarian full-text isi pesan chat lintas sesi.",
      "Alat workspace di chat: terminal, file explorer + editor, pratinjau artefak HTML/SVG/Markdown, memori workspace + auto-ringkas, prompt library, Jadikan todo, simpan .md, hooks workspace, split view.",
      "Multimodal: tangkap layar + OCR dan input suara di composer; tray menu todo cepat/chat/sesi terbaru + hotkey global Ctrl+Alt+T dan Ctrl+Alt+Space; auto-title; preset izin tool per workspace.",
      "Budget guard: per sesi auto-stop, budget harian menolak kirim + menjeda antrean todo, notifikasi.",
      "Redesign toolbar composer (model+effort satu pill, aksi sekunder di menu ⋯, lampiran jadi satu menu) dan header lebih bersih; indikator proses latar amber (shell/PTY + sesi lain) di header/empty state.",
      "Sinkronisasi chat ↔ kanban tugas: status Berjalan langsung, session_id live dari streaming, chat refresh saat event todo, dan Jadikan todo langsung menyalakan antrean.",
    ],
  },
  {
    version: "0.8.0",
    date: "20 Des 2026",
    changes: [
      "Mode agen Kalem / Brutal (red team): switch di toolbar chat, badge RED TEAM, dialog konfirmasi, state per ruang kerja + override sesi + default di Pengaturan; skill red-team dan paket Red Team terpasang otomatis, directif mode dikirim lewat synthetic context + skill ikut ke prompt.",
      "Ekstensi: tab Agent dan Command (scan agents/command, on/off pindah folder nonaktif), paket skill bawaan/custom (Caveman, Ponytail, Hemat Token, Audit Aman, Berpikir Jelas, Red Team), dan restart layanan ekstensi di-debounce jadi satu tombol.",
      "Pool: kartu Rotasi key + tombol Force rotate; Log: Salin + Ekspor ke folder exports; Chat: draft per sesi; sidebar: tombol Restart aplikasi.",
      "Pengaturan: Timeout tugas (1–600 menit), Mode agen default, i18n English diperluas (notifikasi, dialog, toast, error); Jadwal & Cron + link memori codebase antar sesi.",
      "Updater repo private via GitHub API asset tanpa BOM; token GitHub tidak pernah dikirim ke renderer; single-instance handoff TCP; auto-restart farm cooldown 5 menit bersama.",
      "Fix chat menumpuk saat ganti sesi; fix directif mode tidak terkirim di sesi baru/non-workspace; fix watchdog farm saat runner hang; fix Cek pembaruan invalid json di repo private.",
      "Hardening red-team: path instalasi skill anti-traversal, logs_export sandbox, allowlist settings, backup tanpa github_token, validasi import/restore, socket single-instance dibatasi, URL hop env hanya loopback, redaksi log key-value/token panjang.",
    ],
  },
  {
    version: "0.6.0",
    date: "19 Des 2026",
    changes: [
      "Modul baru Jadwal & Cron (sidebar Pemantauan): daftar scheduled task Windows non-Microsoft (state Running/Ready/Disabled, jadwal + interval, run terakhir + hasil, run berikutnya + countdown, command), tombol Jalankan dengan konfirmasi, auto-refresh 10 detik, dan panel Log cron (membaca ~/.oci/cron.log & ~/.oci/night-apply.log).",
      "Link memori codebase antar sesi/workspace: di dialog Lanjutan workspace pilih project terindeks codebase-memory-mcp; saat sesi pertama kali mengirim pesan, app menyuntikkan synthetic context agar agent bisa membaca index project lain lewat MCP (list_projects/search_graph project=...).",
    ],
  },
  {
    version: "0.5.4",
    date: "19 Des 2026",
    changes: [
      "Fix judul & isi chat tidak mengikuti sesi yang diklik: penerjemah DOM otomatis (i18n) tidak lagi memulihkan teks lama saat teks React berubah/atribut title berubah; state terjemahan kini hanya menyimpan teks yang benar-benar diterjemahkan dan observer nonaktif saat bahasa Indonesia.",
    ],
  },
  {
    version: "0.5.3",
    date: "19 Des 2026",
    changes: [
      "Kelola ruang kerja: dialog baru (ikon gear di samping tombol + ruang kerja) untuk ubah nama/folder dan hapus workspace (dengan konfirmasi; sesi & tugas tidak ikut terhapus).",
      "Sesi bisa dilepas dari ruang kerja / dipasang lagi label workspace lewat menu sesi (disimpan di tabel detached_sessions, ikut backup); tombol X untuk melepas filter ruang kerja di daftar chat.",
      "Watchdog farm global di app: cek tiap 60 detik (runner mati atau INGEST terakhir >10 menit → auto-restart runner dengan cooldown 5 menit + toast), sehingga slot yang hang di security check tidak diam 40+ menit.",
      "Filter ruang kerja tidak lagi otomatis mengunci ke workspace baru saat menambah workspace; dialog Lanjutan tidak lagi reset saat chat streaming (defaults pakai ref).",
    ],
  },
  {
    version: "0.5.2",
    date: "19 Des 2026",
    changes: [
      "i18n ID/EN diperluas ke seluruh UI lewat kamus frasa + terjemahan DOM otomatis (semua halaman, dialog, tombol, label; konten chat/pre/code tidak diterjemahkan).",
      "README: screenshot aplikasi (docs/screenshots/app.png).",
    ],
  },
  {
    version: "0.5.1",
    date: "19 Des 2026",
    changes: [
      "Auto-update untuk repo private: token GitHub (fine-grained PAT / classic) disimpan di SQLite lewat Pengaturan → Pembaruan & GitHub (dimask, tidak dibalikkan ke UI), dipakai Rust untuk fetch latest.json + unduh installer bertanda tangan.",
      "Preset development (Easy/Medium/Expert/Superadvance) di Pengaturan → Default ruang kerja dan dialog Lanjutan workspace: otomatis memilih MCP/skill/plugin sesuai level dan memasang yang belum ada (skill dari skills.sh, MCP via CLI hop: sequential-thinking, memory, code-review, systematic-debugging, webapp-testing, security-audit, dll).",
      "Upload file di Default ruang kerja: skill markdown (SKILL.md) atau JSON definisi MCP/plugin, wajib lolos audit pola berbahaya dulu (perintah hapus, pipe ke shell, eval/process, registry/task, prompt injection, URL http) sebelum diimpor.",
      "Chat: dropdown model bisa di-scroll (max-height + overscroll-contain) dan nama model panjang berjalan (marquee) saat hover.",
      "Sampah chat: konfirmasi sebelum Pulihkan dan Hapus permanen; ikon diperbaiki (ArchiveRestore untuk Sampah).",
      "Ringkasan → Lokasi hop: tombol ikon folder di tiap kartu untuk membuka path di File Explorer.",
      "Cek pembaruan di Tentang kini memakai updater Rust ber-token: unduh, verifikasi signature, pasang, lalu relaunch; fallback cek versi GitHub API ikut pakai token bila ada.",
    ],
  },
  {
    version: "0.5.0",
    date: "19 Des 2026",
    changes: [
      "MCP & plugin per ruang kerja diterapkan nyata: saat workspace dibuat dengan Lanjutan berisi MCP/plugin, app menulis `<workspace>/opencode.json` (merge dari config global, backup `opencode.json.bak-*`, tulis atomik) dan melacak entri yang dikelola.",
      "Auto-update: tauri-plugin-updater + plugin-process, endpoint `latest.json` GitHub Releases, tombol Cek pembaruan kini mengunduh, memasang, dan relaunch otomatis; script `latest.json` + workflow Release menandatangani artifact updater (butuh secret TAURI_SIGNING_PRIVATE_KEY di GitHub).",
      "i18n ID/EN diperluas: navigasi, header & deskripsi halaman, Ringkasan, Tugas, Pemantauan, Ekstensi, Log, dan Pengaturan mengikuti bahasa antarmuka.",
      "Chat: jendela render pesan (120 terakhir) + tombol 'Tampilkan N pesan sebelumnya' untuk riwayat panjang.",
      "Test tambah: parser nested tool calls + compaction (Rust), terjemahan i18n (frontend).",
    ],
  },
  {
    version: "0.4.1",
    date: "19 Des 2026",
    changes: [
      "Form interaktif hop: form dari sesi (string/pilihan, angka, boolean, multiselect) tampil di atas composer dan bisa dijawab langsung (kirim jawaban ke endpoint form reply).",
      "Ekspor JSON sesi format hop (session export) via tombol di header chat; impor sesi JSON lewat tombol Impor sesi di daftar chat (session import).",
    ],
  },
  {
    version: "0.4.0",
    date: "19 Des 2026",
    changes: [
      "Paritas chat CLI: prompt izin hop (Izinkan sekali / Selalu izinkan / Tolak), pemilih model sesi, fork sesi, slash /undo, /fork, /compact; skill ruang kerja otomatis dilampirkan ke prompt.",
      "Blok tool: nested toolCalls (read/shell/fetch/websearch/grep/glob) tampil sebagai baris toolcall dengan target + status; preview output di baris judul; label tool terbaca; tool question tampil sebagai kartu tanya-jawab.",
      "Chat: saat dropdown/menu dibuka di dekat bawah, area chat otomatis scroll agar menu terlihat.",
      "Header: indikator 'N berjalan' untuk proses latar (shell/PTY), antrean tugas, dan sesi chat aktif dengan dialog detail.",
      "Ringkasan: rincian token jadi bar per baris (persen + total, tidak ada ruang kosong), alert setup opencode-hop belum lengkap.",
      "Scrollbar chat/log lebih kontras; tombol muat ulang spin minimal 650ms; kolom kanban lebih ramping; gap kartu konsisten di semua halaman.",
      "Pool Akun: status key aktif dibaca dari kredensial TokenHarbor hop (credential.active), mask unik 14+4 karakter, kartu Kredensial hop.",
      "Pengaturan default ruang kerja bergaya daftar ekstensi (switch per item + tambah manual).",
      "Sampah chat lebih mudah diakses: tombol di header chat dan daftar sesi, plus toast setelah hapus ke Sampah.",
      "Backup: dialog ekspor dengan opsi sertakan chat hop, konfirmasi sebelum impor, backup DB hop otomatis.",
      "i18n dasar ID/EN untuk navigasi lewat Pengaturan, aria-live untuk streaming chat, dukungan prefers-reduced-motion, hemat render log (content-visibility).",
      "Test: parser log frontend + test Rust trash, workshop advanced, backup import generik.",
      "Repo siap publik: GitHub Actions CI & Release, script SHA256SUMS, LICENSE MIT, CONTRIBUTING, template issue/PR, docs/ARCHITECTURE.md & docs/RELEASING.md.",
    ],
  },
  {
    version: "0.3.0",
    date: "19 Des 2026",
    changes: [
      "Sidebar: ikon app tetap ukuran penuh saat sidebar di-collapse.",
      "Ringkasan dirombak: status sistem, KPI token/biaya/tugas, grafik aktivitas 7 hari, ranking ruang kerja, rincian token.",
      "Tombol muat ulang di semua halaman jadi ikon putar (animasi saat loading) lalu konten menampilkan skeleton.",
      "Ruang kerja: bagian Lanjutan untuk MCP/skill/plugin custom + default di Pengaturan; tersimpan per workspace.",
      "Chat: slash /compact memanggil endpoint compaction hop dan pesan compaction tampil.",
      "Chat: drag & drop file ke mana saja di halaman chat (bukan cuma gambar).",
      "Chat: menu titik tiga sesi lebih besar, hover jelas, menu lebih lebar.",
      "Chat: judul menampilkan nama ruang kerja + Sampah chat (pulihkan / hapus permanen).",
      "Tugas: daftar ruang kerja dulu, kanban per workspace, tombol Buka chat dari tugas yang punya sesi.",
      "Pool Akun: masking key menampilkan awalan + akhiran unik sehingga tiap key beda.",
      "Pemantauan: Layanan, Pool Akun, dan Farm digabung jadi satu halaman bertab.",
      "Log: auto-scroll mengikuti baris terbaru, parsing timestamp/level/pesan, filter level, tampilan lebih terbaca.",
      "Pengaturan: layout dirapikan (profil, blok pesan, default ruang kerja, perilaku) + pratinjau sticky.",
      "Backup/ekspor: JSON v2 berisi data app lengkap (todos, workshops, settings, pin, sampah) + chat hop (project, session, message, part); impor memulihkan semuanya dengan backup DB hop otomatis. Backup harian disimpan ke folder data app (7 terakhir).",
    ],
  },
  {
    version: "0.2.0",
    date: "18 Des 2026",
    changes: [
      "Splash auto-bootstrap: menyalakan layanan hop & farm runner otomatis dengan teks status.",
      "Pengaturan persist ke SQLite, ikut backup/restore, plus pratinjau live di sisi kanan.",
      "Sidebar dikelompokkan: Utama, Pemantauan, Sistem (Pool Akun, Log, Ekstensi, Pengaturan).",
      "Chat: pagination pesan lama (cursor), markdown tabel, patch side-by-side ber-highlight, Thinking terbaca, auto-scroll stabil.",
      "Chat: antrean pesan (kirim sekarang/naik/turun/batal), pindah sesi ke ruang kerja, pencarian sesi di Ctrl+K.",
      "Live SSE realtime, indikator berjalan berkedip, daftar proses latar (shell/PTY), lampiran gambar + drag/paste.",
      "Farm: watchdog berbasis INGEST terakhir, auto-restart, mulai ulang manual, log tail; Pool Akun (key masked + guard).",
      "Ekstensi: skills.sh trending + pencarian + pagination + install, MCP connect/disconnect, skill on/off.",
      "Ringkasan: rincian token in/out/cache/total + estimasi biaya; budget per sesi + peringatan konteks.",
      "Tugas: prioritas, auto-run, resume antrean setelah restart; tema terang/gelap, tray, notifikasi, backup/restore.",
      "UI Bahasa Indonesia, modul Log (hop/farm/app), lazy-load modul, error boundary + diagnostik.",
      "Chat: pesan pemadatan konteks (compaction) tampil dengan status + ringkasan.",
      "Ekstensi: form tambah MCP (remote URL / lokal command), on/off plugin config (backup + tulis atomik), audit skills.sh sebelum pasang.",
      "Tentang: tombol Cek pembaruan ke rilis GitHub.",
    ],
  },
  {
    version: "0.1.0",
    date: "18 Des 2026",
    changes: [
      "Rilis awal: scaffold Tauri 2 + React + shadcn/ui, shell/sidebar, Ringkasan, Layanan, Tugas kanban, Chat, Farm, Ekstensi.",
    ],
  },
];
