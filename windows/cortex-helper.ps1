# Cortex computer helper for Windows: sends CPU, memory, storage and battery to your own database every 2 minutes,
# and how much of Claude, ChatGPT, Gemini and Grok is used every 15 minutes. Reading usage runs no AI and costs nothing.
# Set it up once:  powershell -ExecutionPolicy Bypass -File cortex-helper.ps1 -Install -Url https://YOURID.supabase.co -Key PUBLISHABLE_KEY -Token DEVICE_TOKEN
# Turn it off:     powershell -ExecutionPolicy Bypass -File cortex-helper.ps1 -Uninstall
param([switch]$Install, [switch]$Uninstall, [string]$Url, [string]$Key, [string]$Token)
$kit = '2027-01-02-11'  # version of this script
$ErrorActionPreference = 'Stop'
# The AIs never get a key from your environment: an API key could cost real money.
foreach ($n in @([Environment]::GetEnvironmentVariables().Keys)) { if ($n -match '(KEY|TOKEN|SECRET|PASSWORD)') { [Environment]::SetEnvironmentVariable($n, $null) } }
$dir = Join-Path $env:USERPROFILE 'Cortex'
$cfg = Join-Path $dir 'helper.json'
$me = Join-Path $dir 'cortex-helper.ps1'
$task = 'Cortex helper'

if ($Uninstall) {
  Unregister-ScheduledTask -TaskName $task -Confirm:$false -ErrorAction SilentlyContinue
  Remove-Item -LiteralPath $cfg -ErrorAction SilentlyContinue
  Write-Output 'Cortex helper is off.'; exit 0
}
if ($Install) {
  if ($Url -notmatch '^https://[a-z0-9]{20}\.supabase\.co$' -or -not $Key -or -not $Token) { Write-Output 'Needs -Url, -Key and -Token.'; exit 2 }
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  # Each computer has its own id, so two computers don't overwrite each other. One that was set up before this keeps 'pc'.
  $id = (([string]$env:COMPUTERNAME).ToLower() -replace '[^a-z0-9]+', '-').Trim('-')
  if (Test-Path -LiteralPath $cfg) { $c0 = Get-Content -LiteralPath $cfg -Raw | ConvertFrom-Json; if ($c0.id) { $id = [string]$c0.id } elseif ($c0.url -eq $Url) { $id = 'pc' } }
  if (-not $id) { $id = 'pc' }
  @{ url = $Url; key = $Key; token = $Token; id = $id } | ConvertTo-Json | Set-Content -LiteralPath $cfg -Encoding ASCII
  if ($PSCommandPath -ne $me) { Copy-Item -LiteralPath $PSCommandPath -Destination $me -Force }
  # conhost --headless keeps a black window from flashing every 2 minutes
  $act = New-ScheduledTaskAction -Execute 'conhost.exe' -Argument "--headless powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$me`""
  $trg = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 2)
  $set = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 4) -MultipleInstances IgnoreNew
  Register-ScheduledTask -TaskName $task -Action $act -Trigger $trg -Settings $set -Force | Out-Null
}

$c = Get-Content -LiteralPath $cfg -Raw | ConvertFrom-Json
$os = Get-CimInstance Win32_OperatingSystem
$cs = Get-CimInstance Win32_ComputerSystem
$cpu = [math]::Round((Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average, 1)
$tot = $os.TotalVisibleMemorySize / 1MB; $free = $os.FreePhysicalMemory / 1MB
$d = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='$($env:SystemDrive)'"
$b = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1
$p = @{
  id = $(if ($c.id) { [string]$c.id } else { 'pc' }); name = [string]$env:COMPUTERNAME; model = [string]$cs.Model; cpu = $cpu
  mem_total_gb = [math]::Round($tot, 1); mem_used_gb = [math]::Round($tot - $free, 1); mem_pct = [math]::Round(100 * ($tot - $free) / $tot, 1)
  disk_total_gb = [math]::Round($d.Size / 1GB); disk_free_gb = [math]::Round($d.FreeSpace / 1GB); disk_pct = [math]::Round(100 * ($d.Size - $d.FreeSpace) / $d.Size, 1)
  uptime = ('{0:n0} hours' -f ((Get-Date) - $os.LastBootUpTime).TotalHours)
}
if ($b) { $p.battery = "$($b.EstimatedChargeRemaining)%" }
$smi = Get-Command nvidia-smi -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
if ($smi) { $g = & $smi.Source --query-gpu=utilization.gpu --format=csv,noheader,nounits 2>$null | Select-Object -First 1; if ("$g" -match '^\s*\d+') { $p.gpu = [int]"$g".Trim() } }
$cores = [math]::Max(1, $cs.NumberOfLogicalProcessors)
$p.top = @(Get-CimInstance Win32_PerfFormattedData_PerfProc_Process | Where-Object { $_.Name -notin '_Total', 'Idle' } | Sort-Object PercentProcessorTime -Descending | Select-Object -First 5 |
  ForEach-Object { @{ name = ($_.Name -replace '#\d+$', ''); cpu = [math]::Round($_.PercentProcessorTime / $cores, 1) } })

# ---- AI usage, every 15 minutes ----
function Find-Program([string]$n) {
  $f = Get-Command $n -CommandType Application -ErrorAction SilentlyContinue | Where-Object { $env:OS -ne 'Windows_NT' -or $_.Source -match '\.(exe|cmd)$' } | Select-Object -First 1
  if ($f) { return $f.Source }
  foreach ($x in @("$env:USERPROFILE\.local\bin\$n.exe", "$env:APPDATA\npm\$n.cmd", "$env:LOCALAPPDATA\agy\bin\$n.exe", "$env:USERPROFILE\.grok\bin\$n.exe")) { if (Test-Path -LiteralPath $x) { return $x } }
}
# Runs a program with a time limit, sends it some lines, and returns what it printed.
function Read-Program([string]$exe, [string]$arguments, [string[]]$lines, [string]$until, [int]$seconds) {
  $i = New-Object Diagnostics.ProcessStartInfo
  $i.FileName = $exe; $i.Arguments = $arguments; $i.WorkingDirectory = $dir; $i.UseShellExecute = $false; $i.CreateNoWindow = $true
  $i.RedirectStandardInput = $true; $i.RedirectStandardOutput = $true; $i.RedirectStandardError = $true
  $q = [Diagnostics.Process]::Start($i); $null = $q.StandardError.ReadToEndAsync()
  $out = New-Object Text.StringBuilder; $end = (Get-Date).AddSeconds($seconds)
  try {
    foreach ($l in $lines) { $q.StandardInput.WriteLine($l) }
    $q.StandardInput.Flush(); if (-not $until) { $q.StandardInput.Close() }
    $t = $q.StandardOutput.ReadLineAsync()
    while ((Get-Date) -lt $end) {
      if (-not $t.Wait(500)) { continue }
      if ($null -eq $t.Result) { break }
      [void]$out.AppendLine($t.Result)
      if ($until -and $t.Result -match $until) { break }
      $t = $q.StandardOutput.ReadLineAsync()
    }
  } finally {
    if (-not $q.HasExited) { if ($env:OS -eq 'Windows_NT') { & taskkill.exe /T /F /PID $q.Id 2>&1 | Out-Null } else { $q.Kill($true) } }
  }
  return $out.ToString()
}
# "Jan 7, 9am", "Jan 7 at 9:30am", "Jan 4, 2027 at 4am", "Mon 4am" or "3pm", in this computer's time.
# $week: a weekly reset with only a clock time has no day, so it is skipped instead of guessed.
function Read-Reset([string]$s, [bool]$week = $false) {
  if ($s -notmatch '(?i)(?:(?<mon>jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(?<day>\d{1,2})(?:,?\s+(?<y>20\d{2}))?\D{1,6}|\b(?<dow>mon|tue|wed|thu|fri|sat|sun)[a-z]*\D{1,6})?\b(?<h>\d{1,2})(?::(?<m>\d{2}))?\s*(?<ap>[ap])m') { return $null }
  $g = $Matches; $now = Get-Date; $h = [int]$g.h % 12; if ($g.ap -match '(?i)p') { $h += 12 }; $min = 0; if ($g.m) { $min = [int]$g.m }
  if ($g.mon) {
    $mi = 1 + [array]::IndexOf(@('jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'), $g.mon.ToLower()); if ($mi -lt 1) { return $null }
    $yr = $now.Year; if ($g.y) { $yr = [int]$g.y }
    $w = Get-Date -Year $yr -Month $mi -Day ([int]$g.day) -Hour $h -Minute $min -Second 0; if (-not $g.y -and $w -lt $now.AddDays(-60)) { $w = $w.AddYears(1) }
  } elseif ($g.dow) {
    $w = Get-Date -Hour $h -Minute $min -Second 0
    while ($w -lt $now -or $w.DayOfWeek.ToString().Substring(0, 3) -ne $g.dow) { $w = $w.AddDays(1) }
  } elseif ($week -or $s -match '(?i)\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d') { return $null
  } else { $w = Get-Date -Hour $h -Minute $min -Second 0; if ($w -lt $now) { $w = $w.AddDays(1) } }
  if ($week -and ($w -lt $now.AddMinutes(-5) -or $w -gt $now.AddDays(8))) { return $null }
  return [long][math]::Floor(($w.ToUniversalTime() - (New-Object DateTime 1970, 1, 1, 0, 0, 0, ([DateTimeKind]::Utc))).TotalSeconds)
}
# A reset time as it comes out of JSON ("2027-01-09T00:14:03Z", or already a date) in unix seconds, or nothing.
function Read-Iso($v) {
  if ($null -eq $v -or "$v" -eq '') { return $null }
  if ($v -is [datetime]) { $w = $v } else { $w = [datetime]::Parse([string]$v, [Globalization.CultureInfo]::InvariantCulture, [Globalization.DateTimeStyles]::RoundtripKind) }
  return [long][math]::Floor(($w.ToUniversalTime() - (New-Object DateTime 1970, 1, 1, 0, 0, 0, ([DateTimeKind]::Utc))).TotalSeconds)
}
# The JSON a program printed, also when a line of text came before it.
function Read-Json([string]$o) { $i = $o.IndexOf('{'); if ($i -ge 0) { return ($o.Substring($i) | ConvertFrom-Json) } }
$mark = Join-Path $dir 'usage-read.txt'; $reading = $Install -or -not (Test-Path -LiteralPath $mark) -or (Get-Item -LiteralPath $mark).LastWriteTime -lt (Get-Date).AddMinutes(-14)
if ($reading) {
  Set-Content -LiteralPath $mark -Value (Get-Date).ToString('s') -Encoding ASCII
  $use = New-Object Collections.ArrayList
  try {
    $exe = Find-Program 'claude'
    if ($exe) {
      $o = Read-Program $exe '-p "/usage" --strict-mcp-config' @() '' 40
      foreach ($x in [regex]::Matches($o, '(?is)current (?<k>session|week \(all models\))(?:(?!current ).)*?(?<p>\d+(?:\.\d+)?)\s*% used(?<r>(?:(?!current ).){0,120})')) {
        $e = @{ ai = 'claude'; win = 'week'; pct = [double]$x.Groups['p'].Value }; if ($x.Groups['k'].Value -eq 'session') { $e.win = '5h' }
        $r = Read-Reset $x.Groups['r'].Value ($e.win -eq 'week'); if ($r) { $e.resets_at = $r }; [void]$use.Add($e)
      }
    }
  } catch { }
  try {
    $exe = Find-Program 'codex'
    if ($exe) {
      $o = Read-Program $exe 'app-server' @('{"id":1,"method":"initialize","params":{"clientInfo":{"name":"cortex","version":"1"}}}', '{"method":"initialized"}', '{"id":2,"method":"account/rateLimits/read"}') '"id":2\b' 30
      $a = $o -split "`r?`n" | Where-Object { $_ -match '"id":2\b' } | Select-Object -First 1
      if ($a) { $rl = ($a | ConvertFrom-Json).result.rateLimits
        foreach ($w in @($rl.primary, $rl.secondary)) {
          if (-not $w -or -not $w.windowDurationMins) { continue }
          $m = [long]$w.windowDurationMins; $e = @{ ai = 'chatgpt'; win = $(if ($m -le 600) { '5h' } elseif ($m -le 11000) { 'week' } else { 'month' }); pct = [double]$w.usedPercent }
          if ($w.resetsAt) { $e.resets_at = [long]$w.resetsAt }; [void]$use.Add($e)
        } }
    }
  } catch { }
  # Gemini and Grok print their own numbers. No prompt is sent, so this uses nothing. A value that is missing is left out, never sent as 0.
  try {
    $exe = Find-Program 'agy'
    if ($exe) {
      $u = Read-Json (Read-Program $exe 'usage --json' @() '' 30)
      foreach ($g in @($u.command.data.groups)) {
        if (-not $g -or $g.name -notlike 'Gemini*') { continue }  # the other group is for Claude and GPT inside Google's app
        foreach ($w in @($g.buckets)) {
          if (-not $w -or $null -eq $w.remaining_fraction) { continue }
          $win = @{ 'weekly' = 'week'; '5h' = '5h' }[[string]$w.window]; if (-not $win) { continue }
          $e = @{ ai = 'gemini'; win = $win; pct = [math]::Round([math]::Max(0, [math]::Min(100, 100 * (1 - [double]$w.remaining_fraction))), 1) }
          $r = $null; try { $r = Read-Iso $w.reset_time } catch { }; if ($r) { $e.resets_at = $r }; [void]$use.Add($e)
        }
      }
    }
  } catch { }
  try {
    $exe = Find-Program 'grok'
    if ($exe) {
      $u = Read-Json (Read-Program $exe 'usage --json' @() '' 30)
      $win = @{ 'weekly' = 'week'; 'monthly' = 'month' }[[string]$u.period]
      if ($win -and $null -ne $u.usedPercent) {
        $e = @{ ai = 'grok'; win = $win; pct = [math]::Round([math]::Max(0, [math]::Min(100, [double]$u.usedPercent)), 1) }
        $r = $null; try { $r = Read-Iso $u.resetsAt } catch { }; if ($r) { $e.resets_at = $r }; [void]$use.Add($e)
      }
    }
  } catch { }
  if ($use.Count) { $p.usage = @($use) }
}

# ---- what is going on: Unreal and Claude sessions ----
$x = @{ kit = $kit; claude_running = @(Get-Process -Name claude -ErrorAction SilentlyContinue | Where-Object { $_.Path -like '*\.local\bin\*' -or $_.Path -like '*claude-code*' }).Count }
$ue = Get-CimInstance Win32_Process -Filter "Name='UnrealEditor.exe'" -ErrorAction SilentlyContinue | Select-Object -First 1
if ($ue) {
  $n = 'a project'; if ("$($ue.CommandLine)" -match '([^\\/"]+)\.uproject') { $n = $Matches[1] }
  $x.unreal = @{ running = $true; project = $n }; $x.job = "Unreal is open: $n"
}
# ---- is there a newer Cortex? Once a day it downloads one line from GitHub. No AI runs, nothing about you is sent, nothing gets installed ----
try {
  $nf = Join-Path $dir 'newest.txt'; $nt = Join-Path $dir 'newest-try.txt'; $now = Get-Date
  $old = { param($f, $h) -not (Test-Path -LiteralPath $f) -or (Get-Item -LiteralPath $f).LastWriteTime -lt $now.AddHours(-$h) }
  if ((& $old $nf 24) -and (& $old $nt 1)) {
    Set-Content -LiteralPath $nt -Value $now.ToString('s') -Encoding ASCII
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $nv = "$((Invoke-WebRequest -UseBasicParsing -TimeoutSec 10 -Uri 'https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/VERSION').Content)".Trim()
    if ($nv -match '^\d{4}-\d\d-\d\d-\d{1,4}$') { Set-Content -LiteralPath $nf -Value $nv -Encoding ASCII }
  }
  if (-not (& $old $nf 48)) { $nv = "$(Get-Content -LiteralPath $nf -Raw)".Trim(); if ($nv -match '^\d{4}-\d\d-\d\d-\d{1,4}$') { $x.newest = $nv } }
} catch { }
$p.extra = $x

# ---- how many tokens Claude Code and ChatGPT (Codex) used here, per day and folder, together with the usage reading ----
# Folder name and project key of a folder, or nothing for the jobs of Cortex: those are counted when they finish.
function Find-Place([string]$cwd) {
  $folder = ($cwd -replace '^\\\\\?\\', '').TrimEnd('\', '/'); $low = $folder.ToLower().Replace('/', '\') + '\'; $at = $dir.ToLower().Replace('/', '\')
  if ($low.StartsWith("$at\ai jobs\")) { return }
  if ($low.StartsWith("$at\job-runner\")) { return 'cortex', 'cortex' }  # the small questions of Cortex itself
  $key = ''; $len = 0
  foreach ($m in $map.Keys) { if ($low.StartsWith($m + '\') -and $m.Length -gt $len) { $key = $map[$m]; $len = $m.Length } }
  if ($key) { $folder = $folder.Substring(0, $len) }
  $name = ($folder -split '[\\/]')[-1]; if (-not $name) { $name = 'home' }
  if (-not $key) { $key = ($name.ToLower() -replace '[^a-z0-9]+', '-').Trim('-') }; if (-not $key) { $key = 'other' }; if ($key.Length -gt 40) { $key = $key.Substring(0, 40) }
  return $name, $key
}
function Read-Time($t) {
  if ($t -isnot [datetime]) { $t = [datetime]::Parse($t, [Globalization.CultureInfo]::InvariantCulture, [Globalization.DateTimeStyles]::RoundtripKind) }
  return $t.ToLocalTime()
}
function Open-Log([string]$path) { return New-Object IO.StreamReader((New-Object IO.FileStream($path, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]'ReadWrite, Delete'))) }
# Folder and tokens per day and model of one Codex chat, as lines of text: the folder first, then day, model, input, output, cached and answers.
function Read-Codex([string]$path) {
  $cwd = ''; $model = 'codex'; $copied = $null; $before = $null; $total = @{}; $n = 0; $rd = Open-Log $path
  try {
    while ($null -ne ($l = $rd.ReadLine())) {
      $n++; if ($n -gt 1 -and $l.IndexOf('"token_count"') -lt 0 -and $l.IndexOf('"turn_context"') -lt 0) { continue }
      try { $e = $l | ConvertFrom-Json } catch { continue }
      $q = $e.payload
      if ($e.type -eq 'session_meta' -and $n -eq 1) {
        $cwd = [string]$q.cwd
        if ($q.forked_from_id -or $q.source -is [Management.Automation.PSCustomObject]) { $copied = (Read-Time $e.timestamp).AddSeconds(2) }  # starts with a copy of another chat, all written at once
      } elseif ($e.type -eq 'turn_context') { if ($q.model) { $model = [string]$q.model } }
      elseif ($e.type -eq 'event_msg' -and $q.type -eq 'token_count' -and $q.info) {
        $now = $null; $u = $q.info.total_token_usage; if ($u) { $now = @([long]$u.input_tokens, [long]$u.output_tokens, [long]$u.cached_input_tokens) }
        if ($now -and $before -and "$now" -eq "$before") { continue }  # the same count, written again
        $add = $now; $u = $q.info.last_token_usage
        if ($u) { $add = @([long]$u.input_tokens, [long]$u.output_tokens, [long]$u.cached_input_tokens) } elseif ($now -and $before -and $now[0] -ge $before[0]) { $add = @(0, 1, 2 | ForEach-Object { $now[$_] - $before[$_] }) }
        if ($now) { $before = $now }; $at = Read-Time $e.timestamp
        if (-not $add -or ($copied -and $at -le $copied)) { continue }
        $k = $at.ToString('yyyy-MM-dd') + "`t" + $model; if (-not $total[$k]) { $total[$k] = @([long]0, [long]0, [long]0, [long]0) }
        foreach ($i in 0, 1, 2) { $total[$k][$i] += [math]::Max([long]0, $add[$i]) }; $total[$k][3]++
      }
    }
  } finally { $rd.Dispose() }
  return @($cwd) + @($total.Keys | ForEach-Object { $_ + "`t" + ($total[$_] -join "`t") })
}
$batches = @(); $chat = @(); $chatNow = @{}; $chatSent = @{}; $month = (Get-Date).Date.AddDays(-30); $sentFile = Join-Path $dir 'codex-sent.txt'; $first = Join-Path $dir 'history-sent.txt'
if ($reading) {
  $map = @{}
  try { $mf = Join-Path $dir 'projects.json'; if (Test-Path -LiteralPath $mf) { (Get-Content -LiteralPath $mf -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $map[$_.Name.TrimEnd('\', '/').ToLower().Replace('/', '\')] = [string]$_.Value } } } catch { }
  try {
    $days = 1; if ($Install -or -not (Test-Path -LiteralPath $first)) { $days = 30 }
    $from = (Get-Date).Date.AddDays(-$days); $sum = @{}; $done = @{}; $times = @{}; $left = (Get-Date).AddSeconds(60); if ($Install) { $left = $left.AddSeconds(30) }
    $root = Join-Path (Join-Path $env:USERPROFILE '.claude') 'projects'
    if (Test-Path -LiteralPath $root) {
      foreach ($f in (Get-ChildItem -LiteralPath $root -Recurse -File -Filter '*.jsonl' | Where-Object { $_.LastWriteTime -ge $from } | Sort-Object LastWriteTime -Descending)) {
        $rd = Open-Log $f.FullName
        try {
          while ($null -ne ($l = $rd.ReadLine())) {
            if ($l.IndexOf('"output_tokens"') -lt 0 -or $l.IndexOf('"assistant"') -lt 0) { continue }
            if ([datetime]::Now -gt $left) { break }
            try { $e = $l | ConvertFrom-Json } catch { continue }
            $u = $e.message.usage; if ($e.type -ne 'assistant' -or -not $u -or -not $e.message.id -or -not $e.timestamp -or $e.message.model -like '<*') { continue }
            $at = Read-Time $e.timestamp; if ($at -lt $from) { continue }
            # one answer is written in several lines with the same id: keep only the last
            $done[[string]$e.message.id] = @($at.ToString('yyyy-MM-dd'), [string]$e.cwd, [string]$e.message.model, [bool]$e.isSidechain, [long]$u.input_tokens, [long]$u.output_tokens, [long]$u.cache_read_input_tokens, [long]$u.cache_creation_input_tokens, [string]$e.sessionId, $at)
          }
        } finally { $rd.Dispose() }
        if ((Get-Date) -gt $left) { $done = @{}; break }  # out of time: send nothing rather than half a day
      }
      $places = @{}
      foreach ($v in $done.Values) {
        if (-not $places.ContainsKey($v[1])) { $places[$v[1]] = @(Find-Place $v[1]) }
        $name, $key = $places[$v[1]]; if (-not $key) { continue }
        $k = $v[0], $name, $v[2], $v[3] -join '|'; $w = $v[0] + '|' + $name
        if (-not $sum[$k]) { $sum[$k] = @{ day = $v[0]; folder = $name; project = $key; model = $v[2]; agent = $v[3]; input = 0; output = 0; cache_read = 0; cache_write = 0; msgs = 0; minutes = 0; s = @{} } }
        $r = $sum[$k]; $r.input += $v[4]; $r.output += $v[5]; $r.cache_read += $v[6]; $r.cache_write += $v[7]; $r.msgs++; $r.s[$v[8]] = 1
        if (-not $times[$w]) { $times[$w] = New-Object Collections.ArrayList }; [void]$times[$w].Add($v[9])
      }
      # Working time: pauses of 5 minutes or more don't count. One folder can have more models: only its biggest row gets the minutes.
      foreach ($w in $times.Keys) {
        $t = @($times[$w] | Sort-Object); $sec = 0
        for ($i = 1; $i -lt $t.Count; $i++) { $gap = ($t[$i] - $t[$i - 1]).TotalSeconds; if ($gap -lt 300) { $sec += $gap } }
        $big = $sum.Values | Where-Object { ($_.day + '|' + $_.folder) -eq $w } | Sort-Object { $_.input + $_.output + $_.cache_read + $_.cache_write } -Descending | Select-Object -First 1
        $big.minutes = [math]::Round($sec / 60, 1)
      }
      $all = @($sum.Values | Sort-Object { $_.day } -Descending | ForEach-Object { $_.sessions = $_.s.Count; $_.Remove('s'); $_ })
      for ($i = 0; $i -lt $all.Count; $i += 50) { $batches += , @($all[$i..([math]::Min($i + 49, $all.Count - 1))]) }
    }
  } catch { }
  # ChatGPT outside the jobs: the days of the last 30 that changed since they were sent. Chats that didn't change are not read again.
  try {
    $seenFile = Join-Path $dir 'codex-read.txt'; $old = @{}; $files = @{}; $cur = $null; $late = $false; $left = (Get-Date).AddSeconds(30)
    if (Test-Path -LiteralPath $seenFile) { foreach ($l in [IO.File]::ReadAllLines($seenFile)) { if ($l[0] -eq '#') { $h = $l.Substring(1) -split "`t", 3; $cur = New-Object Collections.ArrayList; $old[$h[0]] = @{ mark = $h[1]; rows = $cur }; [void]$cur.Add($h[2]) } elseif ($cur) { [void]$cur.Add($l) } } }
    $ch = $env:CODEX_HOME; if (-not $ch) { $ch = Join-Path $env:USERPROFILE '.codex' }
    foreach ($d in 'archived_sessions', 'sessions') {
      $root = Join-Path $ch $d; if (-not (Test-Path -LiteralPath $root)) { continue }
      foreach ($f in @(Get-ChildItem -LiteralPath $root -Recurse -File -Filter 'rollout-*.jsonl' | Where-Object { $_.LastWriteTime -ge $month })) {
        $mark = $f.LastWriteTimeUtc.ToString('yyyyMMddHHmmss') + ' ' + $f.Length
        if ($old[$f.Name] -and $old[$f.Name].mark -eq $mark) { $files[$f.Name] = $old[$f.Name] }
        elseif ((Get-Date) -lt $left) { $files[$f.Name] = @{ mark = $mark; rows = @(Read-Codex $f.FullName) } } else { $late = $true }
      }
    }
    foreach ($n in $old.Keys) { if (-not $files[$n] -and $old[$n].mark -ge $month.ToUniversalTime().ToString('yyyyMMddHHmmss')) { $files[$n] = $old[$n] } }  # a chat that was deleted still counts
    [IO.File]::WriteAllLines($seenFile, [string[]]@($files.Keys | ForEach-Object { '#' + $_ + "`t" + $files[$_].mark + "`t" + ($files[$_].rows -join "`r`n") }))
    if (-not $late) {  # out of time: the rest is read next time, and nothing is sent until then
      $total = @{}; $day0 = $month.ToString('yyyy-MM-dd')
      foreach ($x in $files.Values) {
        $name, $key = @(Find-Place $x.rows[0]); if (-not $key) { continue }; $mine = @{}
        foreach ($l in @($x.rows | Select-Object -Skip 1)) {
          $v = $l -split "`t"; if ($v[0] -lt $day0) { continue }
          if ($v[1].Length -gt 60) { $v[1] = $v[1].Substring(0, 60) }; $k = $v[0], $key, $v[1] -join '|'
          if (-not $total[$k]) { $total[$k] = @([long]0, [long]0, [long]0, [long]0, [long]0) }
          foreach ($i in 0..3) { $total[$k][$i] += [long]$v[$i + 2] }; if (-not $mine[$k]) { $mine[$k] = 1; $total[$k][4]++ }
        }
      }
      foreach ($k in $total.Keys) { $chatNow[$k] = $total[$k] -join ' ' }
      if (Test-Path -LiteralPath $sentFile) { foreach ($l in [IO.File]::ReadAllLines($sentFile)) { $v = $l -split "`t"; if ($v[0] -ge $day0) { $chatSent[$v[0]] = $v[1] } } }
      foreach ($k in $chatSent.Keys) { if (-not $chatNow[$k]) { $chatNow[$k] = '0 0 0 0 0' } }  # its folder belongs to another project now: take the old row back to 0
      $chat = @($chatNow.Keys | Where-Object { $chatSent[$_] -ne $chatNow[$_] } | Sort-Object -Descending | Select-Object -First 60)
    }
  } catch { }
}
if ($batches.Count) { $p.tokens = $batches[0] }
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$body = [Text.Encoding]::UTF8.GetBytes((@{ token = $c.token; p = $p } | ConvertTo-Json -Depth 6 -Compress))
$r = Invoke-RestMethod -Method Post -Uri "$($c.url)/rest/v1/rpc/cortex_ping" -Headers @{ apikey = $c.key } -ContentType 'application/json' -Body $body -TimeoutSec 20
for ($i = 1; $i -lt $batches.Count; $i++) {
  $p.tokens = $batches[$i]; $p.Remove('usage'); $body = [Text.Encoding]::UTF8.GetBytes((@{ token = $c.token; p = $p } | ConvertTo-Json -Depth 6 -Compress))
  $null = Invoke-RestMethod -Method Post -Uri "$($c.url)/rest/v1/rpc/cortex_ping" -Headers @{ apikey = $c.key } -ContentType 'application/json' -Body $body -TimeoutSec 20
}
$p.Remove('usage'); $p.Remove('tokens')
if ($r.ok -and $reading) { Set-Content -LiteralPath $first -Value (Get-Date).ToString('s') -Encoding ASCII }
if ($r.ok -and $chat.Count) {  # a message of its own, because Cortex refuses one that is too long
  $p.ai_tokens = @($chat | ForEach-Object { $k = $_ -split '\|', 3; $v = @($chatNow[$_] -split ' ' | ForEach-Object { [long]$_ }); @{ ai = 'chatgpt'; day = $k[0]; project = $k[1]; model = $k[2]; input = $v[0]; output = $v[1]; cached = $v[2]; msgs = $v[3]; sessions = $v[4] } })
  $body = [Text.Encoding]::UTF8.GetBytes((@{ token = $c.token; p = $p } | ConvertTo-Json -Depth 6 -Compress))
  $a = Invoke-RestMethod -Method Post -Uri "$($c.url)/rest/v1/rpc/cortex_ping" -Headers @{ apikey = $c.key } -ContentType 'application/json' -Body $body -TimeoutSec 20
  if ($a.ok) { foreach ($k in $chat) { $chatSent[$k] = $chatNow[$k] }; [IO.File]::WriteAllLines($sentFile, [string[]]@($chatSent.Keys | ForEach-Object { $_ + "`t" + $chatSent[$_] })) }
}
if ($Install) { if ($r.ok) { Write-Output 'Cortex helper is on. This computer shows on the dashboard now.'; Write-Output ("Usage read for: " + $(if ($use.Count) { (@($use | ForEach-Object { $_.ai }) | Select-Object -Unique) -join ', ' } else { 'none yet. Check that your AIs are signed in.' })) } else { Write-Output "It did not work: $($r.error)"; exit 1 } }
