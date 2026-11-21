# Builds release\Makimood-1.2.0-Setup.exe. Usage: .\build-installer.ps1 [-SkipBuild]
# Needs Inno Setup 6 (winget install JRSoftware.InnoSetup), Visual Studio with C++ and the After Effects SDK (see README), Node.js.
param([switch]$SkipBuild)
$ErrorActionPreference = "Stop"

if (-not $SkipBuild) {
    & "$PSScriptRoot\build.ps1"
    Push-Location "$PSScriptRoot\panel"
    try {
        # npm prints warnings to stderr; only its exit code decides success.
        $ErrorActionPreference = "Continue"
        if (-not (Test-Path "node_modules")) { npm ci; if ($LASTEXITCODE -ne 0) { throw "npm ci failed." } }
        npm run build; if ($LASTEXITCODE -ne 0) { throw "Panel build failed." }
    } finally { Pop-Location }
}

$iscc = @(
    "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe",
    "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe",
    "$env:ProgramFiles\Inno Setup 6\ISCC.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $iscc) { throw "Inno Setup 6 not found. Install it: winget install JRSoftware.InnoSetup" }

& $iscc /Qp "$PSScriptRoot\installer\Makimood.iss"
if ($LASTEXITCODE -ne 0) { throw "Installer build failed." }
Write-Host "Built: $PSScriptRoot\release\Makimood-1.2.0-Setup.exe"
