export type ChangelogEntry = { version: string; date: string; changes: string[] };

export const CHANGELOG: ChangelogEntry[] = [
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
