#!/usr/bin/python3
"""Cortex: how much of the Claude, ChatGPT, Gemini and Grok plans is used, read from their own programs on this Mac.
Started by cortex-helper.sh every 15 minutes. Sends no prompt to any AI, so reading costs nothing. Prints one line of JSON:
{"usage": [...], "tokens": [...]}. An AI that is missing or signed out is left out, never sent as 0.
  cortex-usage.py            what the helper sends
  cortex-usage.py --why      also says in plain words what could not be read"""
import datetime, json, os, queue, re, signal, subprocess, sys, tempfile, threading, time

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


def claude_tokens(days=1):
    """Tokens Claude Code used here, per day and folder, from its own log files."""
    start = datetime.datetime.now().astimezone().replace(hour=0, minute=0, second=0, microsecond=0) - datetime.timedelta(days=days)
    keys, seen, end = jobs.projects(), {}, time.time() + 60
    for d, _, files in os.walk(os.path.join(jobs.HOME, '.claude', 'projects')):
        for f in files:
            p = os.path.join(d, f)
            if not f.endswith('.jsonl') or os.path.getmtime(p) < start.timestamp():
                continue
            if time.time() > end:
                return []  # out of time: send nothing rather than half a day
            with open(p, encoding='utf8', errors='replace') as h:
                for line in h:
                    if '"output_tokens"' not in line or '"assistant"' not in line:
                        continue
                    try:
                        e = json.loads(line)
                        m = e['message']
                        at = datetime.datetime.fromisoformat(re.sub(r'\.\d+', '', e['timestamp']).replace('Z', '+00:00')).astimezone()
                        if e.get('type') == 'assistant' and m.get('id') and m.get('usage') and at >= start and not str(m.get('model')).startswith('<'):
                            seen[m['id']] = (at.strftime('%Y-%m-%d'), e.get('cwd') or '', m.get('model') or '', bool(e.get('isSidechain')), m['usage'], e.get('sessionId'))
                    except (ValueError, KeyError, TypeError):
                        continue
    total = {}
    for day, cwd, model, agent, u, sid in seen.values():
        base = max((k for k in keys if cwd == k or cwd.startswith(k + '/')), key=len, default=None)
        name = os.path.basename(base or cwd) or 'home'
        r = total.setdefault((day, name, model, agent), {'day': day, 'folder': name, 'project': keys.get(base) or re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-') or 'other', 'model': model, 'agent': agent,
                                                        'input': 0, 'output': 0, 'cache_read': 0, 'cache_write': 0, 'msgs': 0, 's': set()})
        for a, b in (('input', 'input_tokens'), ('output', 'output_tokens'), ('cache_read', 'cache_read_input_tokens'), ('cache_write', 'cache_creation_input_tokens')):
            r[a] += int(u.get(b) or 0)
        r['msgs'] += 1
        r['s'].add(sid)
    out = []
    for r in sorted(total.values(), key=lambda x: x['day'], reverse=True)[:50]:
        r['sessions'] = len(r.pop('s'))
        out.append(r)
    return out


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
    print(json.dumps({'usage': usage, 'tokens': claude_tokens()}))
    if '--why' in sys.argv:
        print('Read: ' + (', '.join(dict.fromkeys(x['ai'] for x in usage)) or 'none') + ('. Not read: ' + '; '.join(bad) if bad else ''), file=sys.stderr)
