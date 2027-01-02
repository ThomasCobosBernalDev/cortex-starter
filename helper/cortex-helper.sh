#!/bin/bash
# Cortex computer helper for a Mac: sends CPU, memory, storage and battery to your own database every 2 minutes,
# and how much of Claude, ChatGPT, Gemini and Grok is used every 15 minutes (cortex-usage.py). Reading usage runs no AI and costs nothing.
# mac/setup-mac.sh sets it up together with the job runner. Your AI gives you that line to paste into Terminal.
#   Turn it on:       bash cortex-helper.sh --install https://YOURID.supabase.co PUBLISHABLE_KEY
#   See what it sends: bash cortex-helper.sh --print
#   Turn it off:      bash ~/Cortex/cortex-helper.sh --uninstall
unset LC_ALL; export LC_NUMERIC=C   # numbers always with a dot, also on a Mac set to a language that uses commas
DIR="$HOME/Cortex"; CONF="$DIR/helper.conf"; ME="$DIR/cortex-helper.sh"
LABEL='com.cortex.helper'; PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
clean(){ printf '%s' "$1" | tr -d '"\\' | tr '\n\t' '  ' | cut -c1-60; }
post(){ curl -s -m 20 -X POST "$URL/rest/v1/rpc/$1" -H "apikey: $KEY" -H "Content-Type: application/json" --data-binary @-; }

if [ "$1" = "--uninstall" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null; rm -f "$PLIST" "$CONF"
  echo 'The Cortex helper is off.'; exit 0
fi

if [ "$1" = "--install" ]; then
  NEWURL="$2"; NEWKEY="$3"
  if ! [[ "$NEWURL" =~ ^https://[a-z0-9]{20}\.supabase\.co$ && "$NEWKEY" =~ ^[A-Za-z0-9._-]{20,}$ ]]; then
    echo 'The line was not complete. Go back to your AI chat, copy the whole line and paste it again.'; exit 2
  fi
  mkdir -p "$DIR" "$HOME/Library/LaunchAgents"
  URL=''; TOKEN=''; ID=''; [ -f "$CONF" ] && . "$CONF"
  # an older copy kept its name in the script itself: keep it, so this Mac doesn't show up twice
  [ -n "$ID" ] || ! [ -f "$ME" ] || [ "$0" -ef "$ME" ] || ID=$(sed -n "s/^ID='\([a-z0-9-]*\)'.*/\1/p" "$ME" | head -1)
  [ "$URL" = "$NEWURL" ] || TOKEN=''
  URL="$NEWURL"; KEY="$NEWKEY"
  [ -n "$TOKEN" ] || TOKEN=$(openssl rand -hex 32)
  [ -n "$ID" ] || ID=$(hostname -s | tr 'A-Z' 'a-z' | tr -cs 'a-z0-9' '-' | sed 's/^-*//; s/-*$//' | cut -c1-40)
  [ -n "$ID" ] || ID='my-mac'
  ( umask 077; printf "URL='%s'\nKEY='%s'\nTOKEN='%s'\nID='%s'\n" "$URL" "$KEY" "$TOKEN" "$ID" > "$CONF" )
  [ "$0" -ef "$ME" ] || cp "$0" "$ME"
  CODE=$(printf '%s' "$TOKEN" | shasum -a 256 | cut -d' ' -f1)
  printf 'Cortex pairing code: %s\nComputer: %s' "$CODE" "$(clean "$(scutil --get ComputerName 2>/dev/null || hostname)")${CORTEX_NOTE:+
$CORTEX_NOTE}" | pbcopy
  echo 'Go back to your AI chat, press Command + V, and send it. It is already copied.'
  echo 'This window goes on by itself when it has answered.'
  OK=''; END=$(( $(date +%s) + 1800 ))
  while [ -z "$OK" ] && [ "$(date +%s)" -lt "$END" ]; do
    printf '{"token":"%s","action":"hello","body":{}}' "$TOKEN" | post cortex_jobs | grep -Eq '"ok": ?true' && OK=1
    [ -n "$OK" ] || sleep 4
  done
  if [ -z "$OK" ]; then echo 'No answer from Cortex yet. Paste the same line again when your AI says it is paired.'; exit 1; fi
  cat > "$PLIST" <<X
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key><array><string>/bin/bash</string><string>$ME</string></array>
  <key>StartInterval</key><integer>120</integer>
  <key>RunAtLoad</key><true/>
</dict></plist>
X
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null; sleep 1
  launchctl bootstrap "gui/$(id -u)" "$PLIST" || { echo 'The Mac did not start the helper. Take a screenshot of this window and send it to your AI chat.'; exit 1; }
  if bash "$ME" && grep -Eq '"ok": ?true' "$DIR/last.txt"; then echo 'Done. This Mac shows on your Cortex now. You can close this window.'; exit 0; fi
  echo "It did not work: $(head -c 300 "$DIR/last.txt")"; exit 1
fi

if [ "$1" != "--print" ]; then
  [ -f "$CONF" ] || { echo 'Not set up yet. Ask your AI for the line to paste.'; exit 2; }
  . "$CONF"
fi
NAME=$(clean "$(scutil --get ComputerName 2>/dev/null || hostname)")
MODEL=$(clean "$(sysctl -n hw.model 2>/dev/null)")
IDLE=$(top -l 2 -n 0 -s 1 | grep "CPU usage" | tail -1 | sed -E 's/.* ([0-9.]+)% idle.*/\1/')
CPU=$(awk -v i="${IDLE:-100}" 'BEGIN{printf "%.1f", 100-i}')
PS=$(sysctl -n hw.pagesize); TOT=$(sysctl -n hw.memsize)
USED=$(vm_stat | awk -v ps="$PS" '/Pages active/{a=$3}/Pages wired/{w=$4}/occupied by compressor/{c=$5}END{gsub("\\.","",a);gsub("\\.","",w);gsub("\\.","",c);printf "%.0f",(a+w+c)*ps}')
MEMT=$(awk -v t="$TOT" 'BEGIN{printf "%.1f", t/1073741824}')
MEMU=$(awk -v u="$USED" 'BEGIN{printf "%.1f", u/1073741824}')
MEMP=$(awk -v u="$USED" -v t="$TOT" 'BEGIN{printf "%.1f", u/t*100}')
read DT DF DP <<< "$(df -k /System/Volumes/Data 2>/dev/null | awk 'NR==2{printf "%.0f %.0f %.1f", $2/1048576, $4/1048576, 100*(1-$4/$2)}')"
BATT=$(clean "$(pmset -g batt 2>/dev/null | grep -Eo '[0-9]+%; [a-z ]+' | head -1 | tr -d ';')")
UP=$(clean "$(uptime | sed -E 's/.*up ([^,]+),.*/\1/')")
TOP=$(ps -Aceo pcpu,comm -r | sed 1d | head -5 | awk '{c=$1;$1="";gsub(/^ /,"");gsub(/["\\]/,"");printf "%s{\"name\":\"%s\",\"cpu\":%s}", (NR>1?",":""), substr($0,1,40), c}')
P="{\"id\":\"${ID:-my-mac}\",\"name\":\"$NAME\",\"model\":\"$MODEL\",\"cpu\":$CPU,\"mem_used_gb\":$MEMU,\"mem_total_gb\":$MEMT,\"mem_pct\":$MEMP,\"disk_total_gb\":${DT:-0},\"disk_free_gb\":${DF:-0},\"disk_pct\":${DP:-0},\"battery\":\"$BATT\",\"uptime\":\"$UP\",\"extra\":{\"kit\":\"2027-01-02-12\"},\"top\":[$TOP]}"
# ---- is there a newer Cortex? Once a day it downloads one line from GitHub. No AI runs, nothing about you is sent, nothing gets installed ----
NF="$DIR/newest.txt"; NT="$DIR/newest-try.txt"
if [ "$1" != "--print" ] && [ -z "$(find "$NF" -mmin -1440 2>/dev/null)" ] && [ -z "$(find "$NT" -mmin -60 2>/dev/null)" ]; then
  date > "$NT"; NV=$(curl -fsL -m 10 https://raw.githubusercontent.com/ThomasCobosBernalDev/cortex-starter/main/VERSION 2>/dev/null | head -c 40 | tr -d '\r\n ')
  [[ "$NV" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{1,4}$ ]] && printf '%s' "$NV" > "$NF"
fi
if [ -n "$(find "$NF" -mmin -2880 2>/dev/null)" ]; then
  NV=$(head -c 40 "$NF"); [[ "$NV" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{1,4}$ ]] && P="${P/\"extra\":\{/\"extra\":{\"newest\":\"$NV\",}"
fi
# ---- how much of each AI plan is used, every 15 minutes ----
if [ -f "$DIR/cortex-usage.py" ] && { [ "$1" = "--print" ] || [ -z "$(find "$DIR/usage-read.txt" -mmin -14 2>/dev/null)" ]; }; then
  date > "$DIR/usage-read.txt"; U=$(/usr/bin/python3 "$DIR/cortex-usage.py" 2>/dev/null)
  case "$U" in '{"usage":'*) P="${P%\}},${U#\{}";; esac
fi
if [ "$1" = "--print" ]; then echo "$P"; exit 0; fi
printf '{"token":"%s","p":%s}' "$TOKEN" "$P" | post cortex_ping > "$DIR/last.txt" 2>&1
