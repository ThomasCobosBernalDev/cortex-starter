#!/usr/bin/env python3
"""Cortex on your phone. Runs on your own computer and answers only on that computer itself (127.0.0.1).
Tailscale carries it to your own devices, never to the internet. Two locks:
  1. Tailscale must say the visitor is the owner's own login. Devices shared in by other people are refused.
  2. The device must be paired once, with a code that is made on the computer and works for 10 minutes.
The database key stays in private/ on the computer. The phone never gets it.

  python3 server.py            run it
  python3 server.py setup URL PUBLISHABLE_KEY HTTPS_PORT   make the private settings once; prints the key's fingerprint
  python3 server.py pair       make a pairing code
  python3 server.py list       paired devices
  python3 server.py off NR     switch one device off (off all = every device)
"""
import hashlib, hmac, json, os, re, secrets, sys, threading, time, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

HERE = os.path.dirname(os.path.abspath(__file__))
PRIV = os.environ.get("CORTEX_PRIVATE", os.path.join(HERE, "private"))
STATE, CONF = os.path.join(PRIV, "devices.json"), os.path.join(PRIV, "config.json")
DAY, COOKIE = 86400, "__Host-cortex"
LOCK = threading.RLock()
WP = re.compile(r"/wp/(?:t/)?[a-z0-9_-]{1,40}\.(?:jpg|png|webp)")
TYPES = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}
SLOTS = threading.BoundedSemaphore(8)

SHIM = """<script>(function(){
  function ask(q){ return fetch("/ask", {method:"POST", headers:{"Content-Type":"application/json","X-Cortex":"1"}, body:JSON.stringify({q:q})}).then(function(r){
    if (r.status === 401 || r.status === 403) { location.reload(); throw {code:"not_paired"}; }
    return r.json().then(function(j){ if (j && j.ok) return {payload:j.rows}; throw {code:"phone_" + r.status, message:"Your Cortex didn't answer."}; }); }); }
  var again = null, mcp = {
    callTool:function(s, t, i){ return t === "execute_sql" ? ask(i.query) : Promise.reject({code:"bad_request"}); },
    watchTool:function(s, t, i, h){ if (t !== "execute_sql") return function(){};
      var go = function(){ if (document.hidden) return; ask(i.query).then(function(r){ h({type:"data", result:{payload:r.payload, cache:{storedAt:Date.now()}}}); }, function(e){ h({type:"error", error:e}); }); };
      again = go; var n = setInterval(go, 45000); document.addEventListener("visibilitychange", go); return function(){ clearInterval(n); document.removeEventListener("visibilitychange", go); }; },
    invalidate:function(){ if (again) again(); return Promise.resolve(); }, listTools:function(){ return Promise.resolve([]); } };
  window.claude = {use:function(n){ return Promise.resolve(n === "mcp" ? mcp : null); }};
})();</script>"""
HEAD = """<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Cortex"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="apple-touch-icon" href="/icon.png"><link rel="icon" href="/icon.png">"""


def sha(x): return hashlib.sha256(x.encode()).hexdigest()


def load(path, default):
    try:
        with open(path, encoding="utf-8") as f: return json.load(f)
    except FileNotFoundError: return default


def save(data):
    os.makedirs(PRIV, mode=0o700, exist_ok=True)
    tmp = STATE + ".%d.tmp" % os.getpid()
    with os.fdopen(os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600), "w") as f: json.dump(data, f)
    os.replace(tmp, STATE)


class FileLock:
    """The pair, list and off commands run beside the server, so both take the same lock."""
    def __enter__(self):
        LOCK.acquire(); os.makedirs(PRIV, mode=0o700, exist_ok=True)
        self.f = open(os.path.join(PRIV, "lock"), "w")
        if os.name == "nt": import msvcrt; msvcrt.locking(self.f.fileno(), msvcrt.LK_LOCK, 1)
        else: import fcntl; fcntl.flock(self.f, fcntl.LOCK_EX)
    def __exit__(self, *a): self.f.close(); LOCK.release()


def state(): return load(STATE, {"devices": [], "code": None})


def new_code():
    abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    code = "".join(secrets.choice(abc) for _ in range(8))
    with FileLock():
        s = state(); s["code"] = {"hash": sha(code), "until": time.time() + 600, "tries": 0}; save(s)
    return code


def try_code(typed):
    """One code pairs one device. Five wrong tries and the code is gone."""
    typed = re.sub(r"[^A-Z0-9]", "", str(typed).upper())[:20]
    with FileLock():
        s = state(); c = s.get("code")
        if not c or c["until"] < time.time(): return None, "There is no code right now. Make a new one on the computer."
        if not hmac.compare_digest(c["hash"], sha(typed)):
            c["tries"] += 1
            if c["tries"] >= 5: s["code"] = None
            save(s); return None, "That code isn't right." if s["code"] else "Too many wrong tries. Make a new code on the computer."
        key = secrets.token_urlsafe(32)
        s["code"] = None; s["devices"].append({"hash": sha(key), "since": time.time(), "last": time.time()}); save(s)
        return key, None


def paired(key):
    if not key: return False
    h, now = sha(key), time.time()
    with LOCK:
        for d in state()["devices"]:
            if hmac.compare_digest(d["hash"], h): return now - d["since"] < 180 * DAY
    return False


def setup(url, pub, port):
    """Reads the owner's login and this Mac's address from Tailscale, and makes the database key here."""
    import subprocess
    if os.path.exists(CONF): sys.exit("private/config.json is already there")
    for exe in ("tailscale", "/usr/local/bin/tailscale", "/opt/homebrew/bin/tailscale", "/Applications/Tailscale.app/Contents/MacOS/Tailscale", r"C:\Program Files\Tailscale\tailscale.exe"):
        try: t = json.loads(subprocess.run([exe, "status", "--json"], capture_output=True, text=True, check=True).stdout); break
        except (OSError, subprocess.CalledProcessError, ValueError): t = None
    if not t: sys.exit("Tailscale didn't answer")
    me, key = t["Self"], secrets.token_hex(32)
    c = {"owner": t["User"][str(me["UserID"])]["LoginName"], "host": me["DNSName"].rstrip(".").lower() + ("" if port == "443" else ":" + port),
         "url": url, "publishable_key": pub, "page_key": key}
    os.makedirs(PRIV, mode=0o700, exist_ok=True); os.chmod(PRIV, 0o700)
    with os.fdopen(os.open(CONF, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as f: json.dump(c, f)
    print("Fingerprint:", sha(key))


def pair_page():
    with open(os.path.join(HERE, "pair.html"), encoding="utf-8") as f: return f.read().replace("<!--HEAD-->", HEAD)


def read_page(url):
    with open(os.path.join(HERE, "cortex.html"), encoding="utf-8") as f: page = f.read()
    hit = re.search(r"<head[^>]*>", page)
    # the starter's page asks which project it belongs to; only the project's name goes along, never a key
    ref = re.match(r"https://([a-z0-9]{20})\.supabase\.co", url)
    start = '<script>try{if(!localStorage.getItem("cx-pid"))localStorage.setItem("cx-pid","%s");localStorage.removeItem("cx-demo")}catch(e){}</script>' % ref[1] if ref else ""
    return ((page[:hit.end()] + HEAD + start + SHIM + page[hit.end():]) if hit else "<!doctype html>" + HEAD + start + SHIM + page).encode()


def ask_database(conf, q):
    req = urllib.request.Request(conf["url"].rstrip("/") + "/rest/v1/rpc/cortex_page", method="POST",
                                 data=json.dumps({"p_key": conf["page_key"], "p_sql": q}).encode(),
                                 headers={"apikey": conf["publishable_key"], "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=35) as r: return json.load(r)


class H(BaseHTTPRequestHandler):
    server_version, sys_version, protocol_version, timeout = "Cortex", "", "HTTP/1.1", 20

    def log_message(self, *a): pass

    def send(self, code, body, kind="application/json", extra=()):
        if isinstance(body, (dict, list)): body = json.dumps(body)
        if isinstance(body, str): body = body.encode()
        self.send_response(code)
        for k, v in [("Content-Type", kind + ("; charset=utf-8" if "image" not in kind else "")), ("Content-Length", str(len(body))),
                     ("X-Content-Type-Options", "nosniff"), ("X-Frame-Options", "DENY"), ("Referrer-Policy", "no-referrer"),
                     ("Cross-Origin-Resource-Policy", "same-origin"), ("Cross-Origin-Opener-Policy", "same-origin"),
                     ("Content-Security-Policy", "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src data: blob:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'")]:
            self.send_header(k, v)
        if not any(k == "Cache-Control" for k, _ in extra): self.send_header("Cache-Control", "no-store")
        for k, v in extra: self.send_header(k, v)
        if code >= 400: self.send_header("Connection", "close"); self.close_connection = True
        self.end_headers()
        if self.command != "HEAD": self.wfile.write(body)

    def owner(self):
        """Tailscale adds the visitor's login to each request and drops any copy a visitor sends."""
        who, host, c = self.headers.get_all("Tailscale-User-Login") or [], self.headers.get_all("Host") or [], self.server.conf
        return len(who) == 1 and hmac.compare_digest(who[0].lower().encode(), c["owner"].lower().encode()) and host == [c["host"]]

    def device(self):
        m = re.findall(r"(?:^|;\s*)" + re.escape(COOKIE) + r"=([A-Za-z0-9_-]{43})(?=;|$)", self.headers.get("Cookie") or "")
        return len(m) == 1 and paired(m[0])

    def do_GET(self):
        if not self.owner(): return self.send(403, "Not allowed.", "text/plain")
        if self.path == "/icon.png": return self.file("icon.png", "image/png")
        if not self.device(): return self.send(200 if self.path == "/" else 401, pair_page() if self.path == "/" else "Not paired.", "text/html" if self.path == "/" else "text/plain")
        if self.path == "/": return self.send(200, self.fresh(), "text/html")
        if WP.fullmatch(self.path): return self.file(self.path[1:], TYPES[self.path.rsplit(".", 1)[1]])
        self.send(404, "Nothing here.", "text/plain")

    do_HEAD = do_GET

    def fresh(self):
        """A newer cortex.html shows up by itself, without a restart."""
        try:
            t = os.path.getmtime(os.path.join(HERE, "cortex.html"))
            if t != self.server.stamp: self.server.page, self.server.stamp = read_page(self.server.conf["url"]), t
        except OSError: pass
        return self.server.page

    def file(self, name, kind):
        try:
            with open(os.path.join(HERE, name), "rb") as f: self.send(200, f.read(), kind, [("Cache-Control", "private, max-age=86400")])
        except OSError: self.send(404, "Nothing here.", "text/plain")

    def do_POST(self):
        if not self.owner(): return self.send(403, {"ok": False})
        # Only this page itself may send: another website can't set this header or this origin.
        if self.headers.get("Origin") != "https://" + self.server.conf["host"] or self.headers.get("X-Cortex") != "1" or self.headers.get("Transfer-Encoding"): return self.send(403, {"ok": False})
        if self.path not in ("/ask", "/pair"): return self.send(404, {"ok": False})
        if self.path == "/ask" and not self.device(): return self.send(401, {"ok": False})
        n = self.headers.get("Content-Length") or ""
        if not re.fullmatch(r"[0-9]{1,6}", n) or int(n) > (200000 if self.path == "/ask" else 200): return self.send(413, {"ok": False})
        try: d = json.loads(self.rfile.read(int(n))); assert isinstance(d, dict)
        except Exception: return self.send(400, {"ok": False})
        if self.path == "/pair":
            key, why = try_code(d.get("code", ""))
            if not key: return self.send(403, {"ok": False, "error": why})
            return self.send(200, {"ok": True}, extra=[("Set-Cookie", "%s=%s; Path=/; Max-Age=%d; Secure; HttpOnly; SameSite=Strict" % (COOKIE, key, 180 * DAY))])
        if not isinstance(d.get("q"), str): return self.send(400, {"ok": False})
        if not SLOTS.acquire(timeout=10): return self.send(503, {"ok": False})
        try: out = self.server.ask(self.server.conf, d["q"])
        except Exception: return self.send(502, {"ok": False})
        finally: SLOTS.release()
        if not (isinstance(out, dict) and out.get("ok")): return self.send(502, {"ok": False})
        self.send(200, {"ok": True, "rows": out.get("rows")})


def make(conf, ask=ask_database, port=8720):
    s = ThreadingHTTPServer(("127.0.0.1", port), H); s.daemon_threads = True
    s.conf, s.ask, s.page, s.stamp = conf, ask, read_page(conf["url"]), os.path.getmtime(os.path.join(HERE, "cortex.html"))
    return s


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["pair"]: print("Pairing code, good for 10 minutes:", new_code())
    elif a[:1] == ["list"]:
        for i, d in enumerate(state()["devices"], 1): print(i, "paired", time.strftime("%b %d, %Y %I:%M %p", time.localtime(d["since"])))
    elif a[:1] == ["off"] and len(a) == 2:
        with FileLock():
            s = state(); n = len(s["devices"]); s["devices"] = [d for i, d in enumerate(s["devices"], 1) if a[1] != "all" and str(i) != a[1]]; save(s)
        print(n - len(s["devices"]), "switched off")
    elif a[:1] == ["setup"] and len(a) == 4: setup(*a[1:])
    elif not a:
        c = load(CONF, None)
        if not c: sys.exit("private/config.json is missing")
        make(c).serve_forever()
    else: sys.exit(__doc__)
