# Installs the Makimood Looks window for the current user (no admin needed).
# Links %APPDATA%\Adobe\CEP\extensions\MoodboxLooks to the built dist folder (run "npm run build" first)
# and enables unsigned CEP extensions.
$ErrorActionPreference = "Stop"

$dist = Join-Path $PSScriptRoot "dist"
if (-not (Test-Path (Join-Path $dist "index.html"))) { throw "dist not built - run 'npm run build' first." }

$extDir = Join-Path $env:APPDATA "Adobe\CEP\extensions"
$target = Join-Path $extDir "MakimoodLooks"
New-Item -ItemType Directory -Force $extDir | Out-Null

if (Test-Path $target) {
    $item = Get-Item $target -Force
    if ($item.LinkType -eq "Junction") { $item.Delete() }
    else { throw "$target already exists and is not a link - remove it manually first." }
}
New-Item -ItemType Junction -Path $target -Target $dist | Out-Null
Write-Host "Linked $target -> $dist"

foreach ($v in 11, 12, 13) {
    $key = "HKCU:\Software\Adobe\CSXS.$v"
    New-Item -Path $key -Force | Out-Null
    Set-ItemProperty -Path $key -Name PlayerDebugMode -Value "1" -Type String
}
Write-Host "Restart After Effects, then use Options... on the Makimood effect or Window > Extensions > Makimood Looks."
