// Things worked out from the repo as it is today: what would clash, what survived, and what is heavy.
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { ClashPair, Facts, Live, RawHistory } from '../src/types';
import { type Git, inTurns, linesOf, RunError, splitOnce } from './git';
import { numstat } from './history';

/** Branches that are never offered for deletion. */
export const KEEP = ['main', 'master', 'develop', 'dev'];

/** Which branches are finished, and which would clash if merged today. */
export async function forecast(git: Git, main: string, data: RawHistory): Promise<Live['health']> {
  const heads = await git.heads(),
    busy = await git.busy(),
    inside = await git.mergedInto(main),
    stays = new Set([...busy, main, ...KEEP]);
  const tips = [[main, heads.get(main)!]];
  for (const [n, hash] of heads) if (!inside.has(n)) tips.push([n, hash]);
  const known = new Set(tips.map(([n]) => n));
  for (const l of data.b) if (l.o && !known.has(l.n)) tips.push([l.n, data.c[l.c.at(-1)!][0]]);
  const some = tips.slice(0, 10),
    todo = some.flatMap(([a, x], i) => some.slice(i + 1).map(([b, y]) => ({ a, b, x, y })));

  // Trial merges write their results to a throwaway folder, never to the repo.
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'git-graph-'));
  try {
    const common = await git.one('rev-parse', '--path-format=absolute', '--git-common-dir'),
      env = {
        ...git.env,
        GIT_OBJECT_DIRECTORY: tmp,
        GIT_ALTERNATE_OBJECT_DIRECTORIES: path.join(common, 'objects'),
      },
      flags = ['merge-tree', '--write-tree', '--name-only', '--no-messages', '-z'];
    const pairs = await inTurns(todo, 4, async ({ a, b, x, y }): Promise<ClashPair | null> => {
      try {
        const out = await git.run([...flags, x, y], { env, ok: [0, 1] });
        return { a, b, files: out.split('\0').slice(1).filter(Boolean) };
      } catch (e) {
        if (e instanceof RunError) return null; // for example, branches with nothing in common
        throw e;
      }
    });
    return {
      safe: [...heads.keys()].filter((n) => inside.has(n) && !stays.has(n)),
      pairs: pairs.filter((p) => p !== null),
    };
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

/** Files that hold data or are made by tools, so their lines say nothing about who wrote what. */
const DATA =
  /\.(lock|tsbuildinfo|png|jpe?g|gif|webp|pdf|svg|zip|ico|map|sum|csv|json|xml|dxf|dwg|xlsx?|docx?|pptx?|ttf|woff2?|bin|txt)$|(^|\/)(package-lock|pnpm-lock)|\.min\.\w+$/i;

/** Slower facts: how much of each commit's code still exists, and which files made the repo heavy. */
export async function dig(git: Git, main: string, version: number): Promise<Facts | Record<string, never>> {
  if (await git.isPartial()) return {};
  const tip = await git.one('rev-parse', `refs/heads/${main}`);
  const [added, alive, weight] = [
    await linesAdded(git, tip),
    await linesAlive(git, tip),
    await weigh(git, tip),
  ];
  const kept: NonNullable<Facts['alive']> = {};
  for (const [hash, n] of added) if (n) kept[hash.slice(0, 7)] = [Math.min(alive.get(hash) ?? 0, n), n];
  return { version, alive: kept, ...weight };
}

async function linesAdded(git: Git, tip: string): Promise<Map<string, number>> {
  const added = new Map<string, number>();
  for (const { hash, files } of await numstat(git, [tip, '-w', '-M']))
    added.set(
      hash,
      files.reduce((n, [file, plus]) => n + (DATA.test(file) ? 0 : (plus ?? 0)), 0),
    );
  return added;
}

async function linesAlive(git: Git, tip: string): Promise<Map<string, number>> {
  const files: string[] = [];
  for (const row of (await git.long('ls-tree', '-r', '-l', '-z', tip)).split('\0')) {
    if (!row) continue;
    const [meta, file] = splitOnce(row, '\t'),
      [, kind, , size] = meta.split(/\s+/);
    if (kind === 'blob' && +size < 1_000_000 && !DATA.test(file)) files.push(file);
  }
  const alive = new Map<string, number>();
  await inTurns(files, 4, async (file) => {
    try {
      const blame = await git.run(['blame', '-w', '--porcelain', tip, '--', file]);
      for (const [, hash] of blame.matchAll(/^([0-9a-f]{40}) \d+ \d+/gm))
        alive.set(hash, (alive.get(hash) ?? 0) + 1);
    } catch (e) {
      if (!(e instanceof RunError)) throw e; // skip the odd file git cannot blame
    }
  });
  // The same patch committed on several branches is credited once by git; share that credit between the copies.
  const twins = new Map<string, string[]>(),
    log = ['log', '-p', '--no-merges', '--no-ext-diff', '--no-textconv', tip];
  for (const l of linesOf(await git.pipe(log, ['patch-id', '--stable']))) {
    const [patch, hash] = l.split(' ');
    twins.has(patch) ? twins.get(patch)!.push(hash) : twins.set(patch, [hash]);
  }
  for (const hashes of twins.values()) {
    const best = Math.max(...hashes.map((h) => alive.get(h) ?? 0));
    for (const h of hashes) alive.set(h, best);
  }
  return alive;
}

/** Every version of every file, by the space it takes. */
async function weigh(git: Git, tip: string): Promise<Pick<Facts, 'total' | 'gone' | 'heavy'>> {
  const here = new Set(
    (await git.long('ls-tree', '-r', '-z', tip))
      .split('\0')
      .filter(Boolean)
      .map((r) => splitOnce(r, '\t')[0].split(' ')[2]),
  );
  /** the commit each version first appeared in */
  const born = new Map<string, string>(),
    raw = ['--reverse', '--branches', '--remotes', '--no-merges', '--raw', '--no-abbrev', '--no-renames'];
  let commit = '';
  for (const l of (await git.long('log', ...raw, '--format=%x1e%H')).split('\n')) {
    if (l.startsWith('\x1e')) commit = l.slice(1);
    else if (l.startsWith(':')) {
      const blob = l.split(' ')[3];
      if (!born.has(blob)) born.set(blob, commit);
    }
  }
  const sizes = await git.pipe(
    ['rev-list', '--objects', '--branches', '--remotes'],
    ['cat-file', '--batch-check=%(objecttype) %(objectname) %(objectsize:disk) %(rest)'],
  );
  const blobs = linesOf(sizes)
    .filter((r) => r.startsWith('blob '))
    .map((r) => {
      const [, id, size] = r.split(' ', 3);
      return { id, size: +size, path: r.slice(`blob ${id} ${size} `.length) };
    })
    .sort((a, b) => b.size - a.size);
  const sum = (list: typeof blobs) => list.reduce((n, b) => n + b.size, 0);
  return {
    total: sum(blobs),
    gone: sum(blobs.filter((b) => !here.has(b.id))),
    heavy: blobs.slice(0, 40).map((b) => ({
      path: b.path,
      size: b.size,
      c: (born.get(b.id) ?? '').slice(0, 7),
      here: here.has(b.id),
    })),
  };
}
