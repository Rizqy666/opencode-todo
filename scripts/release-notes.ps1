param(
    [Parameter(Mandatory = $true)][string]$Tag,
    [string]$ChangelogPath = "CHANGELOG.md",
    [string]$OutputPath = "release-notes.md",
    [string]$PreviousTag = ""
)
$ErrorActionPreference = "Stop"
$version = $Tag.TrimStart("v")
$lines = Get-Content -LiteralPath $ChangelogPath
$headingPattern = "^##\s+v?" + [regex]::Escape($version) + "(\s|$)"
$start = -1
for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match $headingPattern) { $start = $i; break }
}
if ($start -lt 0) { throw "Changelog section for $Tag not found in $ChangelogPath" }
$end = $lines.Count
for ($i = $start + 1; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match "^##\s+") { $end = $i; break }
}
$notes = ($lines[$start..($end - 1)] -join "`n").Trim()
if ($PreviousTag) {
    $repo = if ($env:GITHUB_REPOSITORY) { $env:GITHUB_REPOSITORY } else { "Rizqy666/opencode-todo" }
    $notes += "`n`n**Full Changelog**: https://github.com/$repo/compare/$PreviousTag...$Tag"
}
Set-Content -LiteralPath $OutputPath -Value $notes -Encoding utf8
