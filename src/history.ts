// Turns history.json into the data everything else draws from.
import { wheel } from './color';
import { hash } from './util';
import type { Branch, Commit, Line, People, Pod, Repo, RepoData } from './types';

export let turns = 3.6;

export let innerRadius = 0.15;

let ringGap = (1 - innerRadius) / turns;

export let podMode = false;

export let branches: Branch[] = [];

export let pods: Pod[] = [];

export let homeOf: number[] = [];

// 0..1 for how much a commit changed; log scale, so a huge data import does not drown everything else.
export const magnitude = (c: Commit) =>
  c.lines === undefined ? 0.35 : Math.min(1, Math.log10(1 + c.lines) / 3.6);

/** Below 1 when all branches together would not fit the picture at full size. */
let room = 1;
const soft = (n: number) => (n <= 150 ? n : 150 * Math.pow(n / 150, 0.3));
/** Commits a branch counts for when it is drawn. True for small projects; giants grow slowly, so they still fit. */
export const bulk = (n: number) => soft(n) * room;

/** How many of `threads` to draw per commit. Big histories get by with fewer. */
export const threadsPer = (threads: number, least = 1) =>
  Math.max(least, Math.round(threads * Math.min(1, 700 / commits.length)));

export let repo: Repo;

export let commits: Commit[];

export let lines: Line[];

export let people: People;

export let nest: number[][];

export let hits: [line: number, files: number[], count: number][][];

export let firstTime: number;

export let lastTime: number;

export const isBot = (n: string) => /\[bot\]|dependabot|pre-commit/i.test(n);

export function load(d: RepoData) {
  repo = d as Repo; // S, T and at are added below
  const canon = new Map<string, number>(),
    ids = d.authors.map((a) => {
      const k = a.normalize('NFC');
      if (!canon.has(k)) canon.set(k, canon.size);
      return canon.get(k)!;
    }),
    names = [...canon.keys()];
  commits = d.c.map(([h, t, a, s, par, , , b]) => ({ h, t, a: ids[a], s, par, b }) as Commit); // the rest is worked out below
  lines = d.b;
  if ((d.ch || []).length)
    commits.forEach((c, i) => {
      c.f = d.ch![i];
      c.add = c.f.reduce((s, x) => s + x[1], 0);
      c.del = c.f.reduce((s, x) => s + x[2], 0);
      c.lines = c.add + c.del;
    });
  firstTime = Math.min(...commits.map((c) => c.t));
  lastTime = d.now;
  const count = names.map(() => 0);
  commits.forEach((c) => count[c.a]++);
  const top = names
    .map((_, i) => i)
    .filter((i) => !isBot(names[i]))
    .sort((a, b) => count[b] - count[a])
    .slice(0, 6);
  people = { names, count, top, slot: names.map((_, i) => top.indexOf(i)) };
  podMode = !!d.homes?.length;
  if (podMode) return loadPods(d as RepoData & { homes: string[] });
  // Time is part calendar, part activity, so busy years get room and quiet ones still show.
  const ts = commits.map((c) => c.t).sort((a, b) => a - b);
  repo.S = (t) => {
    let lo = 0,
      hi = ts.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      ts[m] <= t ? (lo = m + 1) : (hi = m);
    }
    return (0.4 * (t - firstTime)) / (lastTime - firstTime || 1) + (0.6 * lo) / ts.length;
  };
  repo.T = (s) => {
    let lo = firstTime,
      hi = lastTime;
    for (let i = 0; i < 32; i++) {
      const m = (lo + hi) / 2;
      repo.S(m) < s ? (lo = m) : (hi = m);
    }
    return hi;
  };
  nest = lines.map(() => []);
  lines.forEach((b, k) => k && nest[b.p].push(k));
  hits = lines.map(() => []);
  d.x.forEach(([a, b, f, n]) => {
    hits[a].push([b, f, n]);
    hits[b].push([a, f, n]);
  });
  hits.forEach((h) => h.sort((a, b) => b[2] - a[2]));
  const at = (k: number, t: number) => {
    const s = repo.S(t);
    if (k <= 0) return s;
    const b = lines[k],
      u = b.r1 > b.r0 ? Math.max(0, Math.min(1, (s - b.r0) / (b.r1 - b.r0))) : 0.5;
    return b.s0 + (b.s1 - b.s0) * u;
  };
  repo.at = at;
  const grow = (k: number) => {
    // parents first
    const b = lines[k];
    if (k) {
      b.r0 = repo.S(b.t0);
      b.r1 = repo.S(b.t1);
      b.s1 = at(b.p, b.t1);
      b.s0 = at(b.p, b.t0);
      const n = b.c.length,
        min = 0.0026 * (0.7 + 0.55 * Math.log2(1 + n)) * (0.8 + 0.5 * hash(k)),
        lo = b.p ? lines[b.p].s0 : 0,
        hi = b.p ? lines[b.p].s1 : 1;
      if (b.s1 - b.s0 < min) {
        b.s0 = b.s1 - min;
        if (b.s0 < lo) {
          b.s0 = lo;
          b.s1 = Math.min(hi, lo + min);
        }
        b.tight = true;
      }
      b.depth = b.p ? lines[b.p].depth + 1 : 1;
      b.dir = b.p ? lines[b.p].dir : b.m.length > 1 ? -1 : 1;
      const len = (b.s1 - b.s0) * turns * 2 * Math.PI * 0.6,
        room = ringGap * (b.dir > 0 ? 0.6 : 0.33) * Math.pow(0.5, b.depth - 1);
      b.h =
        b.dir *
        room *
        (1 - Math.exp((-len * (1.25 + 0.9 * hash(k + 9))) / room)) *
        (0.72 + 0.28 * hash(k + 3));
      b.skew = 0.72 + 0.5 * hash(k + 5);
    } else {
      b.s0 = 0;
      b.s1 = 1;
      b.h = 0;
      b.depth = 0;
      b.dir = 1;
      b.r0 = 0;
      b.r1 = 1;
    }
    const tally: Record<number, number> = {};
    b.c.forEach((c) => (tally[commits[c].a] = (tally[commits[c].a] || 0) + 1));
    b.lead = +Object.entries(tally).sort((x, y) => y[1] - x[1])[0][0];
    b.c.forEach((c, i) => {
      commits[c].at = !k
        ? repo.S(commits[c].t)
        : b.tight
          ? b.s0 + ((b.s1 - b.s0) * (i + 1)) / (b.c.length + 1)
          : at(k, commits[c].t);
    });
    nest[k].forEach(grow);
  };
  grow(0);
}

function loadPods(d: RepoData & { homes: string[] }) {
  pods = [];
  homeOf = [];
  turns = Math.max(1.25, Math.min(3.6, 1.72 + Math.log10(commits.length / 180) * 1.25));
  innerRadius = 0.2;
  ringGap = (1 - innerRadius) / turns;
  commits.forEach((c, i) => (c.g = d.home[i]));
  branches = d.homes.map((n, i) => {
    const base = wheel(i, d.homes.length);
    return { n, i, c: [], ids: [], rgb: base, base, from: -1, kids: [] };
  });
  commits.forEach((c, i) => branches[c.g].c.push(i));
  commits.forEach((c) => (c.rgb = branches[c.g].rgb));
  room = Math.min(1, 900 / branches.reduce((sum, g) => sum + soft(g.c.length), 0));
  nest = lines.map(() => []);
  lines.forEach((b, k) => k && nest[b.p].push(k));
  hits = lines.map(() => []);
  d.x.forEach(([a, b, f, n]) => {
    hits[a].push([b, f, n]);
    hits[b].push([a, f, n]);
  });
  const PAD = 2.6,
    seq = commits.map((_, i) => i).sort((a, b) => commits[a].t - commits[b].t || a - b);
  let pos = 0.4,
    cur: Pod | null = null;
  for (const i of seq) {
    const c = commits[i];
    if (c.b === 0) {
      if (!cur || cur.g !== c.g) {
        pos += PAD;
        cur = { g: c.g, c: [], s0: 0, s1: 0, w: 0, id: 0 };
        pods.push(cur);
      }
      cur.c.push(i);
      pos += 1;
    } else pos += 0.5;
    c.pos = pos;
  }
  const total = pos + PAD * 0.7;
  commits.forEach((c) => (c.at = c.pos / total));
  repo.S = (t) => {
    let v = 0;
    for (const i of seq) {
      if (commits[i].t > t) break;
      v = commits[i].at;
    }
    return v;
  };
  repo.T = (s) => {
    let v = firstTime;
    for (const i of seq) {
      const c = commits[i];
      if (c.at <= s) v = c.t;
      else if (!c.b) break; // the main line is in order; branches can reach ahead of it
    }
    return v;
  };
  repo.at = (k, t) => {
    const s = repo.S(t),
      b = lines[k];
    return k <= 0 ? s : Math.max(b.s0, Math.min(b.s1, s));
  };
  pods.forEach((q, j) => {
    const a = commits[q.c[0]].at,
      z = commits[q.c[q.c.length - 1]].at,
      p = pods[j - 1],
      n = pods[j + 1];
    q.s0 = p ? (commits[p.c[p.c.length - 1]].at + a) / 2 : 0;
    q.s1 = n ? (z + commits[n.c[0]].at) / 2 : 1;
    q.id = lines.length + j;
    q.w = Math.min(
      0.1,
      0.016 + 0.0125 * Math.sqrt(bulk(q.c.length)),
      (q.s1 - q.s0) * turns * 2.2,
      ringGap * 0.3,
    );
    q.c.forEach((c) => (commits[c].id = q.id));
    homeOf[q.id] = q.g;
  });
  lines[0].s0 = 0;
  lines[0].s1 = 1;
  lines[0].h = 0;
  lines[0].depth = 0;
  lines[0].dir = 1;
  const grow = (k: number) => {
    const used: { r: number; a: number; z: number }[] = [];
    const list = nest[k]
      .map((j) => {
        const b = lines[j];
        const fork = b.f === null ? null : commits[b.f];
        b.s0 = !fork
          ? Math.max(lines[k].s0, commits[b.c[0]].at - 0.01)
          : fork.b === k || k === 0
            ? fork.at
            : lines[k].s0;
        const last = commits[b.c[b.c.length - 1]].at,
          min = Math.min(0.3, 0.02 + 0.006 * b.c.length);
        // an open branch may reach a little past the newest commit, but not wind on by itself
        b.s1 = b.o ? Math.max(last + 0.008, Math.min(b.s0 + min, 1.08)) : commits[b.m[b.m.length - 1]].at;
        if (k) b.s1 = Math.min(b.s1, lines[k].s1);
        b.s1 = Math.max(b.s1, b.s0 + 0.01);
        return j;
      })
      .sort((x, y) => lines[y].s1 - lines[y].s0 - (lines[x].s1 - lines[x].s0));
    for (const j of list) {
      const b = lines[j];
      let r = 0;
      while (used.some((u) => u.r === r && u.a < b.s1 && u.z > b.s0)) r++;
      used.push({ r, a: b.s0, z: b.s1 });
      b.depth = lines[k].depth + 1;
      b.dir = k ? lines[k].dir : r % 3 === 1 ? -1 : 1;
      const lane = k ? 1 : [1, 1, 0.66, 0.36, 0.62, 0.2][r] || 0.5,
        room = ringGap * (b.dir > 0 ? 0.6 : 0.4) * (k ? 0.32 : 1),
        len = (b.s1 - b.s0) * turns * 2 * Math.PI * 0.7;
      b.h = b.dir * Math.min(room * lane, len * 1.1);
      b.skew = 0.8 + 0.35 * hash(j);
      const n: Record<number, number> = {};
      b.c.forEach((c) => (n[commits[c].g] = (n[commits[c].g] || 0) + 1));
      homeOf[j] = +Object.entries(n).sort((x, y) => y[1] - x[1])[0][0];
      b.c.forEach((c, i) => {
        commits[c].at = b.s0 + ((b.s1 - b.s0) * (i + 1)) / (b.c.length + (b.o ? 0.35 : 1));
        commits[c].id = j;
      });
      grow(j);
    }
  };
  grow(0);
  homeOf.forEach((g, id) => branches[g].ids.push(id));
  // A branch whose few commits sit inside another branch's loop still gets an identity of its own.
  let extra = lines.length + pods.length;
  branches.forEach((g) => {
    if (g.ids.length) return;
    g.inner = true;
    homeOf[extra] = g.i;
    g.ids.push(extra);
    g.c.forEach((c) => (commits[c].id = extra));
    extra++;
  });
  branches.forEach((g) => {
    const f = commits[g.c[0]],
      p = f.par[0];
    g.from = p === undefined ? -1 : commits[p].g;
    g.kids = [];
  });
  branches.forEach((g) => g.from >= 0 && g.from !== g.i && branches[g.from].kids.push(g.i));
}

/** More than three years: dates need their year. */
export const longHistory = () => lastTime - firstTime > 3 * 365 * 86400;

export const lineAt = (k: number, t: number) => repo.at(k, t);

export const birthOf = (g: Branch) => commits[g.c[0]].at;

export let byHash: Map<string, number> = new Map();

let trail: { f: number; c: number[] } | null = null;

export const fileCommits = (f: number): number[] =>
  (trail && trail.f === f
    ? trail
    : (trail = {
        f,
        c: commits
          .map((_, i) => i)
          .filter((i) => commits[i].f && commits[i].f.some((x) => x[0] === f))
          .sort((a, b) => commits[a].at - commits[b].at),
      })
  ).c;

/** True for a line whose branch was too small to list, so it counts as part of the branch it joined. */
export const isFolded = (id: number) =>
  !!repo.folded && id > 0 && id < lines.length && lines[id].n !== branches[homeOf[id]].n;

/** The name of the branch a commit was made on, small ones included. */
export const madeOn = (commit: number) => {
  const { id, g } = commits[commit];
  return isFolded(id) ? lines[id].n : branches[g].n;
};

export const branchNamed = (n: string) => branches.findIndex((g) => g.n === n);

export const indexHashes = () => (byHash = new Map(commits.map((c, i) => [c.h, i])));

export const idCount = () => (podMode ? homeOf.length : lines.length);

export const idsOfBranch = (g: number) => branches[g].ids;

export function forgetTrail() {
  trail = null;
}
