param(
    # Registers this check as a Windows scheduled task (at logon and every day at 10:00).
    [switch]$Registra,
    # Removes the scheduled task.
    [switch]$Rimuovi,
    # Shows the message even for a version already announced (for testing).
    [switch]$Forza
)

# The studio itself only looks for updates on the Italian fork. This check
# watches the original project and says when a version came out there that
# the Italian fork does not have yet, once per version.
$ErrorActionPreference = 'Stop'
$taskName = 'YuE2 Studio - nuova versione originale'
$original = 'timoncool/YuE2-Studio'
$fork = 'lamerhouse/YuE2-Studio'

if ($Rimuovi) {
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
    Write-Host "Controllo rimosso."
    return
}
if ($Registra) {
    $action = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    $triggers = @((New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME), (New-ScheduledTaskTrigger -Daily -At 10am))
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
    Register-ScheduledTask -TaskName $taskName -Action $action -Trigger $triggers -Settings $settings -Description "Avvisa quando esce una versione di $original non ancora tradotta in $fork." -Force | Out-Null
    Write-Host "Controllo registrato: '$taskName' (all'accesso e ogni giorno alle 10)."
    return
}

function Get-LatestTag($repo) {
    $release = Invoke-RestMethod -Uri "https://api.github.com/repos/$repo/releases/latest" -Headers @{ 'User-Agent' = 'yue2-studio-italiano' } -TimeoutSec 30
    return $release
}
# v6.0.0 and v6.0.0-ita both read as 6.0.0.
function ConvertTo-Version($tag) {
    if ($tag -notmatch '^v?(\d+\.\d+\.\d+)') { throw "unexpected release tag: $tag" }
    return [version]$Matches[1]
}

try {
    $upstream = Get-LatestTag $original
    $italian = Get-LatestTag $fork
} catch {
    return # offline or GitHub unavailable: try again at the next run
}
$upstreamVersion = ConvertTo-Version $upstream.tag_name
$italianVersion = ConvertTo-Version $italian.tag_name
if ($upstreamVersion -le $italianVersion) { return }

$stateDir = Join-Path $env:LOCALAPPDATA 'YuE2 Studio - controllo'
$stateFile = Join-Path $stateDir 'ultima-versione-segnalata.txt'
if (-not $Forza -and (Test-Path $stateFile) -and ((Get-Content -Raw $stateFile).Trim() -eq $upstream.tag_name)) { return }

$shell = New-Object -ComObject WScript.Shell
$answer = $shell.Popup(
    "È uscita YuE2 Studio $upstreamVersion (originale).`n`nLa versione italiana è ancora alla ${italianVersion}: va unita e tradotta prima di poterla installare senza perdere l'italiano.`n`nAprire la pagina delle novità?",
    0, 'YuE2 Studio - nuova versione originale', 0x4 + 0x40 + 0x1000)
New-Item -ItemType Directory -Force -Path $stateDir | Out-Null
Set-Content -Path $stateFile -Value $upstream.tag_name -Encoding UTF8
if ($answer -eq 6) { Start-Process $upstream.html_url }
