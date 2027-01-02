#!/usr/bin/python3
"""Cortex: how much of the Claude, ChatGPT, Gemini and Grok plans is used, read from their own programs on this Mac.
Started by cortex-helper.sh every 15 minutes. Sends no prompt to any AI, so reading costs nothing. Prints one line of JSON:
{"usage": [...], "tokens": [...], "ai_tokens": [...]}. An AI that is missing or signed out is left out, never sent as 0.
  cortex-usage.py            what the helper sends
  cortex-usage.py --why      also says in plain words what could not be read"""
import datetime, glob, json, os, queue, re, signal, subprocess, sys, tempfile, threading, time

KIT = '2027-01-02-12'  # version of this script
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
import importlib.util
_s = importlib.util.spec_from_file_location('cortex_jobs', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cortex-jobs.py'))
jobs = importlib.util.module_from_spec(_s)
_s.loader.exec_module(jobs)


def unix(t):
    if t is None:
        return None
    if isinstance(t, (int, float)):
        return int(t)
    return int(datetime.datetime.fromisoformat(re.sub(r'\.\d+', '', str(t)).replace('Z', '+00:00')).timestamp())


def row(ai, win, pct, resets):
    r = {'ai': ai, 'win': win, 'pct': round(min(100.0, max(0.0, float(pct))), 1)}
    try:
        at = unix(resets)
    except ValueError:
        at = None
    if at:
        r['resets_at'] = at
    return r


def ask(cmd, limit=40):
    """Runs a program's own free usage command and returns what it printed."""
    p = subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, start_new_session=True, cwd=tempfile.gettempdir(), env=jobs.ENV)
    try:
        return p.communicate(timeout=limit)[0]
    except subprocess.TimeoutExpired:
        raise RuntimeError('took too long')
    finally:
        jobs.stop(p)


def window(mins):
    return '5h' if mins <= 600 else 'week' if mins <= 11000 else 'month'


def read_chatgpt(exe):
    p = subprocess.Popen([exe, 'app-server'], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, start_new_session=True, env=jobs.ENV, cwd=tempfile.gettempdir())
    try:
        q, end = queue.Queue(), time.time() + 30
        threading.Thread(target=lambda: [q.put(l) for l in p.stdout], daemon=True).start()
        for o in ({'id': 1, 'method': 'initialize', 'params': {'clientInfo': {'name': 'cortex', 'version': '1'}}}, {'method': 'initialized'}, {'id': 2, 'method': 'account/rateLimits/read'}):
            p.stdin.write(json.dumps(o) + '\n')
            p.stdin.flush()
        while time.time() < end:
            try:
                m = json.loads(q.get(timeout=1))
            except (queue.Empty, ValueError):
                continue
            if m.get('id') == 2:
                lim = (m.get('result') or {}).get('rateLimits') or {}
                return [row('chatgpt', window(w['windowDurationMins']), w['usedPercent'], w.get('resetsAt')) for w in (lim.get('primary'), lim.get('secondary'))
                        if w and w.get('windowDurationMins') and w.get('usedPercent') is not None]
        return []
    finally:
        jobs.stop(p)


def reset_time(text, now=None):
    """"Dec 31 at 9am (America/Chicago)", "Jan 7, 2027 at 9am" or "5:09am", as unix seconds, else None."""
    m = re.match(r'(?:([A-Z][a-z]{2}) (\d{1,2})(?:, (\d{4}))?(?:,? at|,) )?(\d{1,2})(?::(\d\d))?\s*([ap]m)(?: \(([\w/+-]+)\))?', text)
    if not m:
        return None
    mon, day, year, h, mi, ap, tz = m.groups()
    zone = None
    if tz:
        try:
            from zoneinfo import ZoneInfo
            zone = ZoneInfo(tz)
        except Exception:
            return None
    now = now or datetime.datetime.now(zone).astimezone(zone)
    t = now.replace(hour=int(h) % 12 + (12 if ap == 'pm' else 0), minute=int(mi or 0), second=0, microsecond=0)
    if mon:
        t = t.replace(year=int(year or t.year), month='JanFebMarAprMayJunJulAugSepOctNovDec'.index(mon) // 3 + 1, day=int(day))
        if not year and t < now - datetime.timedelta(days=180):  # a reset in January, read in December
            t = t.replace(year=t.year + 1)
    elif t < now - datetime.timedelta(minutes=5):
        t += datetime.timedelta(days=1)
    return int(t.timestamp())


def read_claude(exe):
    o = json.loads(ask([exe, '-p', '/usage', '--output-format', 'json', '--no-session-persistence', '--strict-mcp-config'], 60))
    if o.get('num_turns') or o.get('total_cost_usd') or o.get('modelUsage'):
        raise RuntimeError('the check used tokens, so it was not used')
    out = []
    for label, win in (('Current session', '5h'), ('Current week (all models)', 'week')):
        m = re.search('^' + re.escape(label) + r': (\d+(?:\.\d+)?)% used(.*)$', o.get('result') or '', re.M)
        if m:
            at = re.search(r'resets (.+)', m.group(2))
            out.append(row('claude', win, m.group(1), reset_time(at.group(1)) if at else None))
    return out


def read_gemini(exe):
    t = ask([exe, 'usage', '--json'])
    u, out = json.loads(t[t.index('{'):]), []
    for g in ((u.get('command') or {}).get('data') or {}).get('groups') or []:
        if not str(g.get('name')).startswith('Gemini'):  # the other group is for Claude and GPT inside Google's app
            continue
        for b in g.get('buckets') or []:
            win = {'weekly': 'week', '5h': '5h'}.get(b.get('window'))
            if win and b.get('remaining_fraction') is not None:
                out.append(row('gemini', win, 100 * (1 - b['remaining_fraction']), b.get('reset_time')))
    return out


def read_grok(exe):
    t = ask([exe, 'usage', '--json'])
    u = json.loads(t[t.index('{'):])
    win = {'weekly': 'week', 'monthly': 'month'}.get(u.get('period'))
    return [row('grok', win, u['usedPercent'], u.get('resetsAt'))] if win and u.get('usedPercent') is not None else []


def load(name):
    try:
        with open(os.path.join(jobs.DIR, name), encoding='utf8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return {}


def save(name, x):
    p = os.path.join(jobs.DIR, name)
    with open(p + '.new', 'w', encoding='utf8') as f:
        json.dump(x, f)
    os.replace(p + '.new', p)


def midnight(days):
    return datetime.datetime.now().astimezone().replace(hour=0, minute=0, second=0, microsecond=0) - datetime.timedelta(days=days)


def moment(t):
    return datetime.datetime.fromisoformat(re.sub(r'\.\d+', '', t).replace('Z', '+00:00')).astimezone()


def place(cwd, keys):
    """Folder name and project key of a folder, or None for the jobs of Cortex: those are counted when they finish."""
    cwd = (cwd or '').rstrip('/')
    if any((cwd + '/').startswith(r + '/') for r in (jobs.ROOT, os.path.realpath(jobs.ROOT))):
        return None
    if os.path.basename(cwd).startswith('cortex-judge-'):  # the small questions of Cortex itself
        return 'cortex', 'cortex'
    base = max((k for k in keys if cwd == k or cwd.startswith(k + '/')), key=len, default=None)
    name = os.path.basename(base or cwd) or 'home'
    return name, (keys.get(base) or re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-') or 'other')[:40]


def claude_tokens(days=1):
    """Tokens Claude Code used here, per day and folder, from its own log files. None when there was no time to read it all."""
    start = midnight(days)
    keys, seen, end = jobs.projects(), {}, time.time() + 60
    for d, _, files in os.walk(os.path.join(jobs.HOME, '.claude', 'projects')):
        for f in files:
            p = os.path.join(d, f)
            if not f.endswith('.jsonl') or os.path.getmtime(p) < start.timestamp():
                continue
            if time.time() > end:
                return None  # out of time: send nothing rather than half a day
            with open(p, encoding='utf8', errors='replace') as h:
                for line in h:
                    if '"output_tokens"' not in line or '"assistant"' not in line:
                        continue
                    try:
                        e = json.loads(line)
                        m = e['message']
                        at = moment(e['timestamp'])
                        if e.get('type') == 'assistant' and m.get('id') and m.get('usage') and at >= start and not str(m.get('model')).startswith('<'):
                            seen[m['id']] = (at.strftime('%Y-%m-%d'), e.get('cwd') or '', m.get('model') or '', bool(e.get('isSidechain')), m['usage'], e.get('sessionId'), at.timestamp())
                    except (ValueError, KeyError, TypeError):
                        continue
    total, times = {}, {}
    for day, cwd, model, agent, u, sid, at in seen.values():
        where = place(cwd, keys)
        if not where:
            continue
        name, key = where
        times.setdefault((day, name), []).append(at)
        r = total.setdefault((day, name, model, agent), {'day': day, 'folder': name, 'project': key, 'model': model, 'agent': agent,
                                                        'input': 0, 'output': 0, 'cache_read': 0, 'cache_write': 0, 'msgs': 0, 'minutes': 0, 's': set()})
        for a, b in (('input', 'input_tokens'), ('output', 'output_tokens'), ('cache_read', 'cache_read_input_tokens'), ('cache_write', 'cache_creation_input_tokens')):
            r[a] += int(u.get(b) or 0)
        r['msgs'] += 1
        r['s'].add(sid)
    for where, t in times.items():  # working time: pauses of 5 minutes or more don't count. One folder can have more models: only its biggest row gets the minutes
        t.sort()
        big = max((r for k, r in total.items() if k[:2] == where), key=lambda r: r['input'] + r['output'] + r['cache_read'] + r['cache_write'])
        big['minutes'] = round(sum(b - a for a, b in zip(t, t[1:]) if b - a < 300) / 60, 1)
    out = []
    for r in sorted(total.values(), key=lambda x: x['day'], reverse=True):
        r['sessions'] = len(r.pop('s'))
        out.append(r)
    return out


def codex_file(path):
    """Folder and tokens per day and model of one Codex chat: [cwd, [[day, model, input, output, cached, answers], ...]]."""
    cwd, model, copied, before, total = '', 'codex', None, None, {}
    with open(path, encoding='utf8', errors='replace') as h:
        for n, line in enumerate(h):
            if n and '"token_count"' not in line and '"turn_context"' not in line:
                continue
            try:
                e = json.loads(line)
                p = e['payload']
                if e.get('type') == 'session_meta' and not n:
                    cwd = p.get('cwd') or ''
                    if p.get('forked_from_id') or isinstance(p.get('source'), dict):  # starts with a copy of another chat, all written at once
                        copied = moment(e['timestamp']).timestamp() + 2
                elif e.get('type') == 'turn_context':
                    model = p.get('model') or model
                elif e.get('type') == 'event_msg' and p.get('type') == 'token_count' and p.get('info'):
                    at, now, last = moment(e['timestamp']), p['info'].get('total_token_usage'), p['info'].get('last_token_usage')
                    u = [[int(x.get(k) or 0) for k in ('input_tokens', 'output_tokens', 'cached_input_tokens')] if x else None for x in (now, last)]
                    if u[0] and u[0] == before:
                        continue  # the same count, written again
                    add = u[1] or ([a - b for a, b in zip(u[0], before)] if before and u[0][0] >= before[0] else u[0])
                    before = u[0] or before
                    if not add or (copied and at.timestamp() <= copied):
                        continue
                    r = total.setdefault((at.strftime('%Y-%m-%d'), model), [0, 0, 0, 0])
                    total[at.strftime('%Y-%m-%d'), model] = [a + max(0, b) for a, b in zip(r, add + [1])]
            except (ValueError, KeyError, TypeError, AttributeError):
                continue
    return [cwd, [list(k) + v for k, v in total.items()]]


def codex_tokens(sent):
    """Tokens ChatGPT (Codex) used here outside the jobs of Cortex: the days of the last 30 that changed since they were sent.
    Returns the rows, newest first, and what to remember for each row once it is sent. Chats that didn't change are not read again."""
    start, keys, old, files, end, late = midnight(30), jobs.projects(), load('codex-read.json'), {}, time.time() + 30, False
    home = os.environ.get('CODEX_HOME') or os.path.join(jobs.HOME, '.codex')
    for d in ('archived_sessions', 'sessions'):
        for p in glob.glob(os.path.join(glob.escape(home), d, '**', 'rollout-*.jsonl'), recursive=True):
            st, name = os.stat(p), os.path.basename(p)
            if st.st_mtime < start.timestamp():
                continue
            mark = [int(st.st_mtime), st.st_size]
            if name in old and old[name][:2] == mark:
                files[name] = old[name]
            elif time.time() < end:
                files[name] = mark + codex_file(p)
            else:
                late = True
    for name, x in old.items():  # a chat that was deleted still counts
        if name not in files and x[0] >= start.timestamp():
            files[name] = x
    save('codex-read.json', files)
    if late:
        return [], {}  # out of time: the rest is read next time, and nothing is sent until then
    total = {}
    for name, (_, _, cwd, rows) in files.items():
        where = place(cwd, keys)
        for day, model, *n in rows if where else ():
            if day >= start.strftime('%Y-%m-%d'):
                t = total.setdefault((day, where[1], model[:60]), [0, 0, 0, 0, set()])
                t[:4] = [a + b for a, b in zip(t, n)]
                t[4].add(name)
    now = {'|'.join(k): t[:4] + [len(t[4])] for k, t in total.items()}
    for k in sent:  # its folder belongs to another project now: take the old row back to 0
        if k not in now and k[:10] >= start.strftime('%Y-%m-%d') and any(sent[k]):
            now[k] = [0, 0, 0, 0, 0]
    out = []
    for k in sorted((k for k in now if sent.get(k) != now[k]), reverse=True):
        (day, project, model), n = k.split('|', 2), now[k]
        out.append({'ai': 'chatgpt', 'day': day, 'project': project, 'model': model, 'input': n[0], 'output': n[1], 'cached': n[2], 'msgs': n[3], 'sessions': n[4]})
    return out, now


def delivered():
    """True when the helper is sending this and Cortex answers, so what goes out now need not go out again."""
    try:
        by = subprocess.run(['ps', '-o', 'command=', '-p', str(os.getppid())], capture_output=True, text=True, timeout=10).stdout
        return 'cortex-helper.sh' in by and '--print' not in by and bool(jobs.call('hello', {}).get('ok'))
    except Exception:
        return False


def fit(rows, most, room):
    """The first rows, at most this many and together at most this many letters: Cortex refuses a message that is too long."""
    n = 0
    while n < min(len(rows), most) and room >= len(json.dumps(rows[n])) + 2:
        room -= len(json.dumps(rows[n])) + 2
        n += 1
    return rows[:n], rows[n:], room


def token_rows():
    """What goes out now of Claude and of ChatGPT. The first time the last 30 days, a part of it every 15 minutes."""
    state = load('tokens-sent.json')
    rows, ai, now, history = [], [], {}, state.get('history')
    try:
        rows = claude_tokens(1 if history else 30) or []
        history = True
    except Exception as x:
        print('Claude tokens: %s' % x, file=sys.stderr)
    day = midnight(1).strftime('%Y-%m-%d')
    rows, left, room = fit(rows + (state.get('left') or []), 50, 12500)
    try:
        ai, now = codex_tokens(state.get('chatgpt') or {})
    except Exception as x:
        print('ChatGPT tokens: %s' % x, file=sys.stderr)
    ai, _, _ = fit(ai, 60, room + 3500)
    if delivered():
        sent = dict(state.get('chatgpt') or {})
        for r in ai:
            k = '|'.join((r['day'], r['project'], r['model']))
            sent[k] = now[k]
        month = midnight(30).strftime('%Y-%m-%d')
        save('tokens-sent.json', {'history': history, 'left': [r for r in left if r['day'] < day], 'chatgpt': {k: v for k, v in sent.items() if k[:10] >= month}})
    return rows, ai


if __name__ == '__main__':
    usage, bad = [], []
    for ai, read in (('claude', read_claude), ('chatgpt', read_chatgpt), ('gemini', read_gemini), ('grok', read_grok)):  # one failing does not stop the others
        exe = jobs.program(ai)
        if not exe:
            bad.append(ai + ' is not installed')
            continue
        try:
            got = read(exe)
            usage += got
            if not got:
                bad.append(ai + ' gave no number, maybe it is signed out')
        except Exception as x:
            bad.append('%s: %s' % (ai, str(x)[:100] or type(x).__name__))
    claude, chatgpt = token_rows()
    print(json.dumps({'usage': usage, 'tokens': claude, 'ai_tokens': chatgpt, 'extra': {'kit': KIT}}))
    if '--why' in sys.argv:
        print('Read: ' + (', '.join(dict.fromkeys(x['ai'] for x in usage)) or 'none') + ('. Not read: ' + '; '.join(bad) if bad else ''), file=sys.stderr)
