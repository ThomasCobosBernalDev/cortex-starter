#!/bin/bash
# Runs INSIDE the lock. Starts OpenCode's own server on the one allowed port, runs the job, stops the server.
# usage: start.sh BIN PORT args for "opencode"...
O="$1"; P="$2"; shift 2
"$O" serve --hostname 127.0.0.1 --port "$P" >"$TMPDIR/server.log" 2>&1 </dev/null &
V=$!; trap 'kill $V 2>/dev/null' EXIT
for i in $(seq 100); do (exec 3<>/dev/tcp/127.0.0.1/$P) 2>/dev/null && break; sleep 0.1; done
"$O" "$@" --server "http://127.0.0.1:$P"
