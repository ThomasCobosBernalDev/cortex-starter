# Cortex job runner for Windows: takes jobs from the job line in your own database and starts the other AIs on them,
# one job per AI at a time. It uses no AI itself, so it goes on while your main AI is at its limit or closed.
# It also asks your main AI the small questions of Cortex: what to do with a job that stopped early, and what an idle AI can do next.
# An AI that should get no jobs here: put its name on a line in Cortex\ai-off.txt (chatgpt, claude, gemini, grok, deepseek).
# A job that hits a 5-hour limit goes on by itself after the reset. Set up cortex-helper.ps1 first (same address and token).
# Turn it on:   powershell -ExecutionPolicy Bypass -File cortex-jobs.ps1 -Install
# Turn it off:  powershell -ExecutionPolicy Bypass -File cortex-jobs.ps1 -Uninstall
# Teach the AIs here to step in when your main AI is out of usage:  ... -File cortex-jobs.ps1 -Rules Claude
# Works with the PowerShell that comes with Windows (5.1). Keep this file plain ASCII.
param([switch]$Install, [switch]$Uninstall, [switch]$Once, [string]$Rules)
$kit = '2027-01-02-12'  # version of this script
$ErrorActionPreference = 'Stop'
# The AIs never get a key from your environment: an API key could cost real money.
foreach ($n in @([Environment]::GetEnvironmentVariables().Keys)) { if ($n -match '(KEY|TOKEN|SECRET|PASSWORD)') { [Environment]::SetEnvironmentVariable($n, $null) } }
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
if ($Rules) {
  # Adds the Cortex part to the file each AI on this computer reads in every chat. What is already there stays.
  $part = [IO.File]::ReadAllText((Join-Path $dir 'starter/rules/stand-in.md')).Replace("`r", '').Trim().Replace('{CORTEX}', $dir.Replace('\', '/')).Replace('{MAIN}', $Rules); $done = @()
  foreach ($x in @(@('ChatGPT (Codex)', '.codex', 'AGENTS.md'), @('Claude Code', '.claude', 'CLAUDE.md'), @('Gemini', '.gemini', 'GEMINI.md'))) {
    $d = Join-Path $env:USERPROFILE $x[1]; if (-not (Test-Path -LiteralPath $d -PathType Container)) { continue }
    $p = Join-Path $d $x[2]; $old = ''; if (Test-Path -LiteralPath $p) { $old = [IO.File]::ReadAllText($p) }
    $a = $old.IndexOf('<!-- CORTEX START'); $e = $old.IndexOf('CORTEX END -->')
    if ($a -ge 0 -and $e -gt $a) { $text = $old.Substring(0, $a) + $part + $old.Substring($e + 14) } else { $text = ($old.TrimEnd() + "`n`n" + $part + "`n").TrimStart() }
    if ($text -ne $old) {
      if ($old -and -not (Test-Path -LiteralPath "$p.before-cortex")) { [IO.File]::WriteAllText("$p.before-cortex", $old, $utf8) }
      [IO.File]::WriteAllText($p, $text, $utf8)
    }
    $done += $x[0]
  }
  if (-not $done.Count) { $done = @('none found yet') }
  Write-Output "These AIs know how to step in: $($done -join ', ')"; exit 0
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
function Find-Program([string]$n) {
  $f = Get-Command $n -CommandType Application -ErrorAction SilentlyContinue | Where-Object { $env:OS -ne 'Windows_NT' -or $_.Source -match '\.(exe|cmd)$' } | Select-Object -First 1
  if ($f) { return $f.Source }
}
# Is this AI signed in? 'yes', 'no' (clearly signed out), or '' when the program can't tell: an old version, no internet, or too slow.
function Signed-In([string]$ai, [string]$exe) {
  try {
    $i = New-Object Diagnostics.ProcessStartInfo
    $i.FileName = $exe; $i.Arguments = @{ chatgpt = 'login status'; claude = 'auth status'; gemini = 'login --status'; grok = 'whoami' }[$ai]; $i.WorkingDirectory = $tmp; $i.UseShellExecute = $false; $i.CreateNoWindow = $true
    $i.RedirectStandardInput = $true; $i.RedirectStandardOutput = $true; $i.RedirectStandardError = $true
    $q = [Diagnostics.Process]::Start($i); $o = $q.StandardOutput.ReadToEndAsync(); $e = $q.StandardError.ReadToEndAsync(); $q.StandardInput.Close()
    if (-not $q.WaitForExit(15000)) { if ($env:OS -eq 'Windows_NT') { & cmd.exe /c "taskkill /T /F /PID $($q.Id) >nul 2>&1" } else { $q.Kill($true) }; return '' }
    $t = ''; foreach ($r in $o, $e) { if ($r.Wait(3000)) { $t += $r.Result + "`n" } }
  } catch { return '' }
  # ChatGPT signed in with an API key would cost money for each job, so that doesn't count.
  if ($t -match 'not (logged|signed) ?in|(logged|signed) out|"?loggedIn"?: *false|not authenticated|unauthenticated|(log|sign) ?in required|please (log|sign) ?in' -or ($ai -eq 'chatgpt' -and $t -match 'api key')) { return 'no' }
  if ($q.ExitCode -eq 0) { return 'yes' }
  if ($q.ExitCode -lt 0 -or $q.ExitCode -ge 100 -or $t -match 'unknown|unrecogni[sz]ed|unexpected|invalid|usage:|network|internet|connect|timed? ?out|resolve|ENOTFOUND|ETIMEDOUT') { return '' }
  return 'no'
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
$private = '(^\.env|\.env$|passcode|password|passwd|secret|credential|token|\.pem$|\.p12$|\.key$|\.pfx$|\.kdbx$|id_rsa|id_ed25519|auth\.json|cookies|wallet)'
# For the planner: names of the newest text files of one project, and the start of its plan files.
function Project-Files([string]$key) {
  $found = New-Object Collections.ArrayList; $seen = 0; $mf = Join-Path $dir 'projects.json'; $end = (Get-Date).AddSeconds(20)
  $skip = '^(\..*|node_modules|__pycache__|venv|env|build|dist|bin|obj|Binaries|Intermediate|DerivedDataCache|Saved|Library|Pods|target|vendor)$'
  $ext = '\.(txt|md|csv|json|ini|cfg|xml|html|css|js|ts|tsx|jsx|py|ps1|bat|sh|c|cc|cpp|h|hpp|cs|usf|ush|lua|java|kt|swift|go|rs|rb|php|sql|ya?ml|toml|gd|tex)$'
  if (Test-Path -LiteralPath $mf) {
    foreach ($m in (Get-Content -LiteralPath $mf -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties) {
      if ([string]$m.Value -ne $key -or -not (Test-Path -LiteralPath $m.Name)) { continue }
      $todo = New-Object Collections.Queue; $todo.Enqueue((Get-Item -LiteralPath $m.Name -Force))
      while ($todo.Count -and $seen -lt 30000 -and (Get-Date) -lt $end) {
        foreach ($i in @(Get-ChildItem -LiteralPath $todo.Dequeue().FullName -Force -ErrorAction SilentlyContinue)) {
          $seen++; if ($i.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
          if ($i.PSIsContainer) { if ($i.Name -notmatch $skip) { $todo.Enqueue($i) } }
          elseif ($i.Name -match $ext -and $i.Name -notmatch $private -and $i.Name -notlike '.*' -and $i.Length -lt 5MB) { [void]$found.Add($i) }
        }
      }
    }
  }
  if (-not $found.Count) { return '(no folder of this project is known on this computer, so give no files)' }
  $new = @($found | Sort-Object LastWriteTime -Descending)
  $text = (@($new | Select-Object -First 200 | ForEach-Object { "$($_.FullName) ($([math]::Ceiling($_.Length / 1KB)) KB, changed $($_.LastWriteTime.ToString('yyyy-MM-dd')))" }) -join "`n")
  foreach ($f in @($new | Where-Object { $_.Name -match '(start.?here|handoff|readme|todo|claude|agents|plan|roadmap).*\.(md|txt)$' } | Select-Object -First 3)) {
    $t = ''; try { $t = [IO.File]::ReadAllText($f.FullName) } catch { continue }
    if ($t.Length -gt 3000) { $t = $t.Substring(0, 3000) }; $text += "`n`n--- start of $($f.FullName) ---`n$t"
  }
  return $text
}
# A copy of a picture of at most 640 px, as base64, or nothing.
function Small-Jpg([string]$path) {
  Add-Type -AssemblyName System.Drawing
  $img = [Drawing.Image]::FromFile($path)
  try {
    $k = [math]::Min(1.0, 640 / [math]::Max($img.Width, $img.Height)); $w = [math]::Max(1, [int]($img.Width * $k)); $h = [math]::Max(1, [int]($img.Height * $k))
    $bmp = New-Object Drawing.Bitmap $w, $h; $g = [Drawing.Graphics]::FromImage($bmp); $g.Clear([Drawing.Color]::White); $g.InterpolationMode = 'HighQualityBicubic'; $g.DrawImage($img, 0, 0, $w, $h); $g.Dispose()
    $codec = [Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
    $q = New-Object Drawing.Imaging.EncoderParameters 1; $q.Param[0] = New-Object Drawing.Imaging.EncoderParameter ([Drawing.Imaging.Encoder]::Quality), ([long]65)
    $ms = New-Object IO.MemoryStream; $bmp.Save($ms, $codec, $q); $bmp.Dispose()
    if ($ms.Length -lt 110000) { return [Convert]::ToBase64String($ms.ToArray()) }
  } finally { $img.Dispose() }
}
# Shows Cortex what a finished job made: the list of files and up to 8 small pictures. One try, a problem here never touches the job.
function Send-Made($j, [string]$answer) {
  try {
    $root = Join-Path $dir "AI Jobs/$($j.project)/$($j.job)"; $out = Join-Path $root 'out'; $pics = @()
    $files = @(Get-ChildItem -LiteralPath $out -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -ge $j.at } | Sort-Object LastWriteTime -Descending | Select-Object -First 60)
    $show = @($files | Where-Object { $_.Name -match '\.(png|jpe?g|bmp|gif)$' } | ForEach-Object { $_.FullName })
    if ($j.job -like 'SAVE-*' -and $answer -match '(?is)KEY FRAMES:(.{0,3000})') { $show = @([regex]::Matches($Matches[1], '\b\d+m\d\ds\.jpg\b') | ForEach-Object { Join-Path $root "input/frames/$($_.Value)" } | Select-Object -Unique) }
    foreach ($f in $show) { if ($pics.Count -ge 8) { break }; if (-not (Test-Path -LiteralPath $f)) { continue }; $b = $null; try { $b = Small-Jpg $f } catch { }; if ($b) { $pics += @{ name = [IO.Path]::GetFileName($f); jpg = $b } } }
    $null = Ask-Cortex 'made' @{ id = [long]$j.id; made = @($files | ForEach-Object { @{ name = 'out/' + $_.FullName.Substring($out.Length + 1).Replace('\', '/'); size = $_.Length } }); pics = @($pics) }
  } catch { Log "$($j.name): the list of files was not sent" }
}
# Saved links need the free programs that setup.ps1 puts in Cortex\links.
$linkPy = Join-Path $dir 'links/env/Scripts/python.exe'; if ($env:OS -ne 'Windows_NT') { $linkPy = Join-Path $dir 'links/env/bin/python' }
$linkRun = Join-Path $dir 'cortex-links.py'; $can = @('made'); $canAt = [datetime]::MinValue
function Look-Links {
  if (-not (Test-Path -LiteralPath $linkPy) -or -not (Test-Path -LiteralPath $linkRun)) { return @('made') }
  & $linkPy -I $linkRun --ready 2>$null | Out-Null; if ($LASTEXITCODE -ne 0) { return @('made') }
  $m = Join-Path $dir 'links/updated.txt'  # video sites change often, so once a week the newest yt-dlp
  if (-not $Once -and (-not (Test-Path -LiteralPath $m) -or (Get-Item -LiteralPath $m).LastWriteTime -lt (Get-Date).AddDays(-7))) {
    Set-Content -LiteralPath $m -Value (Get-Date).ToString('s') -Encoding ASCII
    Start-Process -FilePath $linkPy -ArgumentList "-I `"$linkRun`" --update" -WindowStyle Hidden
  }
  return @('made', 'fetch')
}
function Get-Projects {
  $m = @{}; $f = Join-Path $dir 'projects.json'
  if (Test-Path -LiteralPath $f) { ([IO.File]::ReadAllText($f) | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $m[$_.Name] = [string]$_.Value } }
  return $m
}
# AI-FIXES.md in a project folder: what another AI changed while the main AI was away. Cortex keeps it for the main AI.
function Send-Fixes($seen) {
  $m = Get-Projects
  foreach ($folder in @($m.Keys)) {
    $p = Join-Path $folder 'AI-FIXES.md'; if (-not (Test-Path -LiteralPath $p -PathType Leaf)) { continue }
    $i = Get-Item -LiteralPath $p -Force
    # a link is never followed, and a file that is still being written waits a minute
    if ($i.LinkType -or $i.Length -gt 2000000 -or $seen[$p] -eq $i.LastWriteTimeUtc -or $i.LastWriteTimeUtc -gt [datetime]::UtcNow.AddSeconds(-60)) { continue }
    $t = [IO.File]::ReadAllText($p).Replace([string][char]0, ''); if ($t.Length -gt 60000) { $t = $t.Substring($t.Length - 60000) }
    $a = Ask-Cortex 'fixes' @{ project = $m[$folder]; text = $t }
    if ($a.ok) { $seen[$p] = $i.LastWriteTimeUtc; if ($a.new) { Log "$($m[$folder]): $($a.new) new change(s) by another AI sent to Cortex" } }
  }
}
# Keeps Cortex\takeover\KEY.md fresh, so another AI can step in even when it can't reach Cortex.
function Get-Takeover {
  $a = Ask-Cortex 'takeover' @{ projects = @((Get-Projects).Values | Select-Object -Unique) }
  $d = Join-Path $dir 'takeover'; New-Item -ItemType Directory -Force -Path $d | Out-Null
  foreach ($x in @($a.files)) { if ($x -and $x.project -match '^[a-z0-9][a-z0-9-]*$') { [IO.File]::WriteAllText((Join-Path $d "$($x.project).md"), [string]$x.text, $utf8) } }
}
$fixSeen = @{}; $takenAt = [datetime]::MinValue
$judge = $null; $asked = $false; $signed = @{}; $signedAt = [datetime]::MinValue
$shell = (Get-Process -Id $PID).Path
# What one event of an AI says: its words, or the command it runs.
function Say($x, [int]$deep) {
  if ($x -is [string]) { return $x }
  if ($null -eq $x -or $deep -gt 5) { return '' }
  if ($x -is [array]) { for ($i = $x.Count - 1; $i -ge 0; $i--) { $t = Say $x[$i] ($deep + 1); if ($t) { return $t } }; return '' }
  if ($x -is [psobject]) { foreach ($k in 'text', 'command', 'result', 'item', 'part', 'message', 'content', 'state', 'input', 'title', 'tool', 'name') { $v = $x.PSObject.Properties[$k]; if ($v -and $v.Value) { $t = Say $v.Value ($deep + 1); if ($t -and $t.Trim()) { return $t } } } }
  return ''
}
$secret = '(?i)(bearer\s+\S+|(token|key|password|passwd|secret)["'']?\s*[=:]\s*\S+|[\w.+-]+@[\w-]+\.[\w.]+|(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{24,})'
# The live windows on the Jobs page: each AI's newest lines, only while someone has them open.
$watch = $false; $live = @{}
$doing = @{ exec = 'Running a command'; shell = 'Running a command'; bash = 'Running a command'; image_generation = 'Drawing a picture'; wait = 'Waiting for a command'; todowrite = 'Updating its plan' }
$verb = @{ read = 'Reading'; edit = 'Editing'; multiedit = 'Editing'; write = 'Writing'; grep = 'Searching for'; glob = 'Looking for files'; websearch = 'Searching the web for'; searchweb = 'Searching the web for'; readurlcontent = 'Opening'; webfetch = 'Opening' }
# A command in words a person understands.
function Live-Cmd([string]$c) {
  $c = ($c -replace '^\s*(cd|Set-Location)\s+("[^"]*"|''[^'']*''|\S+)\s*(&&|;|\n)\s*', '').Trim(); $one = ($c -split "`n")[0].Trim(); $w = @($one -split '\s+')
  $prog = (($w[0].Trim('"', "'") -split '[\\/]')[-1]).ToLower() -replace '\.exe$', ''
  $f = @($w | Select-Object -Skip 1 | Where-Object { $_ -match '\.\w{1,5}["'';]*$' -and $_ -notlike '-*' } | ForEach-Object { ($_.Trim('"', "'", ';') -split '[\\/]')[-1] })[0]
  if ($one.Contains('<<') -or $one.Contains("@'") -or ($prog -match '^(python3?|py|node)$' -and "$one " -match ' -[ce] ')) { return 'Running a small script it wrote' }
  if ($prog -match '^(python3?|py|node|bash|sh|powershell|pwsh)$' -and $f) { return "Running $f" }
  if ($prog -in 'cat', 'type', 'sed', 'head', 'tail', 'get-content', 'gc') { return "Reading $(if ($f) { $f } else { 'a file' })" }
  if ($prog -in 'ls', 'dir', 'find', 'get-childitem', 'gci', 'get-item', 'test-path', 'rg', 'grep', 'select-string', 'wc') { return 'Looking through its files' }
  if ($prog -in 'cp', 'mv', 'mkdir', 'rm', 'copy-item', 'move-item', 'new-item', 'remove-item') { return 'Sorting its files' }
  if ($prog -in 'printf', 'echo', 'for', 'if', 'while', 'set', 'write-output', '' -or $prog.StartsWith('$')) { return 'Running a command' }
  return "Running: $one"
}
function Live-Tool($name, $given) {
  foreach ($k in 'command', 'cmd') { if ($given.$k -is [string] -and $given.$k) { return , @('do', (Live-Cmd $given.$k)) } }
  $what = ''
  foreach ($k in 'query', 'pattern', 'url') { if (-not $what -and $given.$k -is [string]) { $what = $given.$k } }
  foreach ($k in 'filePath', 'file_path', 'path', 'target_file') { if (-not $what -and $given.$k -is [string]) { $what = ($given.$k.TrimEnd('/', '\') -split '[\\/]')[-1] } }
  $low = ([string]$name).ToLower(); if ($low -ne 'image_generation') { $low = $low.Replace('_', '') }
  if ($what) { if ($verb[$low]) { return , @('do', "$($verb[$low]) $what") }; return , @('do', "Using ${name}: $what") }
  if ($doing[$low]) { return , @('do', $doing[$low]) }
  return , @('do', "Using $name")
}
# What one event of an AI's output shows: a list of ('say' or 'do', text).
function Live-Event($e) {
  $i = $e.item; $p = $e.part; $kind = [string]$i.type; $t = [string]$e.type; $o = New-Object Collections.ArrayList
  if ($kind -in 'agent_message', 'reasoning') { if ($t -eq 'item.completed') { [void]$o.Add(@('say', $i.text)) } }
  elseif ($kind -eq 'command_execution') { [void]$o.Add(@('do', (Live-Cmd (([string]$i.command) -replace '^("[^"]*"|\S*)[\\/]?(powershell|pwsh|cmd|zsh|bash|sh)(\.exe)?"?\s+(-NoProfile\s+)?(-Command|-l?c|/c)\s+', '').Trim('"', "'")))) }
  elseif ($kind -eq 'file_change') { [void]$o.Add(@('do', ('Editing ' + ((@($i.changes) | Select-Object -First 4 | ForEach-Object { ([string]$_.path -split '[\\/]')[-1] }) -join ', ')))) }
  elseif ($kind -eq 'web_search') { [void]$o.Add(@('do', $(if ($i.query) { "Searching the web for $($i.query)" } else { 'Searching the web' }))) }
  elseif ($kind -in 'tool_call', 'mcp_tool_call') { if ($t -eq 'item.started') { [void]$o.Add((Live-Tool $i.tool $(if ($i.input) { $i.input } else { $i.arguments }))) } }
  elseif ($e.step_update) { if ($e.step_update.tool_name -and $e.step_update.state -eq 'ACTIVE') { [void]$o.Add((Live-Tool $e.step_update.tool_name $e.step_update.tool_info.parameters)) } }
  elseif ($t -eq 'text') { [void]$o.Add(@('say', $(if ($p.text) { $p.text } else { $e.text }))) }
  elseif ($t -eq 'tool_use' -and $p.tool) { [void]$o.Add((Live-Tool $p.tool $p.state.input)) }
  elseif ($t -eq 'assistant' -and $e.message.content -is [array]) { foreach ($c in $e.message.content) { if ($c.type -eq 'text') { [void]$o.Add(@('say', $c.text)) } elseif ($c.type -eq 'tool_use') { [void]$o.Add((Live-Tool $c.name $c.input)) } } }
  elseif ($e.result -is [string]) { [void]$o.Add(@('say', $e.result)) } elseif ($e.response -is [string]) { [void]$o.Add(@('say', $e.response)) }
  return , $o
}
# Each call only reads what was added since the last one.
function Live-Lines([string]$path) {
  $fs = [IO.File]::Open($path, 'Open', 'Read', 'ReadWrite, Delete')
  try {
    $s = $live[$path]
    if (-not $s -or $fs.Length -lt $s.at) { if ($live.Count -gt 20) { $live.Clear() }; $s = @{ at = [math]::Max([long]0, $fs.Length - 2097152); rest = [byte[]]@(); cut = $fs.Length -gt 2097152; lines = (New-Object Collections.ArrayList) }; $live[$path] = $s }
    $null = $fs.Seek($s.at, 'Begin'); $buf = New-Object byte[] ([int][math]::Min([long]8388608, $fs.Length - $s.at)); $n = 0
    while ($n -lt $buf.Length) { $r = $fs.Read($buf, $n, $buf.Length - $n); if (-not $r) { break }; $n += $r }
  } finally { $fs.Close() }
  $s.at += $n; $m = New-Object IO.MemoryStream; $m.Write($s.rest, 0, $s.rest.Length); $m.Write($buf, 0, $n); $all = $m.ToArray()
  $end = [Array]::LastIndexOf($all, [byte]10)
  if ($end -lt 0) { if ($all.Length -gt 16777216) { $s.rest = [byte[]]@(); $s.cut = $true } else { $s.rest = $all } }
  else {
    $left = New-Object byte[] ($all.Length - $end - 1); [Array]::Copy($all, $end + 1, $left, 0, $left.Length); $s.rest = $left
    $rows = @([Text.Encoding]::UTF8.GetString($all, 0, $end) -split "`n")
    if ($s.cut) { $rows = @($rows | Select-Object -Skip 1); $s.cut = $false }  # the first row may be half a line
    foreach ($row in $rows) {
      if (-not $row.Trim().StartsWith('{')) { continue }
      try { $found = Live-Event ($row | ConvertFrom-Json) } catch { continue }
      foreach ($x in $found) {
        $k = $x[0]; $t = $x[1]; if ($t -isnot [string]) { continue }
        $t = ($t -replace '[\x00-\x09\x0b-\x1f\x7f-\x9f]+', ' ').Trim(); if ($k -eq 'do') { $t = ($t -split "`n")[0] } else { $t = $t -replace "\n{2,}", "`n" }
        if ($t.Length -gt 4000) { $t = $t.Substring(0, 4000); $c = $t.LastIndexOf(' '); if ($c -gt 0) { $t = $t.Substring(0, $c) } else { $t = '[hidden]' } }  # never half a secret
        $t = $t -replace $secret, '[hidden]'; $most = $(if ($k -eq 'do') { 200 } else { 900 }); if ($t.Length -gt $most) { $t = $t.Substring(0, $most - 3).TrimEnd() + '...' }
        if (-not $t.Trim()) { continue }
        if ($s.lines.Count) { $z = $s.lines[$s.lines.Count - 1]; if ($z[0] -ceq $k -and $z[1] -ceq $t) { continue } }
        [void]$s.lines.Add(@($k, $t))
      }
    }
  }
  while ($s.lines.Count -gt 40) { $s.lines.RemoveAt(0) }
  $o = New-Object Collections.ArrayList; $n = 0
  for ($i = $s.lines.Count - 1; $i -ge 0; $i--) { $n += $s.lines[$i][1].Length; if ($n -gt 9000) { break }; $o.Insert(0, $s.lines[$i]) }
  return , $o
}
# When each running job last wrote something, and what. An AI that only answers at the end is left out.
function Seen-Now {
  $got = @{}
  foreach ($id in @($running.Keys)) {
    try {
      $j = $running[$id]; $f = Get-Item -LiteralPath (Join-Path $dir "AI Jobs/$($j.project)/$($j.job)/log.jsonl") -ErrorAction Stop; $f.Refresh()
      if (-not $f.Length -or $f.LastWriteTime -lt $j.at) { continue }
      $line = ''; $tail = @(Get-Content -LiteralPath $f.FullName -Tail 12 -Encoding UTF8 -ErrorAction Stop)
      for ($i = $tail.Count - 1; $i -ge 0 -and -not $line; $i--) { try { $line = [string](Say ($tail[$i] | ConvertFrom-Json) 0) } catch { } }
      $line = ($line -replace '\s+', ' ').Trim(); if ($line.Length -gt 1000) { $line = $line.Substring(0, 1000) }
      $line = $line -replace $secret, '[hidden]'
      if ($line.Length -gt 160) { $line = $line.Substring(0, 160) }
      $got[[string]$id] = @{ at = $f.LastWriteTimeUtc.ToString('yyyy-MM-ddTHH:mm:ssZ'); line = $line }
      if ($watch) { $got[[string]$id].live = Live-Lines $f.FullName }
    } catch { }
  }
  return $got
}

$running = @{}; $waiting = New-Object Collections.ArrayList
# The group chat: one question for one AI. Nothing of it stays on this computer.
$chats = @{}; $fast = $false
function Start-Chat($one) {
  $id = [string][long]$one.id; $base = Join-Path $tmp "chat-$id"; $root = Join-Path $tmp 'chats'; $pics = @(); $n = 0
  New-Item -ItemType Directory -Force -Path $base | Out-Null
  foreach ($b in @($one.pics)) { if (-not $b) { continue }; $n++; $f = Join-Path $base "picture-$n.jpg"; [IO.File]::WriteAllBytes($f, [Convert]::FromBase64String([string]$b)); $pics += $f }
  $names = @($pics | ForEach-Object { Join-Path $root "chat/C-$id/input/$([IO.Path]::GetFileName($_))" })
  [IO.File]::WriteAllText("$base/q.txt", ([string]$one.prompt).Replace('{{PICTURES}}', ($names -join "`n")), $utf8)
  $s = @{ ai = $one.ai; project = 'chat'; job = "C-$id"; promptFile = "$base/q.txt"; dont = 'Anything else than answering the question.'; files = ($pics -join '|'); minutes = 4; continue = $false; judge = $true; chat = $true; root = $root }
  [IO.File]::WriteAllText("$base/spec.json", ($s | ConvertTo-Json -Compress), $utf8)
  $p = Start-Process -FilePath $shell -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$ask`" -Spec `"$base/spec.json`" -ResultFile `"$base/result.json`"" -RedirectStandardOutput "$base/out.txt" -RedirectStandardError "$base/err.txt" -PassThru -NoNewWindow
  $null = $p.Handle; $chats[$id] = @{ p = $p; ai = [string]$one.ai; base = $base; job = (Join-Path $root "chat/C-$id"); tries = 0 }
}
function Send-Chats {
  foreach ($id in @($chats.Keys)) {
    $one = $chats[$id]
    if (-not $one.p.HasExited) {  # its window shows what it is doing
      try { $f = "$($one.job)/log.jsonl"; if (Test-Path -LiteralPath $f) { $l = Live-Lines $f; $sig = $l | ConvertTo-Json -Compress -Depth 4; if ($l.Count -and $sig -ne $one.sig) { $one.sig = $sig; $null = Ask-Cortex 'said' @{ id = [long]$id; state = 'running'; live = @($l | Select-Object -Last 20) } } } } catch { }
      continue
    }
    $b = @{ id = [long]$id; state = 'failed'; note = 'no answer' }
    if (Test-Path -LiteralPath "$($one.base)/result.json") { $o = [IO.File]::ReadAllText("$($one.base)/result.json") | ConvertFrom-Json; $b.state = [string]$o.state; $b.note = [string]$o.note; if ($b.note.Length -gt 200) { $b.note = $b.note.Substring(0, 200) }; $t = [string]$o.result; if ($t.Length -gt 4000) { $t = $t.Substring(0, 4000) }; $b.text = $t; if ($o.tokens) { $b.tokens = $o.tokens } }
    try { $l = Live-Lines "$($one.job)/log.jsonl"; if ($l.Count) { $b.live = @($l | Select-Object -Last 20) } } catch { }
    try { $null = Ask-Cortex 'said' $b } catch { $one.tries++; if ($one.tries -lt 5) { continue } }
    Log "chat $id for $($one.ai): $($b.state)"; $chats.Remove($id); Remove-Item -LiteralPath $one.base, $one.job -Recurse -Force -ErrorAction SilentlyContinue
  }
}
Log 'started'
$mine = (Get-Item -LiteralPath $PSCommandPath).LastWriteTimeUtc
while ($true) {
  # A newer script was put here: stop between jobs, and the task starts the new one within five minutes.
  if ($running.Count -eq 0 -and $waiting.Count -eq 0 -and $chats.Count -eq 0 -and -not $judge -and (Get-Item -LiteralPath $PSCommandPath).LastWriteTimeUtc -ne $mine) { Log 'new script, starting again'; break }
  try {
    # New programs are found without a restart.
    if ($env:OS -eq 'Windows_NT') { $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User') + ";$env:APPDATA\npm;$env:USERPROFILE\.local\bin;$env:USERPROFILE\.grok\bin;$env:LOCALAPPDATA\agy\bin" }
    foreach ($id in @($running.Keys)) {
      $j = $running[$id]
      if (-not $j.p.HasExited) { continue }
      if (Test-Path -LiteralPath $j.result) { $o = [IO.File]::ReadAllText($j.result) | ConvertFrom-Json }
      else { $o = New-Object PSObject -Property @{ state = 'failed'; result = ''; note = 'ask-ai.ps1 ended without a result' } }
      $o | Add-Member -NotePropertyName id -NotePropertyValue ([long]$id) -Force
      $o | Add-Member -NotePropertyName from -NotePropertyValue $j -Force
      [void]$waiting.Add($o); $running.Remove($id); Log "$($j.name): $($o.state)"
    }
    # A result that can't be sent (no internet) stays here and is sent again.
    # One that Cortex itself refuses five times is sent as failed, so it can't hold up the others.
    $off = $false
    foreach ($o in @($waiting)) {
      $no = [int]$o.refused
      try {
        $a = Ask-Cortex 'finish' ($o | Select-Object -Property * -ExcludeProperty from, refused)
        if ($a.ok -and $o.from -and $o.state -ne 'limit') { Send-Made $o.from ([string]$o.result) }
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
    if ($signedAt -lt (Get-Date).AddMinutes(-10)) {
      foreach ($x in @(@('chatgpt', 'codex'), @('claude', 'claude'), @('gemini', 'agy'), @('grok', 'grok'))) {
        $exe = Find-Program $x[1]; $now = ''; if ($exe) { $now = Signed-In $x[0] $exe }
        if (($now -eq 'no') -ne ($signed[$x[0]] -eq 'no')) { if ($now -eq 'no') { Log "$($x[0]): signed out, so it gets no jobs" } else { Log "$($x[0]): not signed out any more" } }
        $signed[$x[0]] = $now
      }
      $signedAt = Get-Date
    }
    $have = @(); if (Find-Program 'codex') { $have += 'chatgpt' }; if (Find-Program 'claude') { $have += 'claude' }; if (Find-Program 'agy') { $have += 'gemini' }; if (Find-Program 'opencode') { $have += 'deepseek' }; if (Find-Program 'grok') { $have += 'grok' }
    $offAi = @(); $of = Join-Path $dir 'ai-off.txt'; if (Test-Path -LiteralPath $of) { $offAi = @(Get-Content -LiteralPath $of | ForEach-Object { $_.Trim().ToLower() }) }
    $out = @($have | Where-Object { $offAi -notcontains $_ -and $signed[$_] -eq 'no' })
    $have = @($have | Where-Object { $offAi -notcontains $_ -and $signed[$_] -ne 'no' })
    if ($canAt -lt (Get-Date).AddMinutes(-10)) { $can = @(Look-Links); $canAt = Get-Date }
    Send-Chats
    # the answer to a question of Cortex goes back first
    if ($judge -and $judge.p.HasExited) {
      $b = @{ id = $judge.id }; $o = $null
      if (Test-Path -LiteralPath $judge.result) { $o = [IO.File]::ReadAllText($judge.result) | ConvertFrom-Json }
      if ($o -and $o.state -eq 'done') { $b.answer = [string]$o.result } elseif ($o) { $b.error = [string]$o.note } else { $b.error = 'no answer' }
      $null = Ask-Cortex 'judged' $b; Log "question $($judge.id) for $($judge.ai): $(if ($b.error) { 'no clear answer' } else { 'answered' })"; $judge = $null
    }
    if ($Once -and $asked) { if ($running.Count -or $judge -or $chats.Count) { Start-Sleep -Seconds 1; continue }; if (-not $waiting.Count) { break } }
    $asked = $true
    $r = Ask-Cortex 'next' @{ kit = $kit; seen = (Seen-Now); signed_out = $out; can = @($can); chat = @($have); judges = @($have | Where-Object { $_ -ne 'deepseek' }); judge = (-not $judge); running = @(@($running.Keys) + @($waiting | ForEach-Object { $_.id }) | ForEach-Object { [long]$_ }); have = $have }
    $watch = [bool]$r.watch; $fast = [bool]$r.fast
    if (-not $r.ok) { Log "Cortex said no: $($r.error)" }
    if ($r.judge -and $r.judge.id -and -not $judge) {
      $text = [string]$r.judge.prompt; if ($text.Contains('{{PROJECT FILES}}')) { $text = $text.Replace('{{PROJECT FILES}}', (Project-Files ([string]$r.judge.project))) }
      $base = Join-Path $tmp 'question'; [IO.File]::WriteAllText("$base.txt", $text, $utf8)
      $s = @{ ai = $r.judge.ai; project = 'cortex'; job = 'QUESTION'; promptFile = "$base.txt"; dont = 'Anything else than answering the question.'; files = ''; minutes = 5; continue = $false; judge = $true; root = $tmp }
      [IO.File]::WriteAllText("$base.json", ($s | ConvertTo-Json -Compress), $utf8)
      if (Test-Path -LiteralPath "$base-result.json") { Remove-Item -LiteralPath "$base-result.json" }
      $p = Start-Process -FilePath $shell -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$ask`" -Spec `"$base.json`" -ResultFile `"$base-result.json`"" -RedirectStandardOutput "$base-out.txt" -RedirectStandardError "$base-err.txt" -PassThru -NoNewWindow
      $null = $p.Handle; $judge = @{ p = $p; id = [long]$r.judge.id; ai = $r.judge.ai; result = "$base-result.json" }
    }
    foreach ($one in @($r.chat)) { if ($one -and $one.id) { try { Start-Chat $one } catch { Log "chat $($one.id): $($_.Exception.Message)"; $null = Ask-Cortex 'said' @{ id = [long]$one.id; state = 'failed'; note = 'It could not be started.' } } } }
    foreach ($j in @($r.jobs)) {
      if (-not $j) { continue }
      $base = Join-Path $tmp ([string][long]$j.id)
      $files = @($j.files | Where-Object { $_ } | ForEach-Object { [string]$_ }); $bad = File-Problem $files
      if ($bad) { [void]$waiting.Add((New-Object PSObject -Property @{ id = [long]$j.id; state = 'failed'; result = ''; note = "Not started: $bad" })); Log "$($j.job): $bad"; continue }
      $text = [string]$j.prompt; $again = [bool]$j.resume
      if ($again -and -not (Test-Path -LiteralPath (Join-Path $dir "AI Jobs/$($j.project)/$($j.job)/session-$($j.ai).txt"))) { $again = $false }
      if ($again) { $text = "Go on with job $($j.job) where you stopped. First look at what you already saved and do not redo it. The job:`n`n$text" }
      [IO.File]::WriteAllText("$base.txt", $text, $utf8)
      $s = @{ ai = $j.ai; project = $j.project; job = $j.job; promptFile = "$base.txt"; dont = $j.dont; files = ($files -join '|'); minutes = [int]$j.max_minutes; continue = $again; fetch = [string]$j.fetch }
      [IO.File]::WriteAllText("$base.json", ($s | ConvertTo-Json -Compress), $utf8)
      if (Test-Path -LiteralPath "$base-result.json") { Remove-Item -LiteralPath "$base-result.json" }
      $p = Start-Process -FilePath $shell -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$ask`" -Spec `"$base.json`" -ResultFile `"$base-result.json`"" -RedirectStandardOutput "$base-out.txt" -RedirectStandardError "$base-err.txt" -PassThru -NoNewWindow
      $null = $p.Handle
      $running[[string][long]$j.id] = @{ p = $p; result = "$base-result.json"; name = "$($j.project) $($j.job) ($($j.ai))"; id = [long]$j.id; project = [string]$j.project; job = [string]$j.job; at = (Get-Date).AddSeconds(-2) }
      Log "$($j.project) $($j.job) ($($j.ai)): started"
    }
    Send-Fixes $fixSeen
    if ($takenAt -lt (Get-Date).AddMinutes(-10)) { Get-Takeover; $takenAt = Get-Date }
  } catch { $watch = $false; $fast = $false; Log "problem: $($_.Exception.Message)" }
  if ($Once -and $running.Count -eq 0 -and $waiting.Count -eq 0 -and $chats.Count -eq 0 -and -not $judge) { break }
  if ($Once) { Start-Sleep -Seconds 1 } else { Start-Sleep -Seconds $(if ($chats.Count) { 2 } elseif ($watch -or $fast) { 6 } else { 45 }) }
}
$mutex.ReleaseMutex()
