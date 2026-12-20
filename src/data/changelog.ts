export type ChangelogEntry = { version: string; date: string; changes: string[] };

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "0.7.5",
    date: "20 Des 2026",
    changes: [
      "Fix Cek pembaruan gagal 'invalid json' di repo private: app sekarang mengambil rilis lewat GitHub API dengan token, mengunduh asset latest.json lewat endpoint API asset (URL github.com/releases/download membalas 404 HTML untuk repo private), mem-parse UTF-8 tanpa BOM, lalu menukar URL installer ke API asset sebelum verifikasi signature + install (restore_update).",
      "script make-latest-json.ps1 menulis latest.json UTF-8 tanpa BOM dan menerima parameter -InstallerUrl.",
    ],
  },
  {
    version: "0.7.4",
    date: "20 Des 2026",
    changes: [
      "Fix dua instance opencode-todo jalan bersamaan (klik ikon saat window tersembunyi di tray): instance kedua sekarang menghubungi instance pertama lewat handshake TCP lokal (127.0.0.1:49517), instance pertama menampilkan & fokus ke window, lalu instance kedua keluar.",
      "Auto-restart farm pakai klaim cooldown 5 menit bersama (claimFarmAutoRestart) di bootstrap, watchdog app, dan halaman Farm — tidak ada lagi restart beruntun/berebutan antar instance atau saat boot setelah PC tidur.",
    ],
  },
  {
    version: "0.7.3",
    date: "20 Des 2026",
    changes: [
      "Preset development (Easy–Superadvance) tetap single-select (hanya satu aktif), sedangkan Paket skill (Caveman, Ponytail, Hemat Token, Berpikir Jelas, custom) kini multi-select seperti MCP/skill/plugin — bisa dicentang beberapa sekaligus dan digabung. Workspace advanced menyimpan daftar bundles; skill paket otomatis ikut terkirim ke prompt chat dan MCP/plugin paket ikut ditulis ke opencode.json project. Pengaturan → Default ruang kerja menyimpan defaultBundles; paket custom tetap dibuat di Ekstensi → Paket.",
    ],
  },
  {
    version: "0.7.2",
    date: "20 Des 2026",
    changes: [
      "i18n Inggris diperluas ke seluruh halaman (Chat, Tugas, Pemantauan, Jadwal & Cron, Ekstensi & Paket, Farm, Pool, Layanan, Log, Pengaturan, Tentang): ~240 frasa baru, kamus dipecah per area di src/lib/phrases/en-*.ts, plus pola dinamis (waktu relatif, interval, toast, dialog konfirmasi, nama task/paket/sesi) ikut diterjemahkan; test i18n naik jadi 15.",
    ],
  },
  {
    version: "0.7.1",
    date: "20 Des 2026",
    changes: [
      "Chip skill/MCP/plugin di tab Ekstensi → Paket kini jadi switch on/off dengan status aktif/nonaktif (klik chip untuk aktifkan/nonaktifkan langsung). Pasang paket otomatis mengaktifkan skill yang tadinya nonaktif, connect MCP, dan enable plugin.",
      "Preset development & Paket skill menampilkan tombol yang sedang aktif (hanya satu aktif, ditandai centang); pilihan tersimpan di Pengaturan → Default ruang kerja.",
      "Chat tetap ter-mount saat berpindah menu (mis. ke Log): sesi, draft, posisi scroll, dan stream tidak hilang saat kembali ke Chat.",
    ],
  },
  {
    version: "0.7.0",
    date: "20 Des 2026",
    changes: [
      "Modul Ekstensi tab Paket: paket bawaan siap pasang (Caveman, Ponytail, Hemat Token, Audit Aman, Berpikir Jelas) yang otomatis mengunduh skill dari skills.sh dan mendaftarkan MCP yang belum ada, plus pembuat paket custom (skill terinstal, cari skills.sh, MCP, plugin), duplikat, edit, hapus dengan konfirmasi, dan tombol paket di Preset development (Lanjutan workspace & Pengaturan).",
    ],
  },
  {
    version: "0.6.1",
    date: "20 Des 2026",
    changes: [
      "Fix watchdog farm di app tidak pernah jalan saat runner hang: umur ingest terakhir kini fallback ke mtime tjk-pool.txt / file harvest kalau log runner (yang ditimpa tiap restart) belum punya baris INGEST; nilai null dianggap stalled; heartbeat runner yang beku >60 detik juga dihitung stalled.",
      "Restart runner dari app sekarang memakai taskkill /T sehingga child Chrome yatim ikut mati.",
      "Helper farm: runner membunuh worker yang tidak menulis output 5 menit (security check macet) lalu retry otomatis; watchdog scheduled task (tiap 5 menit) restart runner kalau pool/harvest/log run tidak bergerak >=15 menit.",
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
