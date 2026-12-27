#!/usr/bin/env python3
"""Serve the living view of one local repo.   Usage: serve.py [--gitlab-token] /path/to/repo [port]

Looking never writes to the repo: status runs without locks, trial merges write to a throwaway folder.
Only the branch buttons change it (see actions.py), each after you confirm.
Only answers requests addressed to this computer.
"""
import hashlib, json, os, re, shutil, subprocess, sys, tempfile, threading, time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse
import actions

connect = '--gitlab-token' in sys.argv
if connect: sys.argv.remove('--gitlab-token')
if len(sys.argv) < 2: sys.exit(__doc__)
HERE = os.path.dirname(os.path.abspath(__file__))
repo = os.path.abspath(os.path.expanduser(sys.argv[1])); port = int(sys.argv[2]) if len(sys.argv) > 2 else 5698
ENV = {**os.environ, 'GIT_OPTIONAL_LOCKS': '0', 'GIT_TERMINAL_PROMPT': '0', 'GIT_NO_LAZY_FETCH': '1'}
def git(*a, env=None, ok=(0,)):
    r = subprocess.run(['git', '-C', repo, *a], capture_output=True, env=env or ENV, timeout=60)
    if r.returncode not in ok: raise RuntimeError(r.stderr.decode(errors='replace')[:300])
    return r.stdout.decode(errors='replace')
if connect: actions.save_token(git); sys.exit()
main = git('symbolic-ref', '--short', 'HEAD').strip()      # the line the picture is drawn along
more = {}
data, health, version, seen, lock = {}, {}, 0, None, threading.Lock()

branches, host = actions.Branches(repo, git, ENV, main), actions.GitLab(git)

def signature():
    log = os.path.join(git('rev-parse', '--absolute-git-dir').strip(), 'logs', 'HEAD')
    return git('for-each-ref', '--format=%(objectname) %(refname)') + git('rev-parse', 'HEAD') + str(os.path.getsize(log) if os.path.exists(log) else 0)

def forecast():
    """Which branches are finished, and which would clash if merged today."""
    refs = [l.split(' ', 1) for l in git('for-each-ref', 'refs/heads', '--format=%(objectname) %(refname:short)').splitlines()]
    busy = {l[18:] for l in git('worktree', 'list', '--porcelain').splitlines() if l.startswith('branch refs/heads/')}
    inside = set(git('for-each-ref', 'refs/heads', '--merged', 'refs/heads/' + main, '--format=%(refname:short)').splitlines())
    safe = [n for _, n in refs if n in inside and n not in busy | {main, 'main', 'master', 'develop', 'dev'}]
    tips = [(main, git('rev-parse', 'refs/heads/' + main).strip())]
    tips += [(n, h) for h, n in refs if n not in inside]
    known = {n for n, _ in tips}
    tips += [(b['n'], data['c'][b['c'][-1]][0]) for b in data['b'] if b['o'] and b['n'] not in known]
    pairs = []
    with tempfile.TemporaryDirectory() as tmp:
        env = {**ENV, 'GIT_OBJECT_DIRECTORY': tmp, 'GIT_ALTERNATE_OBJECT_DIRECTORIES': os.path.join(git('rev-parse', '--path-format=absolute', '--git-common-dir').strip(), 'objects')}
        for i, (a, ha) in enumerate(tips[:10]):
            for b, hb in tips[i + 1:10]:
                try: out = git('merge-tree', '--write-tree', '--name-only', '--no-messages', '-z', ha, hb, env=env, ok=(0, 1))
                except (RuntimeError, subprocess.TimeoutExpired): continue
                pairs.append(dict(a=a, b=b, files=[f for f in out.split('\0')[1:] if f]))
    return dict(safe=safe, pairs=pairs)

DATA = re.compile(r'\.(lock|tsbuildinfo|png|jpe?g|gif|webp|pdf|svg|zip|ico|map|sum|csv|json|xml|dxf|dwg|xlsx?|docx?|pptx?|ttf|woff2?|bin|txt)$|(^|/)(package-lock|pnpm-lock)|\.min\.\w+$', re.I)
def dig():
    """Slower facts: how much of each commit's code still exists, and which files made the repo heavy."""
    if git('config', '--get-regexp', r'remote\..*\.promisor', ok=(0, 1)).strip(): return {}
    tip = git('rev-parse', 'refs/heads/' + main).strip(); inside = set(git('rev-list', tip).split())
    added = {}
    for part in git('log', '-z', tip, '--no-merges', '-w', '-M', '--no-ext-diff', '--no-textconv', '--numstat', '--format=%x1e%H%x1f').split('\x1e')[1:]:
        h, rest = part.split('\x1f', 1); items = iter(rest.split('\0')); n = 0
        for it in items:
            m = re.match(r'\s*(\d+|-)\t(\d+|-)\t(.*)', it, re.S)
            if not m: continue
            path = m[3]
            if not path: next(items, None); path = next(items, '')      # a rename lists both names
            if m[1] != '-' and not DATA.search(path): n += int(m[1])
        added[h] = n
    todo = []
    for row in git('ls-tree', '-r', '-l', '-z', tip).split('\0'):
        if not row: continue
        meta, path = row.split('\t', 1); _, kind, _, size = meta.split()
        if kind == 'blob' and int(size) < 1_000_000 and not DATA.search(path): todo.append(path)
    def blame(path):
        try: return Counter(re.findall(r'^([0-9a-f]{40}) \d+ \d+', git('blame', '-w', '--porcelain', tip, '--', path), re.M))
        except (RuntimeError, subprocess.TimeoutExpired): return Counter()
    alive = Counter()
    with ThreadPoolExecutor(4) as pool:
        for c in pool.map(blame, todo): alive.update(c)
    # The same patch committed on several branches is credited once by git; share that credit between the copies.
    log = subprocess.Popen(['git', '-C', repo, 'log', '-p', '--no-merges', '--no-ext-diff', '--no-textconv', tip], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, env=ENV)
    ids = subprocess.run(['git', 'patch-id', '--stable'], stdin=log.stdout, capture_output=True, text=True).stdout; log.stdout.close(); log.wait()
    twins = {}
    for l in ids.splitlines(): pid, h = l.split(); twins.setdefault(pid, []).append(h)
    for hs in twins.values():
        best = max(alive[h] for h in hs)
        for h in hs: alive[h] = best
    here = {r.split('\t', 1)[0].split()[2] for r in git('ls-tree', '-r', '-z', tip).split('\0') if r}
    born, cur = {}, None
    for l in git('log', '--reverse', '--branches', '--remotes', '--no-merges', '--raw', '--no-abbrev', '--no-renames', '--format=%x1e%H').split('\n'):      # splitlines would also split on the marker
        if l.startswith('\x1e'): cur = l[1:]
        elif l.startswith(':'): born.setdefault(l.split()[3], cur)
    objs = subprocess.Popen(['git', '-C', repo, 'rev-list', '--objects', '--branches', '--remotes'], stdout=subprocess.PIPE, env=ENV)
    rows = subprocess.run(['git', '-C', repo, 'cat-file', '--batch-check=%(objecttype) %(objectname) %(objectsize:disk) %(rest)'], stdin=objs.stdout, capture_output=True, env=ENV).stdout.decode(errors='replace'); objs.stdout.close(); objs.wait()
    blobs = [r.split(' ', 3) for r in rows.split('\n') if r.startswith('blob ')]; blobs.sort(key=lambda b: -int(b[2]))
    return dict(version=version, alive={h[:7]: [min(alive[h], n), n] for h, n in added.items() if n},
        total=sum(int(b[2]) for b in blobs), gone=sum(int(b[2]) for b in blobs if b[1] not in here),
        heavy=[dict(path=b[3], size=int(b[2]), c=(born.get(b[1]) or '')[:7], here=b[1] in here) for b in blobs[:40]])

def own_file(kind): return os.path.join(HERE, kind, re.sub(r'[^\w.-]', '_', data['repo']) + '-' + hashlib.sha1(repo.encode()).hexdigest()[:8] + '.json')
def load(kind):
    try:
        with open(own_file(kind)) as f: return json.load(f)
    except FileNotFoundError: return {}
def keep(kind, key, text):
    with lock:
        n = load(kind); text = text.strip(); f = own_file(kind)
        if text: n[key] = text
        else: n.pop(key, None)
        os.makedirs(os.path.dirname(f), exist_ok=True)
        with open(f + '.tmp', 'w') as h: json.dump(n, h, ensure_ascii=False, indent=1)
        os.replace(f + '.tmp', f); cache[0] = 0
        return n
def summary(name, tip):
    d = data; g = d['homes'].index(name) if name in d['homes'] else -1
    mine = [i for i, h in enumerate(d['home']) if h == g]
    if not mine or tip not in {d['c'][i][0] for i in mine}: raise actions.Refused('That branch changed. Wait a moment and try again.')
    texts = [t.strip()[:600] for t in git('show', '-s', '--format=%B%x00', *[d['c'][i][0] for i in mine[-150:]]).split('\0') if t.strip()]
    files = Counter()
    for i in mine:
        for p, a, r in d['ch'][i]: files[d['paths'][p]] += a + r
    text = actions.summarize(name, texts, [p for p, _ in files.most_common(25)]); keep('summaries', f'{name}@{tip}', text); return text

def compare(a, b):
    if not all(re.fullmatch(r'[0-9a-f]{7,40}', x) for x in (a, b)): return None
    left, right = map(int, git('rev-list', '--left-right', '--count', f'{a}...{b}').split())
    files = [i.split('\t', 2) for i in git('diff', '-z', '--numstat', '--ignore-space-at-eol', '--no-renames', '--no-ext-diff', '--no-textconv', a, b).split('\0') if i]
    return dict(left=left, right=right, files=[[p, None if x == '-' else int(x), None if y == '-' else int(y)] for x, y, p in files])

def refresh():
    global data, health, version, seen
    s = signature()
    if s == seen: return
    subprocess.run([sys.executable, os.path.join(HERE, 'build.py'), repo, main], check=True, env=ENV, stdout=subprocess.DEVNULL)
    with open(os.path.join(HERE, 'history.json')) as f: data = json.load(f)
    health = {}
    try: health = forecast()
    except Exception as e: print('forecast failed:', e, file=sys.stderr)
    seen = s; version += 1
def watch():
    global more
    dug = 0
    while True:
        try:
            host.tick(); refresh()
            if dug != version: dug = version; more = dig(); cache[0] = 0
        except Exception as e: print('refresh failed:', e, file=sys.stderr)
        time.sleep(3)

cache = [0, None]
def state():
    with lock:
        if time.time() - cache[0] < 2: return cache[1]
        rows = [r for r in git('status', '--porcelain=v1', '-z', '--no-renames').split('\0') if r]
        st = [l.split('\x1f') for l in git('stash', 'list', '--format=%P%x1f%gs').splitlines()]
        remotes = git('remote').strip(); heads = branches.heads(); head = git('rev-parse', 'HEAD').strip(); branch = git('rev-parse', '--abbrev-ref', 'HEAD').strip()
        cache[1] = dict(repo=data.get('repo'), version=version, branch=branch, head=head[:7], dirty=[[r[:2], r[3:]] for r in rows][:2000],
            unpushed=[h[:7] for h in git('rev-list', '--branches', '--not', '--remotes').split()] if remotes else [], remote=bool(remotes),
            stashes=[[p.split()[0][:7], m] for p, m in st], health={**health, 'safe': [n for n in health.get('safe', []) if n in heads]}, heads={n: h[:7] for n, h in heads.items()}, path=repo, host=host.data,
            claude=bool(shutil.which('claude')), summaries=load('summaries'), notes=load('notes'), more=more.get('version', 0))
        cache[0] = time.time(); return cache[1]

def diff(c, path):
    flags = ['--no-ext-diff', '--no-textconv', '--no-renames', '--no-color']; spec = ':(top,literal)' + path
    if c == 'work':
        xy = next((x for x, p in state()['dirty'] if p == path), None)
        if xy is None: return None
        if xy == '??':
            full = os.path.join(git('rev-parse', '--show-toplevel').strip(), path)
            if os.path.isdir(full): return 'New folder, not tracked by git yet.\n' + '\n'.join('+' + n for n in sorted(os.listdir(full))[:300])
            if os.path.islink(full): return 'New symbolic link.'
            return git('diff', *flags, '--no-index', '--', '/dev/null', full, ok=(0, 1))
        return git('diff', *flags, 'HEAD', '--', spec)
    if re.fullmatch(r'[0-9a-f]{7,40}\.\.[0-9a-f]{7,40}', c): return git('diff', *flags, '--ignore-space-at-eol', *c.split('..'), '--', spec)
    if not re.fullmatch(r'[0-9a-f]{7,40}', c): return None
    return git('show', '--format=', *flags, c, '--', spec)

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=HERE, **k)
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache'); self.send_header('X-Content-Type-Options', 'nosniff'); super().end_headers()
    def list_directory(self, path): self.send_error(404)
    def reply(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code); self.send_header('Content-Type', 'application/json; charset=utf-8'); self.send_header('Content-Length', str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        # Refusing other host names stops websites from reaching this server through your browser.
        if self.headers.get('Host') not in (f'localhost:{port}', f'127.0.0.1:{port}'): return self.send_error(403)
        u = urlparse(self.path); q = {k: v[0] for k, v in parse_qs(u.query).items()}
        try:
            if u.path == '/api/state': return self.reply(state())
            if u.path == '/api/more': return self.reply(more)
            if u.path == '/api/compare':
                r = compare(q.get('a', ''), q.get('b', '')); return self.reply(r or dict(error='Those commits were not found.'), 200 if r else 404)
            if u.path == '/api/diff':
                d = diff(q.get('c', ''), q.get('f', ''))
                if d is None: return self.reply(dict(error='That change was not found.'), 404)
                return self.reply(dict(diff=d[:400_000], cut=len(d) > 400_000))
        except ConnectionError: return            # the page was closed mid-answer
        except Exception as e: return self.reply(dict(error=str(e)), 500)
        super().do_GET()

    def do_POST(self):
        # Only this page may ask for changes: same host, same origin, JSON.
        ok = (f'localhost:{port}', f'127.0.0.1:{port}'); at = self.headers.get('Host')
        if at not in ok or self.headers.get('Origin') != 'http://' + at or self.headers.get('Content-Type') != 'application/json': return self.send_error(403)
        try:
            n = int(self.headers.get('Content-Length') or 0)
            if not 0 < n < 20_000: return self.reply(dict(error='That is too long.'), 413)
            d = json.loads(self.rfile.read(n))
            if not isinstance(d, dict) or not all(isinstance(v, str) for v in d.values()): raise ValueError
            if self.path == '/api/note':
                if not re.fullmatch(r'[0-9a-f]{7}', d['c']): raise ValueError
                return self.reply(dict(notes=keep('notes', d['c'], d['text'][:2000])))
            if self.path == '/api/summary': return self.reply(dict(text=summary(d['name'], d['tip'])))
            if self.path == '/api/branch':
                done = branches.act(d['do'], d['name'], d['tip'], d['on']); cache[0] = 0; return self.reply(dict(done=done))
            self.send_error(404)
        except ConnectionError: return
        except actions.Refused as e: self.reply(dict(error=str(e)), 409)
        except (ValueError, KeyError, TypeError): self.reply(dict(error='That request could not be read.'), 400)
        except Exception as e: self.reply(dict(error=str(e)), 500)

if __name__ == '__main__':
    refresh(); threading.Thread(target=watch, daemon=True).start()
    print(f'{data["repo"]} on http://localhost:{port}', flush=True)
    ThreadingHTTPServer(('127.0.0.1', port), Handler).serve_forever()
