# Sync compiled Degen Mono WOFF2 and SIL OFL license from ../degen-mono
$ErrorActionPreference = 'Stop'

$RepoRoot = Split-Path -Parent $PSScriptRoot
$SourceRoot = Join-Path (Split-Path -Parent $RepoRoot) 'degen-mono'
$SourceFont = Join-Path $SourceRoot 'dist\DegenMono-Regular.woff2'
$SourceOfl  = Join-Path $SourceRoot 'OFL.txt'
$DestDir    = Join-Path $RepoRoot 'fonts'

if (-not (Test-Path $SourceFont)) {
    throw "Compiled font not found at $SourceFont. Run build.py in ../degen-mono first."
}
if (-not (Test-Path $SourceOfl)) {
    throw "OFL license not found at $SourceOfl."
}

New-Item -ItemType Directory -Force -Path $DestDir | Out-Null
Copy-Item -Force $SourceFont (Join-Path $DestDir 'DegenMono-Regular.woff2')
Copy-Item -Force $SourceOfl  (Join-Path $DestDir 'OFL.txt')

$size = (Get-Item (Join-Path $DestDir 'DegenMono-Regular.woff2')).Length
Write-Host "Synced DegenMono-Regular.woff2 ($size bytes) and OFL.txt into $DestDir"
