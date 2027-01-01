# Cortex job runner for Windows: takes jobs from the job line in your own database and starts the other AIs on them,
# one job per AI at a time. It uses no AI itself, so it goes on while your main AI is at its limit or closed.
# A job that hits a 5-hour limit goes on by itself after the reset. Set up cortex-helper.ps1 first (same address and token).
# Turn it on:   powershell -ExecutionPolicy Bypass -File cortex-jobs.ps1 -Install
# Turn it off:  powershell -ExecutionPolicy Bypass -File cortex-jobs.ps1 -Uninstall
# Works with the PowerShell that comes with Windows (5.1). Keep this file plain ASCII.
param([switch]$Install, [switch]$Uninstall, [switch]$Once)
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:USERPROFILE 'Cortex'
$me = Join-Path $dir 'cortex-jobs.ps1'
$ask = Join-Path $dir 'ask-ai.ps1'
$tmp = Join-Path $dir 'job-runner'
$log = Join-Path $dir 'job-runner-log.txt'
$task = 'Cortex job runner'
$utf8 = New-Object System.Text.UTF8Encoding($false)

# Ending the task leaves the runner itself alive, so it is ended by its process id, with any job it was on.
# Only processes started exactly the way the task starts them. Cortex puts a stopped job back in line after five minutes.
function Get-Runner {
  $end = '-File\s+"?' + [regex]::Escape($me) + '"?\s*$'
  return @(Get-CimInstance Win32_Process -Filter "Name='powershell.exe' OR Name='conhost.exe'" | Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -match $end })
}
function Stop-Runner {
  Stop-ScheduledTask -TaskName $task -ErrorAction SilentlyContinue
  for ($i = 0; $i -lt 10; $i++) {
    $left = @(Get-Runner); if (-not $left.Count) { return }
    foreach ($q in $left) { & cmd.exe /c "taskkill /T /F /PID $($q.ProcessId) >nul 2>&1" }
    Start-Sleep -Milliseconds 500
  }
}
if ($Uninstall) {
  Unregister-ScheduledTask -TaskName $task -Confirm:$false -ErrorAction SilentlyContinue
  Stop-Runner
  Write-Output 'The job runner is off.'; exit 0
}
$c = Get-Content -LiteralPath (Join-Path $dir 'helper.json') -Raw | ConvertFrom-Json
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
function Ask-Cortex([string]$action, $body) {
  $b = [Text.Encoding]::UTF8.GetBytes((@{ token = $c.token; action = $action; body = $body } | ConvertTo-Json -Depth 8 -Compress))
  return Invoke-RestMethod -Method Post -Uri "$($c.url)/rest/v1/rpc/cortex_jobs" -Headers @{ apikey = $c.key } -ContentType 'application/json' -Body $b -TimeoutSec 30
}
if ($Install) {
  if ($PSCommandPath -ne $me) { Copy-Item -LiteralPath $PSCommandPath -Destination $me -Force }
  if (-not (Test-Path -LiteralPath $ask)) { Write-Output "ask-ai.ps1 has to be in $dir first."; exit 2 }
  $r = Ask-Cortex 'hello' @{}
  if (-not $r.ok) { Write-Output "Cortex said no: $($r.error)"; exit 1 }
  $act = New-ScheduledTaskAction -Execute 'conhost.exe' -Argument "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$me`""
  # It keeps running. The five minutes only start it again if it ever stopped.
  $trg = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
  $set = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew
  Stop-Runner
  Register-ScheduledTask -TaskName $task -Action $act -Trigger $trg -Settings $set -Force | Out-Null
  Start-ScheduledTask -TaskName $task
  for ($i = 0; $i -lt 20 -and -not @(Get-Runner).Count; $i++) { Start-Sleep -Milliseconds 500 }
  if (-not @(Get-Runner).Count) { Write-Output 'The job runner is set up but has not started yet. Windows tries again within five minutes.'; exit 0 }
  Write-Output 'The job runner is on, with the newest script. It asks for jobs every 45 seconds while this computer is awake.'; exit 0
}

# Only one runner at a time.
$own = $false; $mutex = New-Object Threading.Mutex($true, 'CortexJobRunner', [ref]$own)
if (-not $own) { exit 0 }
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
function Log([string]$m) {
  if ((Test-Path -LiteralPath $log) -and (Get-Item -LiteralPath $log).Length -gt 1MB) { Move-Item -LiteralPath $log -Destination "$log.old" -Force }
  Add-Content -LiteralPath $log -Value ((Get-Date).ToString('yyyy-MM-dd HH:mm:ss') + '  ' + $m) -Encoding UTF8
}
function Installed([string]$n) {
  if (Get-Command $n -CommandType Application -ErrorAction SilentlyContinue | Where-Object { $env:OS -ne 'Windows_NT' -or $_.Source -match '\.(exe|cmd)$' }) { return $true }
  return $false
}
# Files may only come from the folders you listed in projects.json, or from earlier jobs.
function File-Problem([string[]]$list) {
  $ok = @((Join-Path $dir 'AI Jobs')); $mf = Join-Path $dir 'projects.json'
  if (Test-Path -LiteralPath $mf) { $ok += @((Get-Content -LiteralPath $mf -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $_.Name }) }
  foreach ($f in $list) {
    if ($f -match '\|') { return "bad file name: $f" }
    try { $full = [IO.Path]::GetFullPath($f) } catch { return "bad file name: $f" }
    $in = $false
    foreach ($o in $ok) { if ($full.StartsWith([IO.Path]::GetFullPath($o).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { $in = $true } }
    if (-not $in) { return "this file is not in a folder listed in projects.json: $f" }
  }
}
$shell = (Get-Process -Id $PID).Path
$running = @{}; $waiting = New-Object Collections.ArrayList
Log 'started'
$mine = (Get-Item -LiteralPath $PSCommandPath).LastWriteTimeUtc
while ($true) {
  # A newer script was put here: stop between jobs, and the task starts the new one within five minutes.
  if ($running.Count -eq 0 -and $waiting.Count -eq 0 -and (Get-Item -LiteralPath $PSCommandPath).LastWriteTimeUtc -ne $mine) { Log 'new script, starting again'; break }
  try {
    # New programs are found without a restart.
    if ($env:OS -eq 'Windows_NT') { $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User') + ";$env:APPDATA\npm;$env:USERPROFILE\.local\bin;$env:USERPROFILE\.grok\bin" }
    foreach ($id in @($running.Keys)) {
      $j = $running[$id]
      if (-not $j.p.HasExited) { continue }
      if (Test-Path -LiteralPath $j.result) { $o = [IO.File]::ReadAllText($j.result) | ConvertFrom-Json }
      else { $o = New-Object PSObject -Property @{ state = 'failed'; result = ''; note = 'ask-ai.ps1 ended without a result' } }
      $o | Add-Member -NotePropertyName id -NotePropertyValue ([long]$id) -Force
      [void]$waiting.Add($o); $running.Remove($id); Log "$($j.name): $($o.state)"
    }
    # A result that can't be sent (no internet) stays here and is sent again.
    # One that Cortex itself refuses five times is sent as failed, so it can't hold up the others.
    $off = $false
    foreach ($o in @($waiting)) {
      $no = [int]$o.refused
      try {
        $a = Ask-Cortex 'finish' $o
        if ($a.ok -or $a.error -eq 'not running') { $waiting.Remove($o); continue }
        if ($a.error -eq 'bad token') { $off = $true; break }
        Log "Cortex refused the result of job $($o.id): $($a.error)"; $no = [math]::Max(5, $no + 1)
      }
      catch {
        $http = 0; if ($_.Exception.Response) { $http = [int]$_.Exception.Response.StatusCode }
        if ($http -notin 400, 413, 422) { throw }  # no internet or Supabase is busy: keep it and try again
        $no++; $o | Add-Member -NotePropertyName refused -NotePropertyValue $no -Force
        Log "could not send job $($o.id): $($_.Exception.Message)"
      }
      if ($no -eq 5) { $i = $waiting.IndexOf($o); $waiting[$i] = New-Object PSObject -Property @{ id = $o.id; state = 'failed'; result = ''; note = 'The result could not be saved in Cortex. It is still in the AI Jobs folder on the computer.'; refused = 5 } }
      elseif ($no -gt 10) { $waiting.Remove($o) }
    }
    if ($off) { throw 'this computer is turned off in Cortex. Results are kept until the setup line is pasted again' }
    $have = @(); if (Installed 'codex') { $have += 'chatgpt' }; if (Installed 'claude') { $have += 'claude' }; if (Installed 'agy') { $have += 'gemini' }; if (Installed 'opencode') { $have += 'deepseek' }; if (Installed 'grok') { $have += 'grok' }
    $r = Ask-Cortex 'next' @{ running = @(@($running.Keys) + @($waiting | ForEach-Object { $_.id }) | ForEach-Object { [long]$_ }); have = $have }
    if (-not $r.ok) { Log "Cortex said no: $($r.error)" }
    foreach ($j in @($r.jobs)) {
      if (-not $j) { continue }
      $base = Join-Path $tmp ([string][long]$j.id)
      $files = @($j.files | Where-Object { $_ } | ForEach-Object { [string]$_ }); $bad = File-Problem $files
      if ($bad) { [void]$waiting.Add((New-Object PSObject -Property @{ id = [long]$j.id; state = 'failed'; result = ''; note = "Not started: $bad" })); Log "$($j.job): $bad"; continue }
      $text = [string]$j.prompt; $again = [bool]$j.resume
      if ($again -and -not (Test-Path -LiteralPath (Join-Path $dir "AI Jobs/$($j.project)/$($j.job)/session-$($j.ai).txt"))) { $again = $false }
      if ($again) { $text = "Go on with job $($j.job) where you stopped. First look at what you already saved and do not redo it. The job:`n`n$text" }
      [IO.File]::WriteAllText("$base.txt", $text, $utf8)
      $s = @{ ai = $j.ai; project = $j.project; job = $j.job; promptFile = "$base.txt"; dont = $j.dont; files = ($files -join '|'); minutes = [int]$j.max_minutes; continue = $again }
      [IO.File]::WriteAllText("$base.json", ($s | ConvertTo-Json -Compress), $utf8)
      if (Test-Path -LiteralPath "$base-result.json") { Remove-Item -LiteralPath "$base-result.json" }
      $p = Start-Process -FilePath $shell -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$ask`" -Spec `"$base.json`" -ResultFile `"$base-result.json`"" -RedirectStandardOutput "$base-out.txt" -RedirectStandardError "$base-err.txt" -PassThru -NoNewWindow
      $null = $p.Handle
      $running[[string][long]$j.id] = @{ p = $p; result = "$base-result.json"; name = "$($j.project) $($j.job) ($($j.ai))" }
      Log "$($j.project) $($j.job) ($($j.ai)): started"
    }
  } catch { Log "problem: $($_.Exception.Message)" }
  if ($Once -and $running.Count -eq 0 -and $waiting.Count -eq 0) { break }
  if ($Once) { Start-Sleep -Seconds 1 } else { Start-Sleep -Seconds 45 }
}
$mutex.ReleaseMutex()
