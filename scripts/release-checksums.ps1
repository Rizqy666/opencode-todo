param(
  [string]$BundleDir = "src-tauri/target/release/bundle",
  [string]$OutFile = "SHA256SUMS.txt"
)
$ErrorActionPreference = "Stop"
$files = Get-ChildItem -Path $BundleDir -Recurse -Include *.exe, *.msi |
  Where-Object { $_.FullName -match "[\\/](nsis|msi)[\\/]" } |
  Sort-Object Name
if ($files.Count -eq 0) {
  throw "Tidak ada artifact installer di $BundleDir"
}
$lines = foreach ($file in $files) {
  $hash = (Get-FileHash -Path $file.FullName -Algorithm SHA256).Hash.ToLower()
  "$hash  $($file.Name)"
}
Set-Content -Path $OutFile -Value $lines -Encoding ASCII
Write-Host "Checksum ditulis ke $OutFile ($($files.Count) file)"
