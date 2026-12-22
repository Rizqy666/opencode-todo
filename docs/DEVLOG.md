# Devlog — catatan perubahan internal

Catatan perubahan kecil / bugfix minor yang **belum dirilis**. Tidak tampil di changelog aplikasi.

## Aturan

- Perubahan kecil / bugfix minor: catat di sini. **Jangan bump versi** dan **jangan** tambah entri ke `CHANGELOG.md` / `src/data/changelog.ts`.
- Saat rilis batch (fitur besar, fix kritikal, atau kumpulan perubahan yang layak dirilis): bump versi, tulis satu entri changelog yang rapi (user-facing, dikelompokkan Added / Changed / Fixed), lalu pindahkan ringkasan catatan yang sudah dirilis ke arsip di bawah.
- Versi terakhir yang dirilis publik: **v0.9.1** (20 Des 2026).

## Belum dirilis (setelah v0.9.1)

- Gretong: modul Rust `modules/gretong` (`gretong_status`, `gretong_start`, `gretong_stop`, `gretong_doctor`, `gretong_models`) membungkus CLI `%LOCALAPPDATA%\Programs\gretong\gretong.exe`; halaman **Gretong** (endpoint `http://127.0.0.1:20218/v1`, model `@grt/*`, status/doctor, mulai/stop farm) dan **Farm TH** jadi modul sidebar sendiri (tab Farm di Pemantauan dihapus). Mutual exclusion: `gretong_start` menjeda Farm TH dulu; melanjutkan Farm TH (`farm_set_paused(false)`) menghentikan Gretong dulu. Gretong v1.0.2 terpasang di mesin ini + 4 exit route WARP (`~/.gretong/proxies.txt`).
- Estimasi biaya DeepSeek: modul `src/lib/pricing.ts` (tarif per 1M token: cache hit/miss/output, peak/off-peak 00:30–08:30 UTC+8; v4.1-flash kolom 1, v4-flash kolom 2; suffix `:free`/`@grt/` dinormalisasi) + tes; toolbar chat menampilkan total biaya sesi + tooltip rincian, Overview/WorkspaceRank dan Statistik model memakai estimasi ini (bukan `cost` hop yang 0).
- Chat edit/replay: tombol **Edit** di pesan user membuka editor inline lalu revert ke pesan itu + kirim ulang teks baru; tombol **Ulangi** di jawaban agent revert ke pertanyaan user sebelumnya lalu kirim ulang, jadi konteks tidak bercabang (hook `useChatEditActions`, disabled saat sesi berjalan).
- Chat model context: picker model menampilkan token context per model dari `/api/model` (real-time), toolbar memakai limit model yang sedang dipilih (bukan limit sesi lama), dan `chatContextUsage` di-refresh setelah ganti model/fallback; `DEFAULT_SETTINGS.defaultModel` dikosongkan dan default lama `tokenharbor/deepseek-v4.1-flash:free` dimigrasikan ke kosong supaya tidak hardcode TH. Preview pengaturan memakai model default yang dipilih.
- Gretong ringkasan akun: command `gretong_accounts` membaca `slots.json` + `catalog.json` (slot dimask, status aktif = dipakai model, nonaktif = idle) plus ukuran/umur `pool.enc`; kartu **Ringkasan akun Gretong** menampilkan angka total slot/key, aktif, nonaktif, dan model per slot.
- Gretong log realtime: command `gretong_logs` membaca tail `~/.gretong/logs/serve.out` + `diag-*.log` terbaru (maks 512 KB, 240 baris, email/token diredaksi), kartu **Log realtime** di halaman Gretong poll tiap 2 dtk dengan tombol jeda/lanjut; port & API URL kini dibaca dari `~/.gretong/store/config.json` (fallback 20218), bukan hardcode.
- Diff per baris: komponen `DiffView` + parser `lib/diff.ts` (`parseUnifiedDiff`, `diffStats`) menampilkan nomor baris lama/baru, tanda `+`/`-` berwarna (hijau/merah), hunk biru, header file, dan ringkasan `+N -M`; dipakai di kartu diff Git, dialog Perubahan chat, dan trace Perubahan.
- Farm pause: status `FarmStatus.paused` dari tugas terjadwal `opencode-hop-farm-runner` (disabled = dijeda); command `farm_set_paused` (modul Rust `farm/control.rs`) menonaktifkan/mengaktifkan task + menghentikan runner/worker (taskkill tree) atau menjalankan task lagi; tombol **Jeda farm / Lanjutkan farm** di kartu Runner (dengan konfirmasi) + badge `dijeda`; auto-restart & notifikasi stagnan di-skip saat dijeda; `isFarmStalled` mengembalikan false saat paused + tes. Farm di mesin ini dijeda 22 Des 2026 karena TokenHarbor menolak email throwaway.

## v0.9.1 - 20 Des 2026

- Auto-ringkas konteks: setting `autoCompactPercent` (default 70, 0 = nonaktif) + helper `autoCompact.ts` dan tesnya; `useChatLiveEffects` memanggil `chatCompact` otomatis saat sesi aktif idle dan konteks melewati ambang, jeda minimal 10 poin per sesi; input di Pengaturan → Perilaku.
- Rotasi key: modul Rust `pool/auto_rotate.rs` (`pool_auto_rotate`, `pool_set_auto_rotate`) baca/ubah tugas terjadwal `opencode-hop-guard` via `schtasks` arg array + timeout; saklar rotasi otomatis & tombol Rotasi manual di `RotationCard`; menu chat `RotasiKeyDialog` + `useRotateKey` (konfirmasi, `poolForceRotate`).
- Indikator chat: `contextFormat.ts` (format token `292.7K/1M 29%`) dipakai `ChatToolbar`; `backgroundTools.ts` mengklasifikasi tool berjalan (script/shell) dan pill latar menampilkan `↓ N script · N shell · N sesi`; `lastAssistantSummary` dipindah ke `chatUtils.ts`.
- Responsive fixes layar kecil: scroll horizontal chat dihilangkan (TraceDescription kini shrink/truncate, Composer/textarea min-w-0), PageHeader action wrap & boleh shrink (fix halaman Tugas & Log), App shell padding p-3 di mobile + overflow-x-hidden + judul modul truncate, DefaultPicker min-w-0/input flex-1, tabel Statistik model sembunyikan kolom token/cache di mobile, dan Split view/pane artefak di layar <lg tampil penuh (panel utama disembunyikan, tutup pane untuk kembali); lebar modal sesi dibatasi 88vw; dialog Berkas workspace stack vertikal (daftar file di atas, editor di bawah) dan form Hooks wrap di mobile.

## v0.9.0 - 20 Des 2026

### Catatan fitur utama (setelah v0.8.0)

- Chat baru: pemilih **model** ditambahkan di toolbar composer (sebelum sesi dibuat); default model di Pengaturan `defaultModel` = `tokenharbor/deepseek-v4.1-flash:free`, diterapkan otomatis ke sesi baru (chat baru maupun lewat dialog ruang kerja) dan bisa diganti sebelum kirim.
- Multi-model: pemilih **variant / reasoning effort** di picker model (chat baru & header chat, nilai `variants` dari `/api/model`); **fallback chain** (`fallbackModels`, dipisah koma) dipakai berurutan saat `chat_send` gagal karena limit/quota/HTTP 429/5xx/timeout; dialog **Bandingkan model** (2–3 model, prompt sama, jawaban berdampingan, polling status); kartu **Statistik model** di Pengaturan (sesi, token in/out/cache, biaya per model dari DB hop read-only).
- Budget guard: budget per sesi kini **menghentikan sesi** (interrupt) + notifikasi saat biaya melewati batas; tambah **budget harian** (`budget.dailyUsd`, disinkronkan ke SQLite): kirim chat ditolak + notifikasi + sesi berjalan dihentikan, dan runner todo menjeda antrean + event `todo:budget`.
- Panel **Git** baru (modul `git`): status working tree per ruang kerja, diff per file (staged/working), stage/unstage (satuan/semua), commit, restore file ke HEAD dengan konfirmasi; path divalidasi relatif di dalam workspace (`core/safe_path.rs`).
- **Full-text search chat**: cari kata (≥2 karakter) di isi pesan user/assistant lintas sesi dari DB hop read-only; hasil tampil di sidebar chat, klik membuka sesi.
- **Terminal workspace** (dialog): jalankan program langsung dengan arg array tanpa shell (operator `| & > < ;` ditolak), timeout 120 dtk, output redacted; **Berkas workspace**: file explorer + editor teks (baca/tulis atomik, path dibatasi di dalam workspace, skip folder besar).
- **Pratinjau artefak**: panel samping merender blok kode `html`/`svg`/`markdown` dari jawaban terakhir (iframe sandbox untuk html/svg, Markdown untuk md) + toggle kode.
- **Memori workspace**: dialog edit `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.opencode/memory.md`; tombol tambah ringkasan sesi; setting `autoMemory` append ringkasan otomatis setelah balasan agent selesai.
- **Prompt library** (tabel `prompts` di DB app, ikut backup/restore) + sisip ke composer; tombol **Jadikan todo** dari jawaban assistant terakhir di chat; tombol **Simpan chat .md** ke folder ekspor app.
- **Hooks workspace** (pre/post ala app-side): simpan perintah per ruang kerja di setting `workspace_hooks`; trigger `turn_end` dijalankan otomatis setelah giliran agent selesai, `manual` lewat dialog; dijalankan dengan `workspace_exec` (tanpa shell).
- **Split view** dua sesi berdampingan (pilih sesi kedua, composer sendiri).
- **Tangkap layar + OCR** (PowerShell `System.Windows.Forms`/`Windows.Media.Ocr`) dan **input suara** (Windows Speech Recognition) di composer; hasil OCR/voice masuk ke teks/lampiran.
- **Split view, tray & shortcut**: menu tray ditambah "Tambah todo cepat", "Buka chat", submenu **Sesi terbaru** (5 sesi terakhir dari DB hop); hotkey global Ctrl+Alt+T (todo cepat) dan Ctrl+Alt+Space (chat) via `user32 RegisterHotKey` (tanpa dependency baru).
- **Auto-title** sesi generik ("New session"/"Chat baru"/"Lampiran") dari pesan user pertama; **preset izin tool** per ruang kerja (`WorkshopAdvanced.permissionPreset`: tanya / izin edit file otomatis / izin semua) dengan auto-reply permission di chat.
- Sinkronisasi chat ↔ kanban tugas: runner todo kini emit `todo:changed` saat mengambil tugas (status langsung Berjalan), menautkan `session_id` lebih awal dari output streaming (tombol "Buka chat" langsung aktif), dan chat me-refresh daftar sesi/active saat event `todo:changed` atau window focus; "Jadikan todo" di chat langsung menyalakan antrean (`todoQueueStart` + `queueActive`), `useTodoAutoRunner` di App otomatis menjalankan tugas pending selama user tidak menekan Pause (`opencode-todo.todo.autoPaused`), indikator `TodoQueueIndicator` tampil di header chat & empty state, dan membuka sesi dari todo kini me-refresh daftar sesi.
- Indikator proses latar di chat: komponen `BackgroundProcessIndicator` (ikon terminal + titik pulse kuning + jumlah) muncul di header chat dan empty state selama ada shell/PTY berjalan di hop (poll `background_processes` tiap 2 detik), terpisah dari badge `running` sesi; klik membuka dialog Proses latar. Hitungan di menu ⋯ ikut menjumlahkan proses latar.
- Hilangkan pemilih model ganda: picker model/effort sekarang hanya di toolbar composer (konsisten untuk chat baru & sesi aktif); header chat dirapikan (model + tombol memori dihapus, aksi ekspor markdown/JSON digabung ke satu menu unduh).
- Redesign toolbar composer chat: model + variant/effort digabung jadi satu pill dropdown (`ModelSelect`, `side` bisa atas/bawah), agent & mode Kalem/Brutal dibuat pill lebih ringkas, indikator branch + konteks jadi teks mono kecil (persen + titik status), semua aksi sekunder (antrean, diff, proses latar, lanjutan, bandingkan model, prompt library, terminal, berkas, memori, hooks) dipindah ke satu menu "⋯" (`ChatMoreMenu`), dan tombol lampirkan/tangkapan layar/input suara digabung jadi satu menu lampiran (`ComposerTools`).
- Refactor: `chat/view.tsx` → `ChatActivePanel.tsx`, `useChatAutomation.ts`, `useChatModelActions` (`chatModelRouting.ts`), `ChatWorkspaceDialogs.tsx`, komponen dialog terpisah; settings → `BehaviorSettingsCard.tsx`, `ModelStatsCard.tsx`; git → `GitChangesCard.tsx`, `GitCommitDiffCard.tsx`; `lib.rs` → `core/hotkeys.rs`, `core/recent.rs`; runner budget → `core/cost.rs`.

## v0.8.0 - 20 Des 2026

### Catatan fitur utama (setelah v0.7.5)

- Mode agen **Kalem / Brutal** (red team): switch di toolbar Composer, badge RED TEAM di header chat, konfirmasi saat pindah ke Brutal; state per ruang kerja (`WorkshopAdvanced.mode`) + override per sesi tanpa ruang kerja + default `defaultMode` di Pengaturan. Saat mode berubah, app mengirim `chat_synthetic` direktif mode dan menyertakan skill `red-team`; balik ke Kalem mengirim direktif pembalik.
- Paket bawaan **Red Team** + skill bawaan `red-team/SKILL.md` (ditulis langsung tanpa jaringan lewat source `builtin` pada `extensions_apply_bundle`).
- Ekstensi: tab **Agent** dan **Command** (scan `agents/agent` + `commands/command`, on/off pindah ke folder nonaktif, parsing frontmatter description/mode); restart service kini di-debounce — toggle tidak lagi memunculkan dialog tiap klik, diganti tombol "Restart layanan (N)" + satu dialog konfirmasi.
- Pemantauan → Pool: kartu **Rotasi key** (riwayat `guard-last-result.json`, label dimask) + tombol **Force rotate** (`rotate_now.py`, konfirmasi, timeout 90 dtk).
- Pengaturan: input **Timeout tugas (menit)** (1–600, default 30) disinkronkan ke setting `todo.timeoutMinutes`; switch **Mode agen default** di kartu Default ruang kerja.
- Log: tombol **Salin** dan **Ekspor** (dialog Simpan + command `logs_export`, konten redacted, cap 8 MB).
- Chat: draft tersimpan per sesi di localStorage (`opencode-todo.chat.draft.<sesi>`, dibersihkan setelah kirim).
- Tombol **Restart aplikasi** di sidebar footer + command palette (relaunch plugin-process).
- i18n EN: label "English (beta)" → "English", deskripsi bahasa diperbarui; notifikasi OS diterjemahkan lewat `translateText`; prompt memori codebase ikut bahasa UI; frasa baru untuk mode, rotasi, agent/command, timeout, log, dialog, serta pola error Composer/FormCard dan toast.
- Refactor ukuran file: `src/lib/invoke.ts` dipecah ke `src/lib/invoke/{app,chat,extensions,farm,pool,todo,workshop}.ts` (re-export); `modules/chat/service.rs` dipecah ke `service/{prompt,inbox_ops,permissions,catalog,session_ops}.rs`; `MessageThread.tsx` dipecah ke `MessageTextParts`, `MessageToolRow`, `MessageToolBlock`, `MessagePatchParts`, `MessageBodyParts`, `MessageGroupItem`, `DiffTraceItem`, `useThreadScroll`; `chat/view.tsx` dipecah ke hook (`useChatState`, `useChatDataEffects`, `useChatLiveEffects`, `useChatSendActions`, `useChatMiscActions`, `useChatWorkspaceActions`) + komponen (`ChatHeader`, `ChatEmptyState`, `ChatPermissions`, `ChatDialogs`) + `chatUtils`.
- Hardening temuan red-team (F-01..F-08): path instalasi skill dibatasi ke relatif aman + canonicalize di dalam folder skill (tolak drive-prefix Windows/prefix/root/\`..\`); `logs_export` hanya menulis ke `<app_data_dir>/exports/<nama-aman>` (tidak lagi menerima path bebas dari renderer); `settings_get/set` pakai allowlist key (blok `github_token`), backup mengecualikan `github_token` dan restore memakai allowlist key + validasi `project_dir`/`status` todo + versi backup; audit impor skill/config menambah pola berisiko (PowerShell, certutil, mshta, dll) dan whitelist executable MCP (`npx/node/python/uvx/uv/bun/bunx/deno`); socket single-instance membatasi `read_line` 64 byte + timeout; URL service hop dari env hanya diterima jika loopback http/https; redaksi log menangani pola key-value (`password`, `token`, `apiKey`, `Authorization`) dan token panjang.
- Fix mode Kalem/Brutal tidak mengirim directif untuk sesi baru/non-workspace: key signature injeksi dipisah dari key state mode (`sessionModeKey` vs `sessionModeSentKey`). Bukti nyata di DB hop: sesi tes Brutal punya baris `synthetic` "Mode pengujian keamanan BRUTAL..." + user `skills:["red-team"]` + balasan assistant selesai; setelah switch ke Kalem ada baris `synthetic` "Mode KALEM aktif..." + `skills:[]` + balasan assistant selesai.
- Fix chat menumpuk saat ganti sesi: root `MessageThread` tidak lagi memakai `key={activeId}` sehingga React memakai ulang satu DOM thread (sebelumnya tiap ganti sesi meninggalkan DOM thread lama di bawah header dan ikut terlihat bertumpuk). Terverifikasi lewat CDP: jumlah thread di section tetap 1 setelah pindah sesi.
- Docs: `SCHEMA.md`, `ARCHITECTURE.md`, `README.md` diperbarui; tambah `STATUS.md`.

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