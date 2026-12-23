param([string]$Destination = "src-tauri/resources/opencode-hop.exe")
$ErrorActionPreference = "Stop"
if (-not $env:HOP_TOKEN) { throw "HOP_TOKEN is not set" }
$headers = @{ Authorization = "Bearer $env:HOP_TOKEN"; Accept = "application/vnd.github+json"; "User-Agent" = "opencode-todo" }
$release = Invoke-RestMethod -Uri "https://api.github.com/repos/Rizqy666/opencode-hop/releases/latest" -Headers $headers
$asset = $release.assets | Where-Object { $_.name -eq "opencode-hop.exe" } | Select-Object -First 1
if (-not $asset) { throw "opencode-hop.exe asset not found" }
New-Item -ItemType Directory -Force (Split-Path -Parent $Destination) | Out-Null
curl.exe -fsSL -H "Authorization: Bearer $env:HOP_TOKEN" -H "Accept: application/octet-stream" -o $Destination $asset.url
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
