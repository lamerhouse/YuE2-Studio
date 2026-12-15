param(
    # Defaults to the version in desktop/src-tauri/tauri.conf.json.
    [string]$Version
)

# Wraps release\<ver>\YuE2.Studio_<ver>_x64-setup.exe into one double-click
# upgrade: Aggiorna-YuE2-Studio-<ver>-italiano.exe (see upgrade-installer.nsi).
$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent $PSScriptRoot
$tauriRoot = Join-Path $repoRoot 'desktop\src-tauri'
if (-not $Version) { $Version = (Get-Content -Raw (Join-Path $tauriRoot 'tauri.conf.json') | ConvertFrom-Json).version }

$releaseDir = Join-Path $repoRoot "release\$Version"
$setup = Join-Path $releaseDir "YuE2.Studio_$($Version)_x64-setup.exe"
if (-not (Test-Path -LiteralPath $setup)) { throw "the installer is missing: $setup (run build-release.ps1 first)" }

# The NSIS that tauri build downloaded (bundle.useLocalToolsDir).
$makensis = Join-Path $tauriRoot 'target\.tauri\NSIS\makensis.exe'
if (-not (Test-Path -LiteralPath $makensis)) { throw "makensis is missing: $makensis (run build-release.ps1 first)" }

$out = Join-Path $releaseDir "Aggiorna-YuE2-Studio-$Version-italiano.exe"
& $makensis -V2 "/DVERSION=$Version" "/DSETUP=$setup" "/DOUTFILE=$out" "/DICON=$(Join-Path $tauriRoot 'icons\icon.ico')" (Join-Path $PSScriptRoot 'upgrade-installer.nsi')
if ($LASTEXITCODE -ne 0) { throw "makensis failed with exit code $LASTEXITCODE" }
Get-Item -LiteralPath $out | Select-Object Name, Length | Format-Table | Out-Host
