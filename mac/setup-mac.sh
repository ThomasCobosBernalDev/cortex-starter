#!/bin/bash
# Cortex setup for a Mac. Your AI gives you one line to paste into Terminal, and that line runs this file.
# It asks before each install, never asks for a password itself, and shows a pairing code instead of a secret.
# Running it again is safe. usage: setup-mac.sh https://YOURID.supabase.co PUBLISHABLE_KEY
URL="$1"; KEY="$2"; DIR="$HOME/Cortex"; KIT="$DIR/starter"; RAW='https://github.com/ThomasCobosBernalDev/cortex-starter/archive/refs/heads/main.zip'
say(){ printf '\n\033[36m%s\033[0m\n' "$1"; }
yes(){ printf '%s  Type Y for yes or N for no, then press Return: ' "$1"; read -r A < /dev/tty; [[ "$A" =~ ^[[:space:]]*[Yy] ]]; }
export PATH="$HOME/.local/bin:$HOME/.grok/bin:$HOME/.opencode/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
have(){ /usr/bin/python3 - "$DIR/cortex-jobs.py" "$1" <<'P'
import importlib.util, sys
sys.dont_write_bytecode = True
s = importlib.util.spec_from_file_location('j', sys.argv[1]); j = importlib.util.module_from_spec(s); s.loader.exec_module(j)
p = j.program(sys.argv[2]); print(p or ''); sys.exit(0 if p else 1)
P
}
addfolder(){ /usr/bin/python3 - "$DIR/projects.json" "$1" "$(printf '%s' "$1" | xargs 2>/dev/null)" <<'P'
import json, os, re, sys
path = next((os.path.realpath(x) for x in (sys.argv[2].strip().strip("'\""), sys.argv[2].replace('\\', '').strip(), sys.argv[3]) if x and os.path.isdir(x)), '')
if path:
    key = re.sub(r'[^a-z0-9]+', '-', os.path.basename(path).lower()).strip('-')[:40].strip('-') or 'my-project'
    try: m = json.load(open(sys.argv[1]))
    except (OSError, ValueError): m = {}
    old = next((k for k in m if os.path.realpath(os.path.expanduser(k)) == path), path)
    m[old] = m.get(old, key); json.dump(m, open(sys.argv[1], 'w'), indent=1); print('%s (key %s)' % (path, m[old]))
P
}
[ "$(uname)" = Darwin ] || { echo 'This setup is for a Mac.'; exit 1; }
if ! [[ "$URL" =~ ^https://[a-z0-9]{20}\.supabase\.co$ && "$KEY" =~ ^[A-Za-z0-9._-]{20,}$ ]]; then
  echo 'The line was not complete. Go back to your AI chat, copy the whole line and paste it again.'; exit 2
fi
printf '\033[32mCORTEX SETUP. This takes about 10 minutes. Keep this window open.\033[0m\n'

say '1 of 6. Getting the Cortex files'
if ! /usr/bin/xcode-select -p >/dev/null 2>&1; then
  echo 'Your Mac needs a free helper package from Apple first. A window opens: click Install, then Agree, and wait until it says done.'
  /usr/bin/xcode-select --install 2>/dev/null
  until /usr/bin/xcode-select -p >/dev/null 2>&1; do sleep 5; done
fi
T=$(mktemp -d); curl -fsSL "$RAW" -o "$T/k.zip" && /usr/bin/ditto -xk "$T/k.zip" "$T" || { echo 'The files could not be downloaded. Check your internet and paste the same line again.'; exit 1; }
mkdir -p "$DIR" "$KIT"
keep(){ # kit file, place. A script that you or your AI changed is kept as a copy before the new one goes in.
  if [ -f "$2" ] && [ -f "$KIT/$1" ] && ! cmp -s "$2" "$KIT/$1"; then mkdir -p "$DIR/my-changes"; cp "$2" "$DIR/my-changes/$(date +%Y%m%d-%H%M%S)-$(basename "$2")"; echo "You had changed $(basename "$2"), so your copy is kept in Cortex/my-changes."; fi
}
new(){ keep "$1" "$2"; cp "$T/cortex-starter-main/$1" "$2"; }
mkdir -p "$DIR/deepseek/config"
keep helper/cortex-helper.sh "$DIR/cortex-helper.sh"; cp "$T/cortex-starter-main/helper/cortex-helper.sh" "$T/cortex-helper.sh"
for f in cortex-jobs.py cortex-usage.py deepseek/run-locked.sh deepseek/deepseek.sb deepseek/config/start.sh deepseek/config/opencode.json deepseek/config/models.json; do new "mac/$f" "$DIR/$f"; done
new links/cortex-links.py "$DIR/cortex-links.py"; chmod +x "$DIR/deepseek/run-locked.sh" "$DIR/deepseek/config/start.sh"
cp -R "$T/cortex-starter-main/" "$KIT/"; echo "Saved in $DIR"

say '2 of 6. Programs for your AI team'
WANT=''
get(){ have "$1" >/dev/null && return; if yes "$2"; then WANT="$WANT $1"; curl -fsSL "$3" | "$4"; fi; }
get deepseek 'Install OpenCode? It runs DeepSeek, which is free and needs no account.' https://opencode.ai/v2/install bash
get chatgpt 'Do you use ChatGPT? If yes, install Codex, the way ChatGPT works in the background.' https://chatgpt.com/codex/install.sh sh
get claude 'Do you pay for Claude? If yes, install Claude Code for the terminal. It takes jobs and lets Cortex read how much of your plan is used.' https://claude.ai/install.sh bash
get gemini 'Do you use Gemini? If yes, install Antigravity CLI, the way Gemini works in the background. A normal Google account is enough, it has a free weekly amount.' https://antigravity.google/cli/install.sh bash
get grok 'Do you use Grok? If yes, install Grok Build, the way Grok works in the background. A free account is enough, it has a small amount.' https://x.ai/cli/unified/install.sh bash
MISS=''; for a in $WANT; do have "$a" >/dev/null || MISS="$MISS $a"; done
[ -z "$MISS" ] || echo "Not installed:$MISS. The rest goes on."

say '3 of 6. Signing in. Your browser opens, and you sign in there as usual'
IN=$(/usr/bin/python3 "$DIR/cortex-jobs.py" --check)
sign(){ X=$(have "$1") && ! [[ "$IN" == *"$1"* ]] && yes "$2" && { "$X" "${@:3}" < /dev/tty; }; }
sign chatgpt 'Sign in to ChatGPT now? Choose "Sign in with ChatGPT", never an API key.' login
sign claude 'Sign in to Claude now?' auth login
sign gemini 'Sign in to Gemini (your Google account) now?' login
sign grok 'Sign in to Grok now? Use your normal account. Never pay or enter a card here.' login
SEEN="$DIR/privacy-asked.txt"; touch "$SEEN"; mkdir -p "$DIR/empty"
if X=$(have gemini) && ! grep -q gemini "$SEEN"; then
  echo gemini >> "$SEEN"
  if yes 'Google can use what you type in Gemini to improve its products. Turn that off now? It takes a minute.'; then
    echo '  Gemini opens here. Do this:'; echo '  1. If it asks whether you trust the folder, say yes. The folder is empty.'; echo '  2. If you see "Terms of Service & Data Use", untick the box about your interactions, then choose Done.'
    echo '  3. Type /config and press Return, then type telemetry. Enable Telemetry should say off. If not, press the right arrow.'; echo '  4. Close it with Control + C, twice.'
    printf 'Press Return to open it: '; read -r A < /dev/tty; (cd "$DIR/empty" && "$X" < /dev/tty)
  fi
fi
if X=$(have grok) && ! grep -q grok "$SEEN"; then
  echo grok >> "$SEEN"
  if yes 'Grok can use your work for training too. Turn that off now?'; then
    echo '  Grok opens here. Type /privacy, press Return, and choose Opt out. Then close it with Control + C, twice.'
    printf 'Press Return to open it: '; read -r A < /dev/tty; (cd "$DIR/empty" && "$X" < /dev/tty)
  fi
fi

say '4 of 6. Saved links and videos'
if ! /usr/bin/python3 "$DIR/cortex-links.py" --ready && yes 'Let Cortex read the links and videos you save, right away? It installs three free programs inside the Cortex folder (about 500 MB).'; then /usr/bin/python3 "$DIR/cortex-links.py" --setup; fi

say '5 of 6. Your project folders'
echo 'Drag the folder of a project you work on into this window and press Return. You can add more than one. Folders you added before stay.'
PK=''
while printf 'Folder (or just press Return to go on): ' && read -r F < /dev/tty && [ -n "${F// /}" ]; do
  A=$(addfolder "$F")
  if [ -n "$A" ]; then PK="$PK${PK:+; }$A"; echo "Added: $A"; else echo 'That folder was not found, so it was skipped. Try again, or your AI can add it later.'; fi
done

say '6 of 6. Pairing with your Cortex'
/usr/bin/python3 "$DIR/cortex-jobs.py" --check | sed 's/^/These AIs are /'
CORTEX_NOTE="Project folder: ${PK:-none}" bash "$T/cortex-helper.sh" --install "$URL" "$KEY" || exit 1
# Jobs use files on this computer, so only one computer should take them.
if yes 'Should your AI team do its jobs on this Mac? Yes, unless another computer already does that.'; then /usr/bin/python3 "$DIR/cortex-jobs.py" --install || exit 1
else /usr/bin/python3 "$DIR/cortex-jobs.py" --uninstall; fi
if yes 'Your main AI can run out of usage. Should your other AIs on this Mac learn how to step in when you ask them to fix something, and write down what they changed? It adds a short text to their instructions.'; then
  printf 'Which AI is your main one? Type its name (Claude, ChatGPT, Gemini or Grok), or just press Return for Claude: '; read -r M < /dev/tty; /usr/bin/python3 "$DIR/cortex-jobs.py" --rules "${M:-Claude}"
fi
rm -rf "$T"
[ -z "$MISS" ] || { echo "Done, except for:$MISS. Take a screenshot of this window and send it to your AI chat."; exit 0; }
printf '\n\033[32mDone. You can close this window and go back to your AI chat.\033[0m\n'
