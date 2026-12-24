# Copies the built fonts and their license from ../degen-mono into fonts/.
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot
$FontRepo = Join-Path (Split-Path -Parent $Root) 'degen-mono'
if (-not (Test-Path "$FontRepo\dist")) { throw "Clone degen-mono next to this folder and run its build.py first." }

foreach ($font in 'DegenMono-Regular', 'DegenSans-Regular', 'DegenSans-Bold') {
    Copy-Item "$FontRepo\dist\$font.woff2" "$Root\fonts\" -Force
    Write-Host "Copied $font.woff2"
}
Copy-Item "$FontRepo\OFL.txt" "$Root\fonts\OFL.txt" -Force
