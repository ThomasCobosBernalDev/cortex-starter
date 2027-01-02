#!/bin/bash
# Starts one DeepSeek job (OpenCode, free model) inside a lock: it only sees its job folder and its own state folder.
# usage: run-locked.sh JOB_FOLDER STATE_FOLDER run --auto --format json [-s SESSION] < prompt
#    or, to test the lock: run-locked.sh JOB_FOLDER STATE_FOLDER --cmd COMMAND...
S="$(cd "$(dirname "$0")" && pwd -P)"; J="$(cd "$1" && pwd -P)"; T="$(cd "$2" && pwd -P)"; shift 2; mkdir -p "$T/tmp"; cd "$J" || exit 1
B="$HOME/.opencode/bin"
P=$(/usr/bin/python3 -c 'import socket;s=socket.socket();s.bind(("127.0.0.1",0));print(s.getsockname()[1])')
if [ "$1" = --cmd ]; then shift; else set -- /bin/bash "$S/config/start.sh" "$B/opencode" "$P" "$@"; fi
exec /usr/bin/env -i HOME="$T" TMPDIR="$T/tmp" PATH=/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin LANG=en_US.UTF-8 SHELL=/bin/zsh \
  OPENCODE_CONFIG_DIR="$S/config" OPENCODE_CONFIG="$S/config/opencode.json" OPENCODE_CONFIG_PROJECT_DISABLE=1 \
  OPENCODE_MODELS_PATH="$S/config/models.json" OPENCODE_DISABLE_MODELS_FETCH=1 OPENCODE_DISABLE_AUTOUPDATE=1 OPENCODE_DISABLE_CLAUDE_CODE=1 \
  OPENCODE_PASSWORD="$(/usr/bin/uuidgen)" \
  /usr/bin/sandbox-exec -D JOB="$J" -D STATE="$T" -D CONF="$S/config" -D BIN="$B" -D PORT="localhost:$P" -f "$S/deepseek.sb" "$@"
