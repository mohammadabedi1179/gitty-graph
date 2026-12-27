#!/usr/bin/env python3
"""Extract branch structure from a git repo into history.json.   Usage: build.py /path/to/repo [main-branch]

Git does not store past branches, so each one is recovered from the merge that absorbed it.
"""
import json, os, re, subprocess, sys
from bisect import bisect_right
from collections import Counter, defaultdict

repo = sys.argv[1]
def git(*a):
    return subprocess.run(['git', '-C', repo, *a], capture_output=True, text=True, errors='replace', check=True).stdout
main = sys.argv[2] if len(sys.argv) > 2 else git('symbolic-ref', '--short', 'HEAD').strip()

# The reflog of a local repo remembers which branch every commit was made on, even for deleted branches.
made, lost, cur = {}, [], None
log = [l.split('\x1f') for l in git('reflog', 'show', '--format=%H%x1f%gs', 'HEAD', '--').split('\n') if l][::-1]
for h, s in log:
    m = re.match(r'checkout: moving from (\S+) to (\S+)', s)
    if m:
        cur = m[2]; continue
    if cur is None:                      # before the first recorded switch we were on the branch it left
        cur = next((re.match(r'checkout: moving from (\S+)', x)[1] for _, x in log if x.startswith('checkout')), main)
    if re.match(r'(commit|cherry-pick|rebase|merge)', s) and 'Fast-forward' not in s and not re.fullmatch(r'[0-9a-f]{7,40}|HEAD', cur):
        if 'amend' in s and lost: lost.pop()
        made[h] = cur
        if s.startswith('commit'): lost.append(h)
for b in git('for-each-ref', 'refs/heads', '--format=%(refname:short)').split():
    for l in git('reflog', 'show', '--format=%H%x1f%gs', 'refs/heads/' + b, '--').splitlines():
        h, s = l.split('\x1f', 1)
        if re.match(r'(commit|cherry-pick|merge)', s) and 'Fast-forward' not in s: made.setdefault(h, b)
known = set(git('rev-list', '--branches', '--remotes').split())
local = set(git('for-each-ref', 'refs/heads', '--format=%(refname:short)').split())
gone = {}                                # last commit of each deleted branch that nothing points to any more
for h in lost:
    if h not in known and made[h] not in local: gone[made[h]] = h

rows = [r.split('\x1f') for r in git('log', '--topo-order', '--reverse', '--branches', '--remotes', *gone.values(), '--format=%H%x1f%P%x1f%ct%x1f%an%x1f%s').split('\n') if r]
ix = {r[0]: i for i, r in enumerate(rows)}
N = len(rows)
par = [[ix[p] for p in r[1].split() if p in ix] for r in rows]
time = [int(r[2]) for r in rows]
for i in range(N):                       # clocks lie; a child is never older than its parent
    for p in par[i]: time[i] = max(time[i], time[p])

# Exact reachability with bitsets
anc = [0] * N
for i in range(N):
    b = 1 << i
    for p in par[i]: b |= anc[p]
    anc[i] = b
na = [a.bit_count() - 1 for a in anc]
desc = [0] * N
for i in range(N - 1, -1, -1):
    desc[i] |= 1 << i
    for p in par[i]: desc[p] |= desc[i]
nd = [d.bit_count() - 1 for d in desc]

owner = [-1] * N
B = []
def chain(tip):
    out, c = [], tip
    while c is not None and owner[c] < 0:
        out.append(c); c = par[c][0] if par[c] else None
    return out[::-1], c
def label(s):
    m = re.search(r"Merge pull request #(\d+) from (\S+)", s)
    if m: return m[2].split('/', 1)[-1], '#' + m[1]
    m = re.search(r"Merge (?:remote-tracking )?branch(?:es)? '([^']+)'", s)
    return (re.sub(r'^(origin|upstream)/', '', m[1]), '') if m else ('', '')
def add(cs, fork, merge, parent, name, pr=''):
    k = len(B)
    for c in cs: owner[c] = k
    B.append(dict(name=name, pr=pr, c=cs, fork=fork, merges=[] if merge is None else [merge], parent=parent))
    return k
def absorb(k, start=0):
    """Claim every branch merged into branch k, oldest first."""
    for m in B[k]['c'][start:]:
        for p in par[m][1:]:
            cs, stop = chain(p)
            if not cs: continue
            name, pr = label(rows[m][4])
            o = owner[stop] if stop is not None else -1
            # Continues a branch that was merged before (a maintenance line): same branch, one more merge.
            if o > 0 and o != k and B[o]['c'][-1] == stop and B[o]['parent'] == k:
                n = len(B[o]['c'])
                for c in cs: owner[c] = o
                B[o]['c'] += cs; B[o]['merges'].append(m)
                absorb(o, n)
            else:
                absorb(add(cs, stop, m, k, name or rows[cs[-1]][4][:40], pr))
sys.setrecursionlimit(10000)
cs, _ = chain(ix[git('rev-parse', 'refs/heads/' + main).strip()])
absorb(add(cs, None, None, -1, main))
heads = [l.split(' ', 1) for l in git('for-each-ref', 'refs/heads', '--sort=committerdate', '--format=%(objectname) %(refname:short)').splitlines()]
remote = [l.split(' ', 1) for l in git('for-each-ref', 'refs/remotes', '--sort=committerdate', '--format=%(objectname) %(refname:lstrip=3)').splitlines()]
remote = [(h, n) for h, n in remote if n != 'HEAD' and n not in local]
for h, name in heads + remote + [(h, n) for n, h in gone.items()]:
    cs, stop = chain(ix[h])
    if not cs: continue
    o = owner[stop] if stop is not None else 0
    if o > 0 and B[o]['c'][-1] == stop:
        n = len(B[o]['c'])
        for c in cs: owner[c] = o
        B[o]['c'] += cs; B[o]['name'] = name; B[o]['open'] = 1; absorb(o, n)
    else:
        k = add(cs, stop, None, o, name); B[k]['open'] = 2 if name in gone else 1; absorb(k)

# Files each branch touched itself
files = defaultdict(set); cur = None
for l in git('log', '--branches', '--remotes', *gone.values(), '--no-merges', '--no-renames', '--name-only', '--format=\x1e%H').split('\n'):
    if l.startswith('\x1e'): cur = owner[ix[l[1:]]]
    elif l and cur is not None: files[cur].add(l)
freq = Counter(f for k, s in files.items() if k > 0 for f in s)

now = max(time)
for k, b in enumerate(B):
    b['t0'] = time[b['fork']] if b['fork'] is not None else time[b['c'][0]]
    b['t1'] = now if b.get('open') or k == 0 else time[b['merges'][-1]]
# Exact ahead/behind path of each branch against its parent
chains = [(b['c'], [time[c] for c in b['c']]) for b in B]
for k, b in enumerate(B):
    if not k: b['path'] = []; continue
    pc, pt = chains[b['parent']]
    def tip(t):
        i = bisect_right(pt, t) - 1
        if i >= 0: return anc[pc[i]]
        f = B[b['parent']]['fork']      # parent had no commit yet: compare with where it started
        return anc[f] if f is not None else head
    path = [[b['t0'], 0, 0]]
    ms = set(b['merges'])
    ev = sorted([(time[c], 1, c) for c in b['c']] + [(time[m], 2, m) for m in ms])
    head = anc[b['fork']] if b['fork'] is not None else 0
    for t, kind, c in ev:
        if kind == 1:
            T = tip(t); path.append([t, (head & ~T).bit_count(), (T & ~head).bit_count()])
            head = anc[c]; path.append([t, (head & ~T).bit_count(), (T & ~head).bit_count()])
        else:
            T = anc[par[c][0]]; path.append([t, (head & ~T).bit_count(), (T & ~head).bit_count()])
            path.append([t, 0, 0])
    if b.get('open'):
        T = tip(now); path.append([now, (head & ~T).bit_count(), (T & ~head).bit_count()])
    b['path'] = path

# Collisions: two branches alive at once that touched the same file (ignoring files everybody touches)
noisy = {f for f, n in freq.items() if n > max(12, len(B) * .06)}
by = defaultdict(list)
for k, s in files.items():
    if k:
        for f in s - noisy: by[f].append(k)
pairs = defaultdict(list)
for f, ks in by.items():
    for i, a in enumerate(ks):
        for c in ks[i + 1:]:
            x, y = B[a], B[c]
            if x['t0'] < y['t1'] and y['t0'] < x['t1'] and x['parent'] != c and y['parent'] != a: pairs[(a, c)].append(f)
names = sorted({f for fs in pairs.values() for f in fs}); fi = {f: i for i, f in enumerate(names)}
authors = sorted({r[3] for r in rows}); ai = {a: i for i, a in enumerate(authors)}
name = os.path.basename(os.path.abspath(repo)).removesuffix('.git')
# Branch each commit belongs to: the reflog if it knows, else the next branch tip along the line
tips = {}
for h, n in heads: tips.setdefault(ix[h], n)
home = [made.get(r[0]) for r in rows]
known_share = sum(h is not None for h in home) / N
if known_share > .3:
    for k, b in enumerate(B):
        nxt = None if k == 0 else (b['name'] if b.get('open') else None)
        for c in reversed(b['c']):
            if c in tips: nxt = tips[c]
            if home[c] is None: home[c] = nxt or b['name']
        if k and not b.get('open'): b['name'] = Counter(home[c] for c in b['c']).most_common(1)[0][0]
order = []
for i in sorted(range(N), key=lambda i: (time[i], i)):
    if known_share > .3 and home[i] not in order: order.append(home[i])
# Lines changed per file in each commit (skipped for partial clones, where git would have to download everything)
paths, changes = {}, []
if subprocess.run(['git', '-C', repo, 'config', '--get-regexp', r'remote\..*\.promisor'], capture_output=True).returncode:
    changes = [[] for _ in range(N)]
    for part in git('log', '-z', '--branches', '--remotes', *gone.values(), '--no-merges', '--no-renames', '--no-ext-diff', '--no-textconv', '--numstat', '--format=%x1e%H%x1f').split('\x1e')[1:]:
        h, rest = part.split('\x1f', 1)
        for item in rest.split('\0'):
            m = re.match(r'\s*(\d+|-)\t(\d+|-)\t(.+)', item, re.S)
            if m: changes[ix[h]].append([paths.setdefault(m[3], len(paths)), int(m[1]) if m[1] != '-' else 0, int(m[2]) if m[2] != '-' else 0])
out = dict(paths=list(paths), ch=changes, repo=name, homes=order, home=[order.index(h) for h in home] if order else [], refs=[[n, ix[h]] for h, n in heads], main=main, now=now, authors=authors, files=names,
    c=[[r[0][:7], time[i], ai[r[3]], r[4][:90], par[i], na[i], nd[i], owner[i]] for i, r in enumerate(rows)],
    b=[dict(n=b['name'], pr=b['pr'], p=b['parent'], f=b['fork'], m=b['merges'], c=b['c'], t0=b['t0'], t1=b['t1'], o=b.get('open', 0), nf=len(files[k]), path=b['path']) for k, b in enumerate(B)],
    x=[[a, c, sorted((fi[f] for f in fs), key=lambda i: freq[names[i]])[:6], len(fs)] for (a, c), fs in pairs.items()])
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'history.json')
with open(dst + '.tmp', 'w') as f: json.dump(out, f, separators=(',', ':'), ensure_ascii=False)
os.replace(dst + '.tmp', dst)

print(f"{name}: {N} commits, {len(B) - 1} branches off {main}, {len(pairs)} overlaps, {os.path.getsize(dst)/1e6:.2f} MB")
if order: print(f"reflog covers {known_share:.0%} of commits:", ', '.join(f"{n} {Counter(home)[n]}" for n in order))
