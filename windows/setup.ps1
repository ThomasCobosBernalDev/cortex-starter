# Cortex setup for a Windows computer. Your AI gives you one line to paste into PowerShell, and that line runs this file.
# It asks before each install, never asks for a password, and shows a pairing code instead of a secret.
# Running it again is safe. Works with the PowerShell that comes with Windows (5.1). Keep this file plain ASCII.
function Start-CortexSetup([string]$Url, [string]$Key) {
  $ErrorActionPreference = 'Stop'
  $dir = Join-Path $env:USERPROFILE 'Cortex'; $kit = Join-Path $dir 'starter'; $cfg = Join-Path $dir 'helper.json'
  function Say([string]$m) { Write-Host ''; Write-Host $m -ForegroundColor Cyan }
  function Yes([string]$m) { return ((Read-Host "$m  Type Y for yes or N for no, then press Enter") -match '^\s*y') }
  function Find([string]$n) {
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User') + ";$env:APPDATA\npm;$env:USERPROFILE\.local\bin;$env:USERPROFILE\.grok\bin;$env:LOCALAPPDATA\agy\bin"
    $f = Get-Command $n -CommandType Application -ErrorAction SilentlyContinue | Where-Object { $_.Source -match '\.(exe|cmd)$' } | Select-Object -First 1
    if ($f) { return $f.Source }
  }
  if ($env:OS -ne 'Windows_NT') { Write-Host 'This setup is for Windows.'; return }
  if ($Url -notmatch '^https://[a-z0-9]{20}\.supabase\.co$' -or $Key -notmatch '^[A-Za-z0-9._-]{20,400}$') { Write-Host 'The line was not complete. Go back to your AI chat, copy the whole line and paste it again.'; return }
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  Write-Host 'CORTEX SETUP. This takes about 10 minutes. Keep this window open.' -ForegroundColor Green

  Say '1 of 6. Getting the Cortex files'
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  $zip = Join-Path $env:TEMP 'cortex-starter.zip'; $new = Join-Path $env:TEMP ('cortex-' + [guid]::NewGuid().ToString('N'))
  $old = $ProgressPreference; $ProgressPreference = 'SilentlyContinue'
  Invoke-WebRequest -UseBasicParsing -Uri 'https://github.com/ThomasCobosBernalDev/cortex-starter/archive/refs/heads/main.zip' -OutFile $zip
  Expand-Archive -LiteralPath $zip -DestinationPath $new -Force; $ProgressPreference = $old
  # Scripts you or your AI changed are kept as a copy before the new ones go in.
  $kept = @()
  foreach ($f in 'ask-ai.ps1', 'cortex-helper.ps1', 'cortex-jobs.ps1') {
    $a = Join-Path $dir $f; $b = Join-Path $kit "windows\$f"
    if ((Test-Path -LiteralPath $a) -and (Test-Path -LiteralPath $b) -and (Get-FileHash -LiteralPath $a).Hash -ne (Get-FileHash -LiteralPath $b).Hash) {
      $bk = Join-Path $dir 'my-changes'; New-Item -ItemType Directory -Force -Path $bk | Out-Null
      $to = Join-Path $bk ((Get-Date).ToString('yyyyMMdd-HHmmss') + "-$f"); Copy-Item -LiteralPath $a -Destination $to -Force; $kept += $to
    }
  }
  New-Item -ItemType Directory -Force -Path $kit | Out-Null
  Copy-Item -Path (Join-Path $new 'cortex-starter-main\*') -Destination $kit -Recurse -Force
  foreach ($f in 'ask-ai.ps1', 'cortex-helper.ps1', 'cortex-jobs.ps1') { Copy-Item -LiteralPath (Join-Path $kit "windows\$f") -Destination (Join-Path $dir $f) -Force; Unblock-File -LiteralPath (Join-Path $dir $f) }
  Write-Host "Saved in $dir"
  Copy-Item -LiteralPath (Join-Path $kit 'links\cortex-links.py') -Destination (Join-Path $dir 'cortex-links.py') -Force; Unblock-File -LiteralPath (Join-Path $dir 'cortex-links.py')
  foreach ($f in $kept) { Write-Host "You had changed this script, so your copy is kept: $f" }

  Say '2 of 6. Programs for your AI team'
  $wanted = @{}; $failed = @()
  if (-not (Find 'npm')) {
    if (Yes 'Install Node.js? The other AIs need it. It is free.') {
      if (Find 'winget') { & (Find 'winget') install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements | Out-Host }
      else { Start-Process 'https://nodejs.org/en/download'; $null = Read-Host 'The Node.js page is open. Download the Windows Installer, run it, click Next until it is done, then press Enter here' }
    }
  }
  $npm = Find 'npm'
  if (-not (Find 'opencode') -and $npm -and (Yes 'Install OpenCode? It runs DeepSeek, which is free and needs no account.')) { $wanted['opencode'] = 1; & $npm install -g opencode-ai | Out-Host }
  if (-not (Find 'codex') -and $npm -and (Yes 'Do you use ChatGPT? If yes, install Codex, the way ChatGPT works in the background.')) { $wanted['codex'] = 1; & $npm install -g '@openai/codex' | Out-Host }
  if (-not (Find 'claude') -and (Yes 'Do you pay for Claude? If yes, install Claude Code for the terminal. It takes jobs and lets Cortex read how much of your plan is used.')) {
    $wanted['claude'] = 1
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -Command 'irm https://claude.ai/install.ps1 | iex' | Out-Host
  }
  if (-not (Find 'agy') -and (Yes 'Do you use Gemini? If yes, install Antigravity CLI, the way Gemini works in the background. A normal Google account is enough, it has a free weekly amount.')) {
    $wanted['agy'] = 1
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -Command 'irm https://antigravity.google/cli/install.ps1 | iex' | Out-Host
  }

  if (-not (Find 'grok') -and (Yes 'Do you use Grok? If yes, install Grok Build, the way Grok works in the background. A free account is enough, it has a small amount.')) {
    $wanted['grok'] = 1
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -Command 'irm https://x.ai/cli/unified/install.ps1 | iex' | Out-Host
  }

  # An install that failed is named at the end instead of hidden behind "Done".
  foreach ($p in @(@('opencode', 'OpenCode (DeepSeek)'), @('codex', 'Codex (ChatGPT)'), @('claude', 'Claude Code'), @('agy', 'Antigravity CLI (Gemini)'), @('grok', 'Grok Build'))) { if ($wanted[$p[0]] -and -not (Find $p[0])) { $failed += $p[1] } }
  if ($failed.Count) { Write-Host "Not installed: $($failed -join ', '). The rest goes on." -ForegroundColor Yellow }

  Say '3 of 6. Signing in. Your browser opens, and you sign in there as usual'
  $x = Find 'codex'
  if ($x) { $ErrorActionPreference = 'Continue'; $t = (& $x login status 2>&1 | Out-String); $in = ($LASTEXITCODE -eq 0 -and $t -notmatch 'not logged in|api key'); $ErrorActionPreference = 'Stop' }
  if ($x -and -not $in -and (Yes 'Sign in to ChatGPT now? Choose "Sign in with ChatGPT", never an API key.')) { & $x login | Out-Host }
  $x = Find 'claude'
  if ($x) { $ErrorActionPreference = 'Continue'; & $x auth status 2>&1 | Out-Null; $in = ($LASTEXITCODE -eq 0); $ErrorActionPreference = 'Stop'
    if (-not $in -and (Yes 'Sign in to Claude now?')) { & $x auth login | Out-Host } }
  $x = Find 'agy'
  if ($x) { $ErrorActionPreference = 'Continue'; & $x login --status 2>&1 | Out-Null; $in = ($LASTEXITCODE -eq 0); $ErrorActionPreference = 'Stop'
    if (-not $in -and (Yes 'Sign in to Gemini (your Google account) now?')) { & $x login | Out-Host } }

  $x = Find 'grok'
  if ($x) { $ErrorActionPreference = 'Continue'; $t = (& $x whoami 2>&1 | Out-String); $in = ($LASTEXITCODE -eq 0 -and $t -notmatch 'not (logged|signed) in'); $ErrorActionPreference = 'Stop' }
  if ($x -and -not $in -and (Yes 'Sign in to Grok now? Use your normal account. Never pay or enter a card here.')) { & $x login | Out-Host }

  # The first screen of Antigravity has data sharing already ticked, and background jobs never show it. Asked once.
  $empty = Join-Path $dir 'empty'; $seen = Join-Path $dir 'privacy-asked.txt'; $asked = @(); if (Test-Path -LiteralPath $seen) { $asked = @(Get-Content -LiteralPath $seen) }
  New-Item -ItemType Directory -Force -Path $empty | Out-Null
  $x = Find 'agy'
  if ($x -and $asked -notcontains 'gemini') {
    if (Yes 'Google can use what you type in Gemini to improve its products. Turn that off now? It takes a minute.') {
      Write-Host 'A second window opens. Do this there:'
      Write-Host '  1. If it asks whether you trust the folder, say yes. The folder is empty.'
      Write-Host '  2. If you see "Terms of Service & Data Use", untick the box about your interactions, then choose Done.'
      Write-Host '  3. Type /config and press Enter, then type telemetry.'
      Write-Host '  4. Check that Enable Telemetry says off. If not, press the right arrow.'
      Start-Process -FilePath $x -WorkingDirectory $empty
      $null = Read-Host 'Close that window when it says off, then press Enter here'
    }
    Add-Content -LiteralPath $seen -Value 'gemini' -Encoding ASCII
  }
  $x = Find 'grok'
  if ($x -and $asked -notcontains 'grok') {
    if (Yes 'Grok can use your work for training too. Turn that off now?') {
      Write-Host 'A second window opens. Type /privacy there, press Enter, and choose Opt out.'
      Start-Process -FilePath $x -WorkingDirectory $empty
      $null = Read-Host 'Close that window when you are done, then press Enter here'
    }
    Add-Content -LiteralPath $seen -Value 'grok' -Encoding ASCII
  }

  Say '4 of 6. Saved links and videos'
  function FindPython {
    $c1 = @(Get-ChildItem -Path "$env:LOCALAPPDATA\Programs\Python\Python3*\python.exe", "$env:ProgramFiles\Python3*\python.exe" -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
    $c1 += @(Get-Command 'python' -CommandType Application -ErrorAction SilentlyContinue | Where-Object { $_.Source -notlike '*WindowsApps*' } | ForEach-Object { $_.Source })
    foreach ($q in $c1) { $v = & $q -c 'import sys; print(sys.version_info[0] * 100 + sys.version_info[1])' 2>$null; if ("$v" -match '^\d+$' -and [int]"$v" -ge 311 -and [int]"$v" -le 313) { return $q } }
  }
  $linkPy = Join-Path $dir 'links\env\Scripts\python.exe'; $linkRun = Join-Path $dir 'cortex-links.py'; $ready = $false; $ErrorActionPreference = 'Continue'
  if (Test-Path -LiteralPath $linkPy) { & $linkPy -I $linkRun --ready 2>&1 | Out-Null; $ready = ($LASTEXITCODE -eq 0) }
  if (-not $ready -and (Yes 'Let Cortex read the links and videos you save, right away? It installs Python and three free programs (about 600 MB).')) {
    $py = FindPython
    if (-not $py -and (Find 'winget')) { & (Find 'winget') install --id Python.Python.3.13 -e --scope user --accept-source-agreements --accept-package-agreements | Out-Host; $null = Find 'python'; $py = FindPython }
    if ($py) { & $py $linkRun --setup 2>&1 | Out-Host; if ($LASTEXITCODE -ne 0) { $failed += 'reading saved links' } } else { $failed += 'Python (for saved links)' }
  }
  $ErrorActionPreference = 'Stop'

  Say '5 of 6. Your project folders'
  Write-Host 'Drag the folder of a project you work on into this window and press Enter. You can add more than one. Folders you added before stay.'
  $mf = Join-Path $dir 'projects.json'; $map = [ordered]@{}; $added = @()
  if (Test-Path -LiteralPath $mf) { (Get-Content -LiteralPath $mf -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $map[$_.Name] = $_.Value } }
  while ($true) {
    $folder = (Read-Host 'Folder (or just press Enter to go on)').Trim().Trim('"', "'").TrimEnd('\'); if (-not $folder) { break }
    if (-not (Test-Path -LiteralPath $folder -PathType Container)) { Write-Host 'That folder was not found, so it was skipped. Try again, or your AI can add it later.'; continue }
    $pk = ''; foreach ($k in $map.Keys) { if ($k.Replace('/', '\').TrimEnd('\') -eq $folder.Replace('/', '\')) { $pk = [string]$map[$k] } }  # a folder that is already there keeps its key
    if (-not $pk) {
      $pk = ((Split-Path $folder -Leaf).ToLower() -replace '[^a-z0-9]+', '-').Trim('-'); if (-not $pk) { $pk = 'my-project' }; if ($pk.Length -gt 40) { $pk = $pk.Substring(0, 40).Trim('-') }
      $map[$folder] = $pk; [IO.File]::WriteAllText($mf, ($map | ConvertTo-Json), (New-Object System.Text.UTF8Encoding($false)))
    }
    $added += "$folder (key $pk)"; Write-Host "Added: $folder (key $pk)"
  }

  Say '6 of 6. Pairing with your Cortex'
  # Each computer has its own id, so two computers don't overwrite each other. One that was set up before this keeps 'pc'.
  $token = ''; $id = (([string]$env:COMPUTERNAME).ToLower() -replace '[^a-z0-9]+', '-').Trim('-'); if (-not $id) { $id = 'pc' }
  if (Test-Path -LiteralPath $cfg) { $c = Get-Content -LiteralPath $cfg -Raw | ConvertFrom-Json; if ($c.url -eq $Url) { $token = [string]$c.token; if ($c.id) { $id = [string]$c.id } else { $id = 'pc' } } }
  if (-not $token) {
    $b = New-Object byte[] 32; $g = [Security.Cryptography.RandomNumberGenerator]::Create(); $g.GetBytes($b); $token = ([BitConverter]::ToString($b) -replace '-', '').ToLower()
  }
  @{ url = $Url; key = $Key; token = $token; id = $id } | ConvertTo-Json | Set-Content -LiteralPath $cfg -Encoding ASCII
  $sha = [Security.Cryptography.SHA256]::Create(); $code = ([BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($token))) -replace '-', '').ToLower()
  $have = @(); foreach ($p in @(@('codex', 'ChatGPT'), @('opencode', 'DeepSeek'), @('grok', 'Grok'), @('claude', 'Claude'), @('agy', 'Gemini'))) { if (Find $p[0]) { $have += $p[1] } }
  $msg = "Cortex pairing code: $code`r`nComputer: $env:COMPUTERNAME`r`nInstalled: $($have -join ', ')"; if ($added.Count) { $msg += "`r`nProject folder: $($added -join '; ')" }
  if ($kept.Count) { $msg += "`r`nChanged scripts kept in: $(Join-Path $dir 'my-changes')" }
  Set-Clipboard -Value $msg
  Write-Host 'Go back to your AI chat, press Ctrl + V, and send it. It is already copied.' -ForegroundColor Yellow
  Write-Host 'This window goes on by itself when it has answered.'
  $body = [Text.Encoding]::UTF8.GetBytes((@{ token = $token; action = 'hello'; body = @{} } | ConvertTo-Json -Compress)); $ok = $false; $end = (Get-Date).AddMinutes(30)
  while (-not $ok -and (Get-Date) -lt $end) {
    try { $ok = [bool](Invoke-RestMethod -Method Post -Uri "$Url/rest/v1/rpc/cortex_jobs" -Headers @{ apikey = $Key } -ContentType 'application/json' -Body $body -TimeoutSec 20).ok } catch { }
    if (-not $ok) { Start-Sleep -Seconds 4 }
  }
  if (-not $ok) { Write-Host 'No answer from Cortex yet. Paste the same line again when your AI says it is paired.'; return }
  & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $dir 'cortex-helper.ps1') -Install -Url $Url -Key $Key -Token $token | Out-Host; $bad = @(); if ($LASTEXITCODE -ne 0) { $bad += 'the computer helper' }
  # Jobs use files on this computer, so only one computer should take them.
  if (Yes 'Should your AI team do its jobs on this computer? Yes, unless another computer already does that.') {
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $dir 'cortex-jobs.ps1') -Install | Out-Host; if ($LASTEXITCODE -ne 0) { $bad += 'the job runner' }
  } else { & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $dir 'cortex-jobs.ps1') -Uninstall | Out-Host }
  if (Yes 'Your main AI can run out of usage. Should your other AIs on this computer learn how to step in when you ask them to fix something, and write down what they changed? It adds a short text to their instructions.') {
    $m = (Read-Host 'Which AI is your main one? Type its name (Claude, ChatGPT, Gemini or Grok), or just press Enter for Claude').Trim(); if ($m -notmatch '^[A-Za-z]{3,12}$') { $m = 'Claude' }
    & powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $dir 'cortex-jobs.ps1') -Rules $m | Out-Host; if ($LASTEXITCODE -ne 0) { $bad += 'the stand-in text' }
  }
  Write-Host ''
  if ($bad.Count) { Write-Host "Almost done, but this part did not start: $($bad -join ' and '). Take a screenshot of this window and send it to your AI chat. Pasting the same line again is safe." -ForegroundColor Yellow; return }
  if ($failed.Count) { Write-Host "Done, except for: $($failed -join ', '). Take a screenshot of this window and send it to your AI chat. Pasting the same line again tries them once more." -ForegroundColor Yellow; return }
  Write-Host 'Done. You can close this window and go back to your AI chat.' -ForegroundColor Green
}
Start-CortexSetup $CortexUrl $CortexKey
