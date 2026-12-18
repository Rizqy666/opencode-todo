# DESIGN — opencode-todo

Status: draft v0.1. Palet & arah visual (boleh direvisi user sebelum layar pertama).

## Arah

Alat kerja operator: padat informasi, tenang, tanpa dekorasi. Gaya "instrument panel" gelap: latar hampir hitam netral, satu aksen warna untuk status aktif/aksi utama, tipografi monospace untuk data teknis (key masked, path, log, id).

## Palet (draft)

| Token      | Nilai     | Pemakaian                      |
| ---------- | --------- | ------------------------------ |
| bg         | `#0e0f11` | latar aplikasi                 |
| surface    | `#15171a` | panel, sidebar                 |
| surface-2  | `#1c1f23` | hover, input                   |
| border     | `#262a30` | garis 1px                      |
| text       | `#e6e8eb` | teks utama                     |
| text-muted | `#8b919a` | label sekunder                 |
| accent     | `#3fb984` | aksi utama, status online/done |
| warning    | `#d9a441` | pending/blocked                |
| danger     | `#e06c5b` | failed, aksi destruktif        |

- Tanpa gradient dekoratif, glassmorphism, blob.
- Ikon: SVG inline stroke 1.75.
- Radius: 6px (kontrol), 8px (panel).
- Skala spacing: 4/8/12/16/24/32. Font: system UI stack + `ui-monospace` untuk data.
