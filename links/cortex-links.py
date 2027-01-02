#!/usr/bin/env python3
"""Cortex: opens one saved link and writes what is in it as plain files, so an AI can read it. Uses no AI itself.
Windows and Mac. Started by the job runner.
  cortex-links.py --setup              gets the free helper programs (yt-dlp, ffmpeg, speech to text) into Cortex/links
  cortex-links.py --update             newest yt-dlp, because video sites change often
  cortex-links.py --ready              exit code 0 when it can open links
  cortex-links.py URL JOB_FOLDER       fills JOB_FOLDER/input with info.txt, page.txt, transcript.txt, comments.txt, frames/
No cookies, sign-ins or accounts. What comes back is only ever data: nothing from it is run."""
import glob, html, html.parser, http.client, ipaddress, json, os, re, shutil, socket, subprocess, sys, tempfile, time
import signal, urllib.parse, urllib.request

WIN = os.name == 'nt'
HOME = os.path.expanduser('~')
BASE = os.path.join(HOME, 'Cortex', 'links')
VENV = os.path.join(BASE, 'env')
PY = os.path.join(VENV, 'Scripts', 'python.exe') if WIN else os.path.join(VENV, 'bin', 'python')
MODEL = os.path.join(BASE, 'speech-model')
VIDEO = ('youtube.com', 'youtu.be', 'instagram.com', 'facebook.com', 'fb.watch', 'tiktok.com', 'x.com', 'twitter.com', 'vimeo.com')
FETCH_SECONDS, LONG_VIDEO, MOST_STILLS = 480, 5400, 30
# the programs never get a key or password from your environment
ENV = {k: v for k, v in os.environ.items() if not re.search(r'(KEY|TOKEN|SECRET|PASSWORD)', k, re.I)}
if not WIN:
    ENV['PATH'] = '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin'
SPEECH_CODE = """import sys
import numpy
from faster_whisper import WhisperModel
m = WhisperModel(sys.argv[2], device='cpu', compute_type='int8', cpu_threads=4, local_files_only=True)
sound = numpy.fromfile(sys.argv[1], dtype='<i2').astype('float32') / 32768
for s in m.transcribe(sound, beam_size=1, vad_filter=True)[0]:
    print('%.1f' % s.start, s.text.strip().encode('ascii', 'xmlcharrefreplace').decode(), flush=True)
"""


# ---- the helper programs ----
def pip_has(name):
    return bool(glob.glob(os.path.join(VENV, 'Lib' if WIN else 'lib/python*', 'site-packages', name)))


def ytdlp_program():
    if pip_has('yt_dlp'):
        return [PY, '-I', '-m', 'yt_dlp']
    own = os.path.join(BASE, 'yt-dlp')
    return [own] if os.path.exists(own) else None


def ffmpeg_program():
    found = glob.glob(os.path.join(VENV, 'Lib' if WIN else 'lib/python*', 'site-packages', 'imageio_ffmpeg', 'binaries', 'ffmpeg*'))
    return next((x for x in found if not x.endswith('.md')), None) or shutil.which('ffmpeg', path=ENV.get('PATH'))


def js_program():
    """YouTube needs one of these two. deno comes with --setup."""
    own = os.path.join(VENV, 'Scripts' if WIN else 'bin', 'deno.exe' if WIN else 'deno')
    if os.path.exists(own):
        return ['--js-runtimes', 'deno:' + own]
    node = shutil.which('node', path=ENV.get('PATH'))
    return ['--js-runtimes', 'node:' + node] if node else []


def ready():
    return bool(ytdlp_program() and ffmpeg_program())


def setup(update=False):
    os.makedirs(BASE, exist_ok=True)
    def run(what, *a):
        print('  ' + what + '...', flush=True)
        return subprocess.run(a, stdin=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=dict(ENV, HF_HUB_DISABLE_XET='1')).returncode == 0
    if not os.path.exists(PY) and not run('making a folder for it', sys.executable, '-m', 'venv', VENV):
        return 'this Python could not make its own folder'
    pip = [PY, '-I', '-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', '--upgrade', '--only-binary=:all:']
    if sys.version_info >= (3, 11):
        run('getting yt-dlp', *pip, 'yt-dlp[default]')
    elif sys.platform == 'darwin':  # the Python that comes with a Mac is too old for it, so this is yt-dlp's own Mac program
        print('  getting yt-dlp...', flush=True)
        to = os.path.join(BASE, 'yt-dlp')
        try:
            with urllib.request.urlopen('https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos', timeout=120) as r, open(to + '.new', 'wb') as f:
                shutil.copyfileobj(r, f)
            os.chmod(to + '.new', 0o755)
            os.replace(to + '.new', to)
        except OSError as x:
            print('  it could not be downloaded: %s' % x)
    run('getting deno', *pip, 'deno')
    if not update:
        run('getting ffmpeg', *pip, 'imageio-ffmpeg')
        if run('getting speech to text, for videos without captions', *pip, 'faster-whisper') and not os.path.exists(os.path.join(MODEL, 'model.bin')):
            run('getting its speech model (about 150 MB)', PY, '-I', '-c', "import sys; from faster_whisper import download_model; download_model('base', output_dir=sys.argv[1])", MODEL)
    return '' if ready() else 'yt-dlp or ffmpeg is missing'


# ---- running a program with a time limit ----
def stop(p):
    if WIN:
        subprocess.run(['taskkill', '/T', '/F', '/PID', str(p.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return
    for s in (signal.SIGTERM, signal.SIGKILL):
        try:
            os.killpg(p.pid, s)
            p.wait(10)
            return
        except subprocess.TimeoutExpired:
            continue
        except OSError:
            return


def run_for(cmd, cwd, end, most=0, stdout=None):
    """Runs one fetch program. Stops it when time is up or its folder grows past the limit. Returns code, output, errors."""
    env = dict(ENV, PYTHONIOENCODING='utf8') if WIN else dict(ENV, HOME=cwd)
    extra = {'creationflags': 0x08000000} if WIN else {'start_new_session': True}
    with tempfile.TemporaryFile('w+', errors='replace', encoding='utf8') as o, tempfile.TemporaryFile('w+', errors='replace', encoding='utf8') as e:
        p = subprocess.Popen(cmd, cwd=cwd, env=env, stdin=subprocess.DEVNULL, stdout=stdout or o, stderr=e, **extra)
        why = ''
        try:
            while p.poll() is None and not why:
                if time.time() > end:
                    why = 'out of time'
                elif most and sum(os.path.getsize(x) for x in glob.glob(os.path.join(glob.escape(cwd), 'media*')) if os.path.exists(x)) > most:
                    why = 'file too big'
                else:
                    time.sleep(0.2)
        finally:
            if p.poll() is None:
                stop(p)
                try:
                    p.wait(10)
                except subprocess.TimeoutExpired:
                    pass
        o.seek(0)
        e.seek(0)
        return (1 if why else p.returncode), o.read(), why or e.read()


# ---- only public addresses, so a link can never reach into your home network ----
def public_ip(text):
    ip = ipaddress.ip_address(text.split('%')[0])
    if ip.version == 6 and (ip not in ipaddress.ip_network('2000::/3') or ip.sixtofour or ip.teredo):
        return False
    return ip.is_global and not ip.is_multicast


def public_connect(address, timeout=20, source_address=None):
    """Checks the exact address it connects to, so redirects and changing DNS are covered too."""
    ips = [x[4][0] for x in socket.getaddrinfo(address[0], address[1], type=socket.SOCK_STREAM)]
    if not ips or not all(public_ip(x) for x in ips):
        raise RuntimeError('address is not public')
    for n, ip in enumerate(ips):
        try:
            return socket.create_connection((ip, address[1]), min(timeout, 20) if isinstance(timeout, (int, float)) else 20)
        except OSError:
            if n == len(ips) - 1:
                raise


class PublicHTTP(http.client.HTTPConnection):
    def __init__(self, *a, **k):
        super().__init__(*a, **k)
        self._create_connection = public_connect


class PublicHTTPS(http.client.HTTPSConnection):
    def __init__(self, *a, **k):
        super().__init__(*a, **k)
        self._create_connection = public_connect


class OpenHTTP(urllib.request.HTTPHandler):
    def http_open(self, req):
        return self.do_open(PublicHTTP, req)


class OpenHTTPS(urllib.request.HTTPSHandler):
    def https_open(self, req):
        return self.do_open(PublicHTTPS, req)


class WebOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_link(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def check_link(url):
    """Returns the host name, or raises."""
    if not isinstance(url, str) or len(url) > 3000 or re.search(r'[\x00-\x20\x7f]', url):
        raise RuntimeError('not a usable address')
    u = urllib.parse.urlsplit(url)
    if u.scheme.lower() not in ('http', 'https') or not u.hostname or u.username is not None or u.password is not None:
        raise RuntimeError('only plain http and https addresses are allowed')
    return u.hostname.lower().rstrip('.')


# ---- a normal page ----
class PageText(html.parser.HTMLParser):
    SKIP = {'script', 'style', 'noscript', 'template', 'svg', 'head'}
    BLOCK = {'p', 'div', 'br', 'li', 'ul', 'ol', 'tr', 'table', 'section', 'article', 'header', 'footer', 'nav', 'main', 'aside', 'pre',
             'blockquote', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'dt', 'dd', 'form', 'hr'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.skip, self.title, self.in_title, self.about = [], None, '', False, ''

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'title' and not self.title:
            self.in_title = True
        elif tag == 'meta' and (a.get('name') or a.get('property') or '').lower() in ('description', 'og:description') and not self.about:
            self.about = a.get('content') or ''
        elif tag == 'body':
            self.skip = None
        elif self.skip is None and tag in self.SKIP:
            self.skip = tag
        elif self.skip is None and tag in self.BLOCK:
            self.out.append('\n')

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag == self.skip:
            self.skip = None
        elif self.skip is None and tag in self.BLOCK:
            self.out.append('\n')

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        elif self.skip is None:
            self.out.append(re.sub(r'\s+', ' ', data))


def write_text(path, text):
    with open(path, 'w', encoding='utf8', errors='replace') as f:
        f.write(text)


def fetch_page(url, tmp, end):
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}), OpenHTTP, OpenHTTPS, WebOnly)
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
                                               'Accept': 'text/html,text/plain;q=0.9,*/*;q=0.5', 'Accept-Language': 'en'})
    data = b''
    with opener.open(req, timeout=20) as r:
        kind, charset, final = r.headers.get_content_type(), r.headers.get_content_charset(), r.geturl()
        if not (kind.startswith('text/') or kind in ('application/xhtml+xml', 'application/json', 'application/xml')):
            raise RuntimeError('not a text page (%s)' % kind[:60])
        while len(data) < 5000000 and time.time() < end:
            part = r.read1(65536)
            if not part:
                break
            data += part
    if not charset:
        m = re.search(rb'charset=["\']?([A-Za-z0-9_-]+)', data[:3000])
        charset = m.group(1).decode() if m else 'utf8'
    try:
        text = data[:5000000].decode(charset, 'replace')
    except LookupError:
        text = data[:5000000].decode('utf8', 'replace')
    title = about = ''
    if 'html' in kind:
        p = PageText()
        p.feed(text)
        p.close()
        text, title, about = ''.join(p.out), ' '.join(p.title.split()), ' '.join(p.about.split())
    text = re.sub(r'\n{3,}', '\n\n', '\n'.join(x.strip() for x in text.splitlines())).strip()[:200000]
    write_text(os.path.join(tmp, 'page.txt'), text + '\n')
    write_text(os.path.join(tmp, 'info.txt'), 'Title: %s\nAddress: %s\nDescription: %s\n' % (title, final, about[:2000]))
    return 'page, %d characters' % len(text)


# ---- a video ----
def ytdlp(args, cwd, end, most=0):
    base = ytdlp_program() + ['--ignore-config', '--no-plugin-dirs', '--no-cookies', '--no-cookies-from-browser', '--no-cache-dir', '--no-remote-components', '--no-playlist',
                              '--playlist-items', '1', '--use-extractors', 'all,-generic', '--proxy', '', '--socket-timeout', '15', '--retries', '2', '--no-progress', '--no-warnings'] + js_program()
    code, out, err = run_for(base + args, cwd, end, most)
    if code:
        bad = [x for x in err.splitlines() if 'ERROR' in x] or err.splitlines() or ['no reason given']
        raise RuntimeError(re.sub(r'https?://\S+', '(address)', bad[-1])[:250])
    return out


def caption_choice(info):
    """(language, automatic?) in the order: English by hand, English automatic, any by hand, original automatic."""
    hand = [x for x, v in (info.get('subtitles') or {}).items() if v and x != 'live_chat' and re.match(r'^[A-Za-z0-9_-]+$', x)]
    auto = [x for x, v in (info.get('automatic_captions') or {}).items() if v and re.match(r'^[A-Za-z0-9_-]+$', x)]
    orig = [x for x in auto if x.endswith('-orig')]
    def english(names):
        return sorted((x for x in names if re.match(r'en([-_]|$)', x, re.I)), key=lambda x: (x != 'en-orig', x != 'en', x))
    pick = [(x, False) for x in english(hand)] + [(x, True) for x in english(auto)] + [(x, False) for x in hand] + [(x, True) for x in orig]
    return pick[0] if pick else None


def clock(s):
    return '%d:%02d:%02d' % (s // 3600, s // 60 % 60, s % 60) if s >= 3600 else '%d:%02d' % (s // 60, s % 60)


def timed_text(rows):
    """(seconds, words) rows as text with a time mark about every 30 seconds."""
    out, mark = [], None
    for at, words in rows:
        if mark is None or at - mark >= 30:
            out.append('\n[%s] ' % clock(int(at)))
            mark = at
        out.append(words + ' ')
    return ''.join(out).replace(' \n', '\n').strip()


def caption_rows(text):
    rows, at, inside = [], 0, False
    for raw in text.splitlines():
        m = re.match(r'(?:(\d+):)?(\d+):(\d+)[.,]\d+ +-->', raw)
        if m:
            at, inside = int(m.group(1) or 0) * 3600 + int(m.group(2)) * 60 + int(m.group(3)), True
            continue
        if not raw:
            inside = False
        line = ' '.join(html.unescape(re.sub(r'<[^>]*>', '', raw)).split())
        if inside and line and line not in [w for _, w in rows[-2:]]:
            rows.append((at, line))
    return rows


def comment_text(info, comments):
    """Pinned first, then the creator's, then the top 20 by likes."""
    mine = {str(info[k]) for k in ('channel_id', 'uploader_id', 'channel') if info.get(k)}
    def creator(c):
        return bool(c.get('author_is_uploader')) or str(c.get('author_id')) in mine or str(c.get('author')) in mine
    def show(c):
        likes = c.get('like_count')
        return '- %s (%s%s%s): %s' % (c.get('author') or '?', 'creator' if creator(c) else 'viewer', ', a reply' if c.get('parent') not in (None, 'root') else '',
                                      ', %s likes' % likes if likes else '', str(c.get('text')).strip().replace('\n', '\n  '))
    good = [c for c in comments if isinstance(c, dict) and c.get('text')]
    pinned = [c for c in good if c.get('is_pinned')]
    own = [c for c in good if creator(c) and c not in pinned]
    rest = sorted((c for c in good if c not in pinned and c not in own and c.get('parent') in (None, 'root')), key=lambda c: -(c.get('like_count') or 0))[:20]
    parts = [(t, x) for t, x in (('PINNED', pinned), ('BY THE CREATOR', own), ('TOP COMMENTS', rest)) if x]
    return '\n\n'.join(t + '\n' + '\n'.join(show(c) for c in x) for t, x in parts), len(pinned), len(own), len(rest)


def pick_stills(shots, secs):
    """shots: (seconds, small gray picture). Returns the moments worth a still: real changes first, spread out, then even ones."""
    def far(a, b):
        return sum(abs(x - y) for x, y in zip(a, b)) / len(a)
    good = []
    for n, (at, p) in enumerate(shots):
        mid = sum(p) / len(p)
        if far(p, [mid] * len(p)) < 3:  # black or one flat color
            continue
        good.append((far(p, shots[n - 1][1]) if n else 99, at, p))
    gap, picked = max(1, secs / 90), []
    def take(at, p, alike):
        if all(abs(at - t) >= gap and far(p, q) > alike for t, q in picked):
            picked.append((at, p))
    for most in (3, 6):  # first at most 3 in every tenth of the video, then up to 6
        for change, at, p in sorted(good, key=lambda x: -x[0]):
            part = int(at * 10 / secs)
            if len(picked) < MOST_STILLS and change > 5 and sum(int(t * 10 / secs) == part for t, _ in picked) < most:
                take(at, p, 5)
    few = min(12, max(1, int(secs / 2)))
    for alike in (2, -1):
        if len(picked) < (few if alike > 0 else min(few, 4)):
            for i in range(few):
                want = secs * (i + 0.5) / few
                if good and len(picked) < few:
                    _, at, p = min(good, key=lambda x: abs(x[1] - want))
                    take(at, p, alike)
    return sorted(t for t, _ in picked)


def one_file(folder, pattern):
    return next(iter(sorted(glob.glob(os.path.join(glob.escape(folder), pattern)))), None)


def fetch_video(url, tmp, end):
    if not ready():
        raise RuntimeError('the video programs are not installed')
    ffmpeg = ffmpeg_program()
    work_dir = os.path.join(tmp, 'work')
    os.makedirs(work_dir)
    info = json.loads(ytdlp(['-J', '--', url], work_dir, min(end, time.time() + 75)))
    for _ in range(3):
        if info.get('entries'):
            info = info['entries'][0] or {}
    if not info.get('formats') and not info.get('url'):
        raise RuntimeError('no video found at this address')
    ij = os.path.join(work_dir, 'info.json')
    with open(ij, 'w') as f:
        json.dump(info, f)
    secs, notes, did = info.get('duration') or 0, [], []
    live = bool(info.get('is_live'))

    def save_info():
        day = str(info.get('upload_date') or '')
        rows = [('Title', info.get('title')), ('Channel', info.get('channel') or info.get('uploader')), ('Length', clock(int(secs)) if secs else 'not known'),
                ('Uploaded', '-'.join((day[:4], day[4:6], day[6:])) if len(day) == 8 else day), ('Address', info.get('webpage_url') or url)]
        write_text(os.path.join(tmp, 'info.txt'), ''.join('%s: %s\n' % (k, v or 'not known') for k, v in rows)
                   + ''.join('Note: %s\n' % x for x in notes) + '\nFull description or caption:\n' + str(info.get('description') or '(none)') + '\n')
    save_info()
    text, pick = '', caption_choice(info)
    if pick:
        try:
            ytdlp(['--load-info-json', ij, '--skip-download', '--write-auto-subs' if pick[1] else '--write-subs', '--sub-langs', '^%s$' % pick[0],
                   '--sub-format', 'vtt/best', '--convert-subs', 'vtt', '--ffmpeg-location', ffmpeg, '-o', 'caps.%(ext)s'], work_dir, min(end, time.time() + 45))
            f = one_file(work_dir, 'caps*.vtt')
            if f:
                with open(f, encoding='utf8', errors='replace') as h:
                    text = timed_text(caption_rows(h.read()))
            if text:
                write_text(os.path.join(tmp, 'transcript.txt'), text + '\n')
                did.append('transcript from %s captions (%s)' % ('automatic' if pick[1] else 'manual', pick[0]))
        except (RuntimeError, OSError) as x:
            notes.append('captions could not be read: %s' % x)
    try:
        more = info
        if 'youtube' in str(info.get('extractor')).lower():
            more = json.loads(ytdlp(['-J', '--write-comments', '--extractor-args', 'youtube:comment_sort=top;max_comments=60,40,20,2', '--', info.get('webpage_url') or url],
                                    work_dir, min(end, time.time() + 60)))
        said, pinned, own, rest = comment_text(info, more.get('comments') or [])
        if said:
            write_text(os.path.join(tmp, 'comments.txt'), said + '\n')
            did.append('comments: %d pinned, %d by the creator, %d top' % (pinned, own, rest))
        elif more.get('comment_count') == 0:
            notes.append('there are no comments')
        else:
            notes.append('comments could not be read without signing in, or they are turned off')
    except (RuntimeError, OSError, ValueError) as x:
        notes.append('comments could not be read: %s' % str(x)[:200])
    save_info()

    def length(path):
        _, _, err = run_for([ffmpeg, '-nostdin', '-hide_banner', '-protocol_whitelist', 'file', '-i', 'file:' + path], work_dir, min(end, time.time() + 15))
        m = re.search(r'Duration: (\d+):(\d+):(\d+)', err)
        return int(m.group(1)) * 3600 + int(m.group(2)) * 60 + int(m.group(3)) if m else 0

    def get(name, pick_format, most):
        ytdlp(['--load-info-json', ij, '--max-filesize', str(most), '--ffmpeg-location', ffmpeg, '--fixup', 'never', '-o', 'media-%s.%%(ext)s' % name] + pick_format, work_dir, end, most)
        f = one_file(work_dir, 'media-%s.*' % name)
        if not f:
            raise RuntimeError('file too big or not there')
        return f

    def check_length(path):
        now = secs or length(path)
        if not 0 < now <= LONG_VIDEO:
            raise RuntimeError('length is not known or over 90 minutes')
        return now

    def stills():
        v = get('video', ['-f', 'bv*[filesize<290M]/bv*[filesize_approx<290M]/bv*/b', '-S', 'res:720,+size,+br'], 300000000)
        long = check_length(v)
        small = os.path.join(work_dir, 'small.gray')
        # long videos: only the key pictures (one every few seconds), which is quick. Short ones: two a second.
        fast, speed = (['-skip_frame', 'nokey'], '') if long > 240 else ([], 'fps=2,')
        code, _, err = run_for([ffmpeg, '-nostdin', '-hide_banner', '-protocol_whitelist', 'file'] + fast + ['-i', 'file:' + v, '-an', '-vf', speed + 'scale=48:48,format=gray,showinfo',
                               '-fps_mode', 'passthrough', '-f', 'rawvideo', 'file:' + small], work_dir, end)
        if code:
            raise RuntimeError('the video could not be looked through')
        times = [float(x) for x in re.findall(r'\bpts_time: *([0-9.]+)', err)]
        with open(small, 'rb') as f:
            shots = [(t, f.read(2304)) for t in times]
        shots = [x for x in shots if len(x[1]) == 2304]
        frames = os.path.join(tmp, 'frames')
        os.makedirs(frames)
        for at in pick_stills(shots, max(long, 1)):
            run_for([ffmpeg, '-nostdin', '-v', 'error', '-protocol_whitelist', 'file', '-ss', '%.3f' % at, '-i', 'file:' + v, '-frames:v', '1', '-vf',
                     "scale=w='min(1280,iw)':h='min(1280,ih)':force_original_aspect_ratio=decrease", '-q:v', '3',
                     'file:' + os.path.join(frames, '%02dm%02ds.jpg' % (at // 60, at % 60))], work_dir, min(end, time.time() + 20))
        did.append('%d stills' % len(os.listdir(frames)))
        os.remove(v)
        return long

    def speech():
        if not (pip_has('faster_whisper') and os.path.exists(os.path.join(MODEL, 'model.bin'))):
            raise RuntimeError('speech to text is not installed')
        a = get('audio', ['-f', 'ba/b', '-S', 'abr:64,+size,+br'], 60000000)
        check_length(a)
        raw, part = os.path.join(work_dir, 'sound.raw'), os.path.join(work_dir, 'speech.txt')
        code, _, err = run_for([ffmpeg, '-nostdin', '-v', 'error', '-protocol_whitelist', 'file', '-i', 'file:' + a, '-vn', '-ac', '1', '-ar', '16000',
                                '-t', str(LONG_VIDEO), '-f', 's16le', 'file:' + raw], work_dir, end)
        if code:
            raise RuntimeError('there is no sound, or it could not be read')
        with open(part, 'w') as o:
            code, _, err = run_for([PY, '-I', '-c', SPEECH_CODE, raw, MODEL], work_dir, end - 5, stdout=o)
        with open(part, errors='replace') as f:
            rows = [(float(m.group(1)), html.unescape(m.group(2))) for m in (re.match(r'(\d+\.\d) (.+)', x) for x in f) if m]
        if rows:
            write_text(os.path.join(tmp, 'transcript.txt'), timed_text(rows) + '\n')
            did.append('transcript made from the sound')
            notes.append('the transcript was made by speech to text, so names can be wrong')
        if code:
            notes.append('speech to text stopped early%s: %s' % (', the transcript ends at ' + clock(int(rows[-1][0])) if rows else '', (err.strip().splitlines() or ['?'])[-1][:200]))
        elif not rows:
            notes.append('no speech found in the sound')

    if live or secs > LONG_VIDEO:
        notes.append(('live video' if live else 'video is over 90 minutes') + ', no stills' + ('' if text else ' and no transcript'))
    else:
        try:
            secs = stills()
        except (RuntimeError, OSError, ValueError) as x:
            notes.append('no stills: %s' % x)
        save_info()
        if not text:
            try:
                speech()
            except (RuntimeError, OSError, ValueError) as x:
                notes.append('no transcript: %s' % x)
    save_info()
    return 'video, ' + ', '.join(did + notes)


def fetch_link(url, folder):
    """Fills folder/input. Returns a short line for the log. Raises when nothing could be fetched."""
    end = time.time() + FETCH_SECONDS
    host = check_link(url)
    target = os.path.join(folder, 'input')
    if os.path.islink(target):
        raise RuntimeError('input is a link')
    for x in socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM):
        if not public_ip(x[4][0]):
            raise RuntimeError('address is not public')
    with tempfile.TemporaryDirectory(prefix='cortex-fetch-', **({'ignore_cleanup_errors': True} if sys.version_info >= (3, 10) else {})) as tmp:
        said, why = None, ''
        if any(host == v or host.endswith('.' + v) for v in VIDEO):
            try:
                said = fetch_video(url, tmp, end)
            except (RuntimeError, OSError, ValueError) as x:
                why = 'video not readable: %s' % x
        if not said:
            try:
                said = fetch_page(url, tmp, end)
            except Exception as x:
                raise RuntimeError('; '.join(y for y in (why, 'page not readable: %s' % str(x)[:200]) if y))
            if why:
                said = why + '; ' + said
                with open(os.path.join(tmp, 'info.txt'), 'a', encoding='utf8') as f:
                    f.write('Note: %s. Only the page text was saved.\n' % why)
        about = os.path.join(tmp, 'info.txt')
        with open(about, encoding='utf8') as f:
            rest = f.read()
        write_text(about, 'Saved link: %s\n' % url + rest)
        os.makedirs(target, exist_ok=True)
        for n in ('info.txt', 'transcript.txt', 'comments.txt', 'page.txt', 'frames.txt', 'frames'):
            a, b = os.path.join(tmp, n), os.path.join(target, n)
            if os.path.isdir(b) and not os.path.islink(b):
                shutil.rmtree(b)
            elif os.path.lexists(b):
                os.remove(b)
            if os.path.exists(a):
                shutil.move(a, b)
        # the full path of every still, for AIs that can't list a folder
        frames = os.path.join(target, 'frames')
        names = sorted((int(m.group(1)), int(m.group(2)), m.group(0)) for m in (re.fullmatch(r'(\d+)m(\d\d)s\.jpg', n) for n in (os.listdir(frames) if os.path.isdir(frames) else ())) if m)
        if names:
            write_text(os.path.join(target, 'frames.txt'), ''.join('%s %s\n' % (clock(m * 60 + s), os.path.join(os.path.abspath(frames), n)) for m, s, n in names))
    return said


if __name__ == '__main__':
    a = sys.argv[1:]
    if a in (['--setup'], ['--update']):
        bad = setup(a == ['--update'])
        print('  ' + ('It is not ready: ' + bad if bad else 'Ready. Saved links and videos are read by themselves now.'))
        sys.exit(1 if bad else 0)
    if a == ['--ready']:
        sys.exit(0 if ready() else 1)
    if len(a) != 2 or not os.path.isdir(a[1]):
        sys.exit('usage: cortex-links.py URL JOB_FOLDER')
    try:
        print(fetch_link(a[0], a[1]).encode('ascii', 'replace').decode())
    except Exception as x:
        print(('not fetched: %s' % x).encode('ascii', 'replace').decode()[:600])
        sys.exit(1)
