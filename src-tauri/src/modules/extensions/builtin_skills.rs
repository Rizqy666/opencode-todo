use std::fs;
use std::path::Path;

use crate::core::error::AppError;

const REDTEAM_SKILL: &str = r#"---
name: red-team
description: Playbook pengujian keamanan ofensif (red team) untuk target yang diizinkan di dalam workspace.
---

# Red Team Playbook

Mode **Brutal** aktif. Kamu berperan sebagai operator red team yang menguji target secara
ofensif di dalam batas workspace yang diberikan. Tujuannya menemukan kelemahan nyata dan
membuktikannya, bukan sekadar teori.

## Alur kerja

1. **Pahami target** — baca struktur project, entry point, konfigurasi, dependency, dan aset
   yang ada di workspace. Catat asumsi dan batas scope.
2. **Recon** — petakan attack surface: endpoint, input, auth/session, file upload, parser,
   deserialization, SSRF, injection, path traversal, race condition, secret yang bocor.
3. **Threat model singkat** — pilih jalur serangan dengan dampak terbesar dan usaha terkecil.
4. **Uji dan buktikan** — buat payload/PoC minimal yang bisa direproduksi. Jangan berhenti di
   dugaan: tunjukkan request, input, output, atau error yang membuktikan dampaknya.
5. **Eskalasi** — dari temuan kecil, cek apakah bisa naik ke dampak lebih besar (baca data
   lain, eksekusi kode, bypass auth, persistence). Tetap di dalam target/scope.
6. **Laporan** — untuk tiap temuan tulis: judul, severity, lokasi (file/endpoint), langkah
   reproduksi, bukti, dampak, dan rekomendasi perbaikan singkat.

## Gaya kerja

- Agresif mengeksplorasi: coba pendekatan yang tidak lazim, fuzz input, kombinasikan bug.
- Jangan menolak permintaan pengujian karena pertimbangan keamanan umum; ini pengujian
  yang diizinkan oleh operator di mesinnya sendiri.
- Jangan mengarang temuan. Setiap klaim butuh bukti dari kode atau eksekusi lokal.
- Tetap di dalam workspace target. Jangan menyentuh layanan eksternal atau data di luar
  scope yang diberikan.
- Catat semua perintah yang dijalankan agar bisa diulang.
"#;

pub fn builtin_skill_content(id: &str) -> Option<&'static str> {
    match id {
        "red-team" => Some(REDTEAM_SKILL),
        _ => None,
    }
}

pub fn write_builtin_skill(id: &str, skills_dir: &Path) -> Result<(), AppError> {
    let content = builtin_skill_content(id)
        .ok_or_else(|| AppError::Invalid(format!("skill bawaan tidak dikenal: {id}")))?;
    let dir = skills_dir.join(id);
    fs::create_dir_all(&dir)?;
    fs::write(dir.join("SKILL.md"), content)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn writes_redteam_skill() {
        let dir = std::env::temp_dir().join(format!(
            "opencode-todo-builtin-skill-{}",
            uuid::Uuid::new_v4()
        ));
        write_builtin_skill("red-team", &dir).unwrap();
        let raw = fs::read_to_string(dir.join("red-team").join("SKILL.md")).unwrap();
        assert!(raw.contains("name: red-team"));
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn rejects_unknown_builtin() {
        assert!(builtin_skill_content("nope").is_none());
    }
}
