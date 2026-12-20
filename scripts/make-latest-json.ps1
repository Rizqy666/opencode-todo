param(
  [string]$BundleDir = "src-tauri/target/release/bundle",
  [string]$OutFile = "latest.json",
  [string]$InstallerUrl = ""
)
$ErrorActionPreference = "Stop"
$version = (Get-Content "package.json" -Raw | ConvertFrom-Json).version
$tag = "v$version"
$nsisDir = Join-Path $BundleDir "nsis"
$sigFile = Get-ChildItem -Path $nsisDir -Filter "*.exe.sig" -ErrorAction SilentlyContinue | Where-Object { $_.Name -like "*$version*" } | Select-Object -First 1
if (-not $sigFile) {
  $sigFile = Get-ChildItem -Path $nsisDir -Filter "*.nsis.zip.sig" -ErrorAction SilentlyContinue | Where-Object { $_.Name -like "*$version*" } | Select-Object -First 1
}
if (-not $sigFile) {
  throw "File .sig updater tidak ditemukan di $nsisDir (pastikan createUpdaterArtifacts=true dan signing key diset)."
}
$assetName = $sigFile.Name -replace "\.sig$", ""
$assetPath = Join-Path $nsisDir $assetName
if (-not (Test-Path $assetPath)) { throw "Artifact $assetPath tidak ditemukan" }
$signature = (Get-Content $sigFile.FullName -Raw).Trim()
$changelog = Get-Content "CHANGELOG.md" -Raw -Encoding UTF8
$start = $changelog.IndexOf("## $tag")
if ($start -ge 0) {
  $rest = $changelog.Substring($start + 3)
  $next = $rest.IndexOf("## v")
  $notes = if ($next -ge 0) { $rest.Substring(0, $next).Trim() } else { $rest.Trim() }
} else {
  $notes = "Rilis $tag"
}
$latest = @{
  version = $version
  notes = $notes
  pub_date = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
  platforms = @{
    "windows-x86_64" = @{
      signature = $signature
      url = if ($InstallerUrl) { $InstallerUrl } else { "https://github.com/Rizqy666/opencode-todo/releases/download/$tag/$assetName" }
    }
  }
}
$json = $latest | ConvertTo-Json -Depth 6
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllText((Join-Path (Get-Location) $OutFile), $json, $utf8NoBom)
Write-Host "latest.json ditulis: versi $version, asset $assetName"
