# Devlog — catatan perubahan internal

Catatan perubahan kecil / bugfix minor yang **belum dirilis**. Tidak tampil di changelog aplikasi.

## Aturan

- Perubahan kecil / bugfix minor: catat di sini. **Jangan bump versi** dan **jangan** tambah entri ke `CHANGELOG.md` / `src/data/changelog.ts`.
- Saat rilis batch (fitur besar, fix kritikal, atau kumpulan perubahan yang layak dirilis): bump versi, tulis satu entri changelog yang rapi (user-facing, dikelompokkan Added / Changed / Fixed), lalu pindahkan ringkasan catatan yang sudah dirilis ke arsip di bawah.
- Versi terakhir yang dirilis publik: **v0.6.0** (19 Des 2026). Semua di bawah ini masih lokal, belum di-push.

## Belum dirilis (setelah v0.6.0)

## v0.7.5 - 20 Des 2026

- Fix Cek pembaruan gagal 'invalid json' di repo private: app sekarang mengambil rilis lewat GitHub API dengan token, mengunduh asset latest.json lewat endpoint API asset (URL github.com/releases/download membalas 404 HTML untuk repo private), mem-parse UTF-8 tanpa BOM, lalu menukar URL installer ke API asset sebelum verifikasi signature + install (restore_update).
- script make-latest-json.ps1 menulis latest.json UTF-8 tanpa BOM dan menerima parameter -InstallerUrl.

## v0.7.4 - 20 Des 2026

- Fix dua instance opencode-todo jalan bersamaan (klik ikon saat window tersembunyi di tray): instance kedua sekarang menghubungi instance pertama lewat handshake TCP lokal (127.0.0.1:49517), instance pertama menampilkan & fokus ke window, lalu instance kedua keluar.
- Auto-restart farm pakai klaim cooldown 5 menit bersama (claimFarmAutoRestart) di bootstrap, watchdog app, dan halaman Farm — tidak ada lagi restart beruntun/berebutan antar instance atau saat boot setelah PC tidur.

## v0.7.3 - 20 Des 2026

- Preset development (Easy–Superadvance) tetap single-select (hanya satu aktif), sedangkan Paket skill (Caveman, Ponytail, Hemat Token, Berpikir Jelas, custom) kini multi-select seperti MCP/skill/plugin — bisa dicentang beberapa sekaligus dan digabung. Workspace advanced menyimpan daftar bundles; skill paket otomatis ikut terkirim ke prompt chat dan MCP/plugin paket ikut ditulis ke opencode.json project. Pengaturan → Default ruang kerja menyimpan defaultBundles; paket custom tetap dibuat di Ekstensi → Paket.

## v0.7.2 - 20 Des 2026

- i18n Inggris diperluas ke seluruh halaman (Chat, Tugas, Pemantauan, Jadwal & Cron, Ekstensi & Paket, Farm, Pool, Layanan, Log, Pengaturan, Tentang): ~240 frasa baru, kamus dipecah per area di src/lib/phrases/en-*.ts, plus pola dinamis (waktu relatif, interval, toast, dialog konfirmasi, nama task/paket/sesi) ikut diterjemahkan; test i18n naik jadi 15.

## v0.7.1 - 20 Des 2026

- Chip skill/MCP/plugin di tab Ekstensi → Paket kini jadi switch on/off dengan status aktif/nonaktif (klik chip untuk aktifkan/nonaktifkan langsung). Pasang paket otomatis mengaktifkan skill yang tadinya nonaktif, connect MCP, dan enable plugin.
- Preset development & Paket skill menampilkan tombol yang sedang aktif (hanya satu aktif, ditandai centang); pilihan tersimpan di Pengaturan → Default ruang kerja.
- Chat tetap ter-mount saat berpindah menu (mis. ke Log): sesi, draft, posisi scroll, dan stream tidak hilang saat kembali ke Chat.

## v0.7.0 - 20 Des 2026

- Modul Ekstensi tab Paket: paket bawaan siap pasang (Caveman, Ponytail, Hemat Token, Audit Aman, Berpikir Jelas) yang otomatis mengunduh skill dari skills.sh dan mendaftarkan MCP yang belum ada, plus pembuat paket custom (skill terinstal, cari skills.sh, MCP, plugin), duplikat, edit, hapus dengan konfirmasi, dan tombol paket di Preset development (Lanjutan workspace & Pengaturan).

## v0.6.1 - 20 Des 2026

- Fix watchdog farm di app tidak pernah jalan saat runner hang: umur ingest terakhir kini fallback ke mtime tjk-pool.txt / file harvest kalau log runner (yang ditimpa tiap restart) belum punya baris INGEST; nilai null dianggap stalled; heartbeat runner yang beku >60 detik juga dihitung stalled.
- Restart runner dari app sekarang memakai taskkill /T sehingga child Chrome yatim ikut mati.
- Helper farm: runner membunuh worker yang tidak menulis output 5 menit (security check macet) lalu retry otomatis; watchdog scheduled task (tiap 5 menit) restart runner kalau pool/harvest/log run tidak bergerak >=15 menit.
