// Works out which branch every commit belongs to.
// Git does not store past branches, so each one is recovered from the merge that absorbed it.
import path from 'node:path';
import type { FileChange, RawHistory, RawLine } from '../src/types';
import { clip, KEEP, type Git, linesOf, splitOnce } from './git';

/** A line while it is being put together. */
interface Draft extends Omit<RawLine, 't0' | 't1'> {
  pr: string;
}

/** The branch to draw the picture along: the current one, or a sensible one when none is checked out. */
export async function mainBranch(git: Git): Promise<string> {
  const current = (await git.run(['symbolic-ref', '--short', '-q', 'HEAD'], { ok: [0, 1] })).trim(),
    heads = await git.heads();
  if (heads.has(current)) return current;
  const newest = await git.lines(
    'for-each-ref',
    'refs/heads',
    '--sort=-committerdate',
    '--count=1',
    '--format=%(refname:short)',
  );
  const name = ['main', 'master', 'develop'].find((n) => heads.has(n)) ?? newest[0];
  if (!name) throw Error('This repo has no commits on any local branch yet.');
  return name;
}

/** The reflog of a local repo remembers which branch every commit was made on, even for deleted branches. */
async function readReflog(git: Git, main: string, heads: Map<string, string>) {
  const made = new Map<string, string>(),
    commits: string[] = [],
    entries = linesOf(await git.long('reflog', 'show', '--format=%H%x1f%gs', 'HEAD', '--'))
      .map((l) => splitOnce(l, '\x1f'))
      .reverse();
  let on: string | null = null;
  for (const [hash, what] of entries) {
    const move = what.match(/^checkout: moving from (\S+) to (\S+)/);
    if (move) {
      on = move[2];
      continue;
    }
    if (on === null) {
      // before the first recorded switch we were on the branch it left
      const first = entries.find(([, x]) => x.startsWith('checkout'));
      on = first?.[1].match(/^checkout: moving from (\S+)/)?.[1] ?? main;
    }
    const named = !/^([0-9a-f]{7,40}|HEAD)$/.test(on);
    if (/^(commit|cherry-pick|rebase|merge)/.test(what) && !what.includes('Fast-forward') && named) {
      if (what.includes('amend')) commits.pop();
      made.set(hash, on);
      if (what.startsWith('commit')) commits.push(hash);
    }
  }
  for (const branch of heads.keys()) {
    for (const l of await git.lines('reflog', 'show', '--format=%H%x1f%gs', `refs/heads/${branch}`, '--')) {
      const [hash, what] = splitOnce(l, '\x1f');
      if (/^(commit|cherry-pick|merge)/.test(what) && !what.includes('Fast-forward') && !made.has(hash))
        made.set(hash, branch);
    }
  }
  // last commit of each deleted branch that nothing points to any more
  const known = new Set(linesOf(await git.long('rev-list', '--branches', '--remotes'))),
    gone = new Map<string, string>();
  for (const hash of commits) {
    const branch = made.get(hash)!;
    if (!known.has(hash) && !heads.has(branch)) gone.set(branch, hash);
  }
  return { made, gone };
}

/** What a merge message says about the branch it merged: its name and pull request. */
function nameFromMerge(subject: string): [name: string, pr: string] {
  const pull = subject.match(/Merge pull request #(\d+) from (\S+)/);
  if (pull) return [pull[2].slice(pull[2].indexOf('/') + 1), '#' + pull[1]];
  const bitbucket = subject.match(/^Merged in (\S+) \(pull request (#\d+)\)/);
  if (bitbucket) return [bitbucket[1], bitbucket[2]];
  const merge =
    subject.match(/Merge (?:remote-tracking )?branch(?:es)? '([^']+)'/) ??
    subject.match(/^Merge (\S+)(?: into \S+)?$/);
  return merge ? [merge[1].replace(/^(origin|upstream)\//, ''), ''] : ['', ''];
}

const pushAll = <T>(to: T[], from: T[]) => {
  for (const x of from) to.push(x); // push(...from) fails on very long lists
};
const addTo = <K>(m: Map<K, number>, k: K, n = 1) => m.set(k, (m.get(k) ?? 0) + n);
const countOf = <K>(list: K[]) => {
  const m = new Map<K, number>();
  for (const k of list) addTo(m, k);
  return m;
};
/** Most common first; equal counts keep the order they were first seen in. */
export const byCount = <K>(m: Map<K, number>) => [...m].sort((a, b) => b[1] - a[1]).map(([k]) => k);
const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export async function buildHistory(git: Git, main: string): Promise<RawHistory> {
  const heads = await git.heads(),
    { made, gone } = await readReflog(git, main, heads),
    everything = ['--branches', '--remotes', ...gone.values()];

  const log = await git.long(
      'log',
      '--topo-order',
      '--reverse',
      ...everything,
      '--format=%H%x1f%P%x1f%ct%x1f%an%x1f%s',
    ),
    rows = linesOf(log).map((l) => l.split('\x1f')),
    index = new Map(rows.map((r, i) => [r[0], i])),
    parents = rows.map((r) => r[1].split(' ').flatMap((p) => index.get(p) ?? [])),
    time = rows.map((r) => +r[2]),
    subject = (i: number) => rows[i][4];
  // clocks lie; a child is never older than its parent
  parents.forEach((ps, i) => {
    for (const p of ps) time[i] = Math.max(time[i], time[p]);
  });

  // Give every commit to one line, starting with the main line.
  const owner = new Array<number>(rows.length).fill(-1),
    drafts: Draft[] = [];
  /** The commits from `tip` back to the first one that already has a line, oldest first. */
  const chain = (tip: number): [commits: number[], stop: number | undefined] => {
    const out: number[] = [];
    let c: number | undefined = tip;
    while (c !== undefined && owner[c] < 0) {
      out.push(c);
      c = parents[c][0];
    }
    return [out.reverse(), c];
  };
  const claim = (commits: number[], line: number) => {
    for (const c of commits) owner[c] = line;
  };
  const add = (c: number[], fork: number | undefined, merges: number[], p: number, n: string, pr = '') => {
    claim(c, drafts.length);
    return drafts.push({ n, pr, c, f: fork ?? null, m: merges, p, o: 0 }) - 1;
  };
  const extend = (line: number, commits: number[]) => {
    const before = drafts[line].c.length;
    claim(commits, line);
    pushAll(drafts[line].c, commits);
    return before;
  };
  /** Claims every branch merged into `line`, oldest first. */
  const absorb = (line: number, start = 0) => {
    for (const merge of drafts[line].c.slice(start)) {
      for (const p of parents[merge].slice(1)) {
        const [commits, stop] = chain(p);
        if (!commits.length) continue;
        const [name, pr] = nameFromMerge(subject(merge)),
          o = stop === undefined ? -1 : owner[stop];
        // Continues a branch that was merged before (a maintenance line): same branch, one more merge.
        if (o > 0 && o !== line && drafts[o].c.at(-1) === stop && drafts[o].p === line) {
          const before = extend(o, commits);
          drafts[o].m.push(merge);
          absorb(o, before);
        } else absorb(add(commits, stop, [merge], line, name || clip(subject(commits.at(-1)!), 40), pr));
      }
    }
  };

  absorb(add(chain(index.get(heads.get(main)!)!)[0], undefined, [], -1, main));
  const tipsOf = async (where: string, format: string) =>
    (await git.lines('for-each-ref', where, '--sort=committerdate', `--format=%(objectname) ${format}`))
      .map((l) => splitOnce(l, ' '))
      .filter(([, name]) => name !== 'HEAD');
  const local = await tipsOf('refs/heads', '%(refname:short)'),
    remote = await tipsOf('refs/remotes', '%(refname:lstrip=3)');
  const tips = [
    ...local,
    ...remote.filter(([, n]) => !heads.has(n)),
    ...[...gone].map(([n, hash]): [string, string] => [hash, n]),
    // fetched but not pulled yet: the server's copy is ahead of the local branch
    ...remote.filter(([, n]) => heads.has(n)),
  ];
  for (const [hash, name] of tips) {
    const tip = index.get(hash);
    if (tip === undefined) continue; // moved while we were reading, or not a commit
    const [commits, stop] = chain(tip);
    if (!commits.length) continue;
    const o = stop === undefined ? 0 : owner[stop];
    if (o > 0 && drafts[o].c.at(-1) === stop) {
      const before = extend(o, commits);
      drafts[o].n = name;
      drafts[o].o = 1;
      absorb(o, before);
    } else {
      const k = add(commits, stop, [], o, name);
      drafts[k].o = gone.has(name) ? 2 : 1;
      absorb(k);
    }
  }

  const now = time.reduce((a, b) => Math.max(a, b), 0),
    lines: RawLine[] = drafts.map((d, k) => ({
      ...d,
      t0: time[d.f ?? d.c[0]],
      t1: d.o || !k ? now : time[d.m.at(-1)!],
    }));
  const { files, x } = await findOverlaps(git, everything, lines, (hash) => owner[index.get(hash)!]);
  // The server's branches name finished work too. On the main line only its usual main branches count, or an
  // old release branch would claim everything before it.
  const usual = remote.filter(([h, n]) => !heads.has(n) && (KEEP.includes(n) || owner[index.get(h)!] > 0)),
    marks = new Map([...usual, ...local].map(([h, n]): [number, string] => [index.get(h)!, n])),
    { homes, home, folded } = findHomes(rows, lines, time, made, marks, new Set(heads.keys()));
  const { paths, ch } = await countChanges(git, everything, index, rows.length);
  const authors = [...new Set(rows.map((r) => r[3]))].sort(compareText),
    authorIndex = new Map(authors.map((a, i) => [a, i]));
  return {
    repo: path.basename(git.repo).replace(/\.git$/, ''),
    main,
    now,
    authors,
    files,
    homes,
    home,
    folded,
    refs: local.map(([hash, n]) => [n, index.get(hash)!]),
    // The two zeros are counts the page no longer uses. They keep older files, such as flask.json, readable.
    c: rows.map((r, i) => [
      r[0].slice(0, 7),
      time[i],
      authorIndex.get(r[3])!,
      clip(r[4], 90),
      parents[i],
      0,
      0,
      owner[i],
    ]),
    b: lines,
    x,
    paths,
    ch,
  };
}

/** How many branches the picture can name and colour before it turns to noise. */
const MOST_BRANCHES = 24;

/**
 * The named branch of each commit. The reflog knows best, but a fresh clone has none. There, the next branch
 * tip along the line decides, and then the name of the line itself, which came from its merge.
 */
function findHomes(
  rows: string[][],
  lines: RawLine[],
  time: number[],
  made: Map<string, string>,
  tips: Map<number, string>,
  mine: Set<string>,
): { homes: string[]; home: number[]; folded: number } {
  const home = rows.map((r) => made.get(r[0]) ?? '');
  lines.forEach((line, k) => {
    let next = k && line.o ? line.n : '';
    for (const c of line.c.toReversed()) {
      next = tips.get(c) ?? next;
      home[c] ||= next || line.n;
    }
    if (k && !line.o) line.n = byCount(countOf(line.c.map((c) => home[c])))[0];
  });
  const folded = foldSmall(lines, home, mine),
    order = [...rows.keys()].sort((a, b) => time[a] - time[b] || a - b),
    homes = [...new Set(order.map((i) => home[i]))],
    at = new Map(homes.map((h, i) => [h, i]));
  return { homes, home: home.map((h) => at.get(h)!), folded };
}

/** When there are too many branches to show, the smallest become part of the branch they joined. */
function foldSmall(lines: RawLine[], home: string[], mine: Set<string>): number {
  const count = countOf(home),
    main = lines[0].n;
  if (count.size <= MOST_BRANCHES) return 0;
  const rank = (n: string) => (n === main ? 2 : mine.has(n) ? 1 : 0),
    keep = new Set(
      byCount(count)
        .sort((a, b) => rank(b) - rank(a))
        .slice(0, MOST_BRANCHES),
    );
  // A line always comes after the one it left, so its parent is already settled.
  for (const line of lines) {
    const joined = line.m.at(-1) ?? line.f,
      into = joined === null ? main : home[joined];
    for (const c of line.c) if (!keep.has(home[c])) home[c] = into;
  }
  return count.size - new Set(home).size;
}

/** Pairs of branches alive at once that touched the same file, ignoring files everybody touches. */
async function findOverlaps(
  git: Git,
  everything: string[],
  lines: RawLine[],
  lineOf: (hash: string) => number,
): Promise<Pick<RawHistory, 'files' | 'x'>> {
  const touched = new Map<number, Set<string>>(),
    log = await git.long(
      'log',
      ...everything,
      '--no-merges',
      '--no-renames',
      '--name-only',
      '--format=%x1e%H',
    );
  let line = -1;
  for (const l of log.split('\n')) {
    if (l.startsWith('\x1e')) line = lineOf(l.slice(1));
    else if (l && line > 0) {
      if (!touched.has(line)) touched.set(line, new Set());
      touched.get(line)!.add(l);
    }
  }
  const by = new Map<string, number[]>();
  for (const [k, files] of touched) for (const f of files) by.has(f) ? by.get(f)!.push(k) : by.set(f, [k]);
  const pairs = new Map<string, { a: number; b: number; files: string[] }>(),
    noisy = Math.max(12, lines.length * 0.06);
  for (const [f, ks] of by) {
    if (ks.length > noisy) continue;
    ks.forEach((a, i) => {
      for (const b of ks.slice(i + 1)) {
        const x = lines[a],
          y = lines[b];
        if (x.t0 >= y.t1 || y.t0 >= x.t1 || x.p === b || y.p === a) continue;
        const key = `${a} ${b}`,
          pair = pairs.get(key);
        pair ? pair.files.push(f) : pairs.set(key, { a, b, files: [f] });
      }
    });
  }
  const files = [...new Set([...pairs.values()].flatMap((p) => p.files))].sort(compareText),
    at = new Map(files.map((f, i) => [f, i])),
    // files few others touch say the most
    rare = (f: string, g: string) => by.get(f)!.length - by.get(g)!.length || compareText(f, g);
  return {
    files,
    x: [...pairs.values()]
      .sort((p, q) => p.a - q.a || p.b - q.b)
      .map((p) => [
        p.a,
        p.b,
        p.files
          .sort(rare)
          .slice(0, 6)
          .map((f) => at.get(f)!),
        p.files.length,
      ]),
  };
}

/** Lines changed per file in each commit. */
async function countChanges(git: Git, everything: string[], index: Map<string, number>, commits: number) {
  const paths = new Map<string, number>();
  if (await git.isPartial()) return { paths: [], ch: [] };
  const ch = Array.from({ length: commits }, (): FileChange[] => []);
  for (const { hash, files } of await numstat(git, [...everything, '--no-renames'])) {
    const at = index.get(hash);
    if (at === undefined) continue;
    for (const [file, added, removed] of files) {
      if (!paths.has(file)) paths.set(file, paths.size);
      ch[at].push([paths.get(file)!, added ?? 0, removed ?? 0]);
    }
  }
  return { paths: [...paths.keys()], ch };
}

/** Lines added and removed per file, for each commit that is not a merge. Null means a binary file. */
export async function numstat(git: Git, args: string[]) {
  const safe = ['--no-merges', '--no-ext-diff', '--no-textconv', '--numstat', '--format=%x1e%H%x1f'],
    log = await git.long('log', '-z', ...args, ...safe),
    count = (x: string) => (x === '-' ? null : +x);
  return log
    .split('\x1e')
    .slice(1)
    .map((part) => {
      const [hash, rest] = splitOnce(part, '\x1f'),
        items = rest.split('\0'),
        files: [path: string, added: number | null, removed: number | null][] = [];
      for (let i = 0; i < items.length; i++) {
        const m = items[i].match(/^\s*(\d+|-)\t(\d+|-)\t([^]*)$/);
        if (!m) continue;
        let file = m[3];
        if (!file) {
          file = items[i + 2] ?? ''; // a rename lists the old name, then the new one
          i += 2;
        }
        files.push([file, count(m[1]), count(m[2])]);
      }
      return { hash, files };
    });
}
