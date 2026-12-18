# Changelog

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
