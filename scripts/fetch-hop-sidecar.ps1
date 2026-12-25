param([string]$Destination = "src-tauri/resources/opencode-hop.exe")
$ErrorActionPreference = "Stop"
$base = "https://github.com/TkgJamuKeliling/opencode-hop/releases/latest/download"
$assetName = "opencode-hop-windows-x64.exe"
$tmp = "$Destination.tmp"
$sums = "$Destination.sha256sums"
New-Item -ItemType Directory -Force (Split-Path -Parent $Destination) | Out-Null
curl.exe -fsSL -o $tmp "$base/$assetName"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
curl.exe -fsSL -o $sums "$base/SHA256SUMS"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
$line = Get-Content $sums | Where-Object { $_ -match ("(^|\s)" + [regex]::Escape($assetName) + "$") } | Select-Object -First 1
if (-not $line) { throw "$assetName not found in SHA256SUMS" }
$expected = ($line -split "\s+")[0].ToLowerInvariant()
$actual = (Get-FileHash $tmp -Algorithm SHA256).Hash.ToLowerInvariant()
if ($expected -ne $actual) { throw "SHA256 mismatch for $assetName" }
Move-Item -Force $tmp $Destination
Remove-Item $sums -Force -ErrorAction SilentlyContinue
