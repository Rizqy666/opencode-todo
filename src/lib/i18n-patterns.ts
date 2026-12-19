const PATTERNS: Array<[RegExp, string]> = [
  [new RegExp("^(\\d+) dtk lalu$"), "$1 s ago"],
  [new RegExp("^(\\d+) mnt lalu$"), "$1 min ago"],
  [new RegExp("^(\\d+) jam lalu$"), "$1 h ago"],
  [new RegExp("^tiap (\\d+) dtk$"), "every $1 s"],
  [new RegExp("^tiap (\\d+) mnt$"), "every $1 min"],
  [new RegExp("^(\\d+) dtk lagi$"), "$1 s left"],
  [new RegExp("^(\\d+) mnt lagi$"), "$1 min left"],
  [new RegExp("^(\\d+) jam (\\d+) mnt lagi$"), "$1 h $2 min left"],
  [new RegExp("^(\\d+) jam lagi$"), "$1 h left"],
  [new RegExp("^(\\d+) hari lagi$"), "$1 days left"],
  [new RegExp("^(\\d+) jam$"), "$1 h"],
  [new RegExp("^gagal \\((0x[0-9a-fA-F]+)\\)$"), "failed ($1)"],
  [new RegExp("^(\\d+) aktif$"), "$1 online"],
  [new RegExp("^(\\d+) sesi dalam 7 hari$"), "$1 sessions in 7 days"],
  [
    new RegExp("^(\\d+) antre · (\\d+) jalan · (\\d+) selesai$"),
    "$1 queued · $2 running · $3 done",
  ],
  [new RegExp("^(\\d+)% selesai$"), "$1% done"],
  [new RegExp("^Buka (.+) di File Explorer$"), "Open $1 in File Explorer"],
  [new RegExp("^Pilih file (.+)$"), "Pick $1 file"],
  [new RegExp("^Paket (.+) diterapkan$"), "Pack $1 applied"],
  [new RegExp("^Paket (.+) dihapus$"), "Pack $1 deleted"],
  [new RegExp("^Preset (.+) diterapkan$"), "Preset $1 applied"],
  [
    new RegExp('^Paket "(.+)" akan dihapus\\. Skill yang sudah terpasang tidak ikut terhapus\\.$'),
    'Pack "$1" will be deleted. Installed skills are not removed.',
  ],
  [
    new RegExp(
      '^Hapus ruang kerja "(.+)"\\? Sesi dan tugas di folder itu tidak dihapus, hanya tidak lagi terkelompok ke workspace ini\\.$',
    ),
    'Delete workspace "$1"? Sessions and tasks in that folder are not deleted, they are just no longer grouped under this workspace.',
  ],
  [
    new RegExp('^Hapus permanen sesi "(.+)" dari hop\\? Tidak bisa dipulihkan lagi\\.$'),
    'Permanently delete session "$1" from hop? This cannot be undone.',
  ],
  [
    new RegExp('^Pindahkan sesi "(.+)" ke Sampah\\? Bisa dipulihkan kapan saja\\.$'),
    'Move session "$1" to Trash? It can be restored anytime.',
  ],
  [
    new RegExp('^Pulihkan sesi "(.+)" dari Sampah\\? Sesi akan muncul lagi di daftar chat\\.$'),
    'Restore session "$1" from Trash? It will reappear in the chat list.',
  ],
  [
    new RegExp(
      '^Jalankan task "(.+)" sekarang\\? Task akan berjalan di latar Windows Task Scheduler\\.$',
    ),
    'Run task "$1" now? The task will run in the background via Windows Task Scheduler.',
  ],
  [new RegExp("^(\\d+) berjalan$"), "$1 running"],
  [new RegExp("^(\\d+) tersimpan$"), "$1 saved"],
  [new RegExp("^(\\d+) key$"), "$1 keys"],
  [new RegExp("^Key (.+) aktif$"), "Key $1 active"],
  [new RegExp("^Buka (.+)$"), "Open $1"],
  [new RegExp("^(\\d+) paket$"), "$1 packs"],
  [new RegExp("^(\\d+) skill, (\\d+) MCP ditambahkan\\.$"), "$1 skills, $2 MCP added."],
  [
    new RegExp("^(\\d+) skill, (\\d+) MCP, (\\d+) plugin siap dipilih\\.$"),
    "$1 skills, $2 MCP, $3 plugins ready to pick.",
  ],
  [
    new RegExp("^(\\d+) MCP, (\\d+) skill, (\\d+) plugin dipilih\\.$"),
    "$1 MCP, $2 skills, $3 plugins selected.",
  ],
];

export function translatePattern(text: string): string | null {
  for (const [pattern, replacement] of PATTERNS) {
    if (pattern.test(text)) return text.replace(pattern, replacement);
  }
  return null;
}
