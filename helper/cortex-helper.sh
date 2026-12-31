#!/bin/bash
# Cortex computer helper: sends CPU, memory and storage every 2 minutes.
URL='https://YOUR_PROJECT_ID.supabase.co'
KEY='YOUR_PUBLISHABLE_KEY'
TOKEN='YOUR_DEVICE_TOKEN'
ID='my-mac'
clean(){ printf '%s' "$1" | tr -d '"\\' | tr '\n\t' '  ' | cut -c1-60; }
NAME=$(clean "$(scutil --get ComputerName 2>/dev/null || hostname)")
MODEL=$(clean "$(sysctl -n hw.model 2>/dev/null)")
IDLE=$(top -l 2 -n 0 -s 1 | grep "CPU usage" | tail -1 | sed -E 's/.* ([0-9.]+)% idle.*/\1/')
CPU=$(awk -v i="${IDLE:-100}" 'BEGIN{printf "%.1f", 100-i}')
PS=$(sysctl -n hw.pagesize); TOT=$(sysctl -n hw.memsize)
USED=$(vm_stat | awk -v ps="$PS" '/Pages active/{a=$3}/Pages wired/{w=$4}/occupied by compressor/{c=$5}END{gsub("\\.","",a);gsub("\\.","",w);gsub("\\.","",c);printf "%.0f",(a+w+c)*ps}')
MEMT=$(awk -v t="$TOT" 'BEGIN{printf "%.1f", t/1073741824}')
MEMU=$(awk -v u="$USED" 'BEGIN{printf "%.1f", u/1073741824}')
MEMP=$(awk -v u="$USED" -v t="$TOT" 'BEGIN{printf "%.1f", u/t*100}')
read DT DF <<< "$(df -k /System/Volumes/Data 2>/dev/null | awk 'NR==2{printf "%.0f %.0f", $2/1048576, $4/1048576}')"
BATT=$(clean "$(pmset -g batt 2>/dev/null | grep -Eo '[0-9]+%; [a-z ]+' | head -1 | tr -d ';')")
UP=$(clean "$(uptime | sed -E 's/.*up ([^,]+),.*/\1/')")
TOP=$(ps -Aceo pcpu,comm -r | sed 1d | head -5 | awk '{c=$1;$1="";gsub(/^ /,"");gsub(/["\\]/,"");printf "%s{\"name\":\"%s\",\"cpu\":%s}", (NR>1?",":""), substr($0,1,40), c}')
BODY="{\"token\":\"$TOKEN\",\"p\":{\"id\":\"$ID\",\"name\":\"$NAME\",\"model\":\"$MODEL\",\"cpu\":$CPU,\"mem_used_gb\":$MEMU,\"mem_total_gb\":$MEMT,\"mem_pct\":$MEMP,\"disk_total_gb\":${DT:-0},\"disk_free_gb\":${DF:-0},\"battery\":\"$BATT\",\"uptime\":\"$UP\",\"thermal\":\"nominal\",\"top\":[$TOP]}}"
curl -s -m 20 -X POST "$URL/rest/v1/rpc/cortex_ping" -H "apikey: $KEY" -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d "$BODY" > ~/cortex/last.txt 2>&1
