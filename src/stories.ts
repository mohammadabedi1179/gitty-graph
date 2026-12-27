// The list of things worth looking at.
import { activity, showActivity } from './cards/activity';
import { followFile } from './cards/file';
import { showHost } from './cards/gitlab';
import { showHeavy } from './cards/heavy';
import { showClash, showSafe } from './cards/merge';
import { showNotes } from './cards/notes';
import { showPeople } from './cards/people';
import {
  branches,
  commits,
  homeOf,
  idsOfBranch,
  isBot,
  isFolded,
  lastTime,
  lines,
  nest,
  people,
  podMode,
  repo,
} from './history';
import { facts, live } from './live';
import {
  $,
  day,
  escapeHtml,
  fileName,
  fileSize,
  generatedFile,
  last,
  month,
  number,
  plural,
  span,
} from './util';
import { view } from './view';
import type { Commit, Line, Story } from './types';

function moreStories(): Story[] {
  const m: Story[] = [],
    h = live?.host;
  if (h?.host) {
    const o = (h.mrs || []).filter((x) => x.state === 'opened').length,
      f = Object.values(h.tests || {}).filter((x) => x.status === 'failed').length;
    m.push(
      h.on
        ? {
            t: 'Merge requests',
            d: `${number(o)} open. ${f ? `Tests failed on ${plural(f, 'commit')}.` : 'No failed tests.'}`,
            go: showHost,
          }
        : { t: 'Connect GitLab', d: h.error || 'Show merge requests and test results.', go: showHost },
    );
  }
  const a = activity();
  m.push(
    {
      t: 'When the work happened',
      d: `${a.best[0] > 1 ? `Longest streak: ${plural(a.best[0], 'day')}. ` : ''}Busiest day: ${plural(a.days.get(a.top)!.length, 'commit')}.`,
      go: showActivity,
    },
    {
      t: 'People',
      d: `${plural(new Set(commits.map((c) => c.a)).size, 'person')}, scored by volume of work.`.replace(
        'persons',
        'people',
      ),
      go: showPeople,
    },
  );
  return m;
}

function infoStories(): Story[] {
  const m: Story[] = [];
  if (live?.health?.pairs) {
    const bad = live.health.pairs
      .filter((p) => p.files.length)
      .sort((a, b) => +(b.a === repo.main) - +(a.a === repo.main) || b.files.length - a.files.length);
    if (bad.length)
      m.push({
        t: 'Merge forecast',
        d: `${bad[0].b} would clash with ${bad[0].a} in ${plural(bad[0].files.length, 'file')}.`,
        go: () => showClash(bad[0]),
      });
    if (live.health.safe.length)
      m.push({
        t: 'Safe to delete',
        d: `${plural(live.health.safe.length, 'branch')} already merged into ${repo.main}.`,
        go: showSafe,
      });
  }
  if (live && Object.keys(live.notes).length)
    m.unshift({
      t: 'Your notes',
      d: `${plural(Object.keys(live.notes).length, 'note')} pinned to commits.`,
      go: showNotes,
    });
  if (facts?.heavy?.length)
    m.push({
      t: 'The heaviest files',
      d: `History holds ${fileSize(facts.total)}, led by ${fileName(facts.heavy[0].path)}.`,
      go: showHeavy,
    });
  if (repo.paths?.length) {
    const n = repo.paths.map(() => 0);
    commits.forEach((c) => c.f && c.f.forEach((x) => n[x[0]]++));
    let b = -1;
    n.forEach((v, i) => {
      if (!generatedFile.test(repo.paths[i]) && (b < 0 || v > n[b])) b = i;
    });
    if (b >= 0 && n[b] > 2)
      m.push({
        t: 'The busiest file',
        d: `${fileName(repo.paths[b])} changed in ${number(n[b])} commits. Follow its path.`,
        go: () => followFile(b),
      });
  }
  if (live) m.push(...moreStories());
  return m;
}

export function listStories() {
  stories = podMode ? branchStories() : lineStories();
  $('moments').innerHTML = stories
    .map(
      (m, i) =>
        `<button type="button" data-i="${i}" aria-pressed="${i === view.moment}"><b>${escapeHtml(m.t)}</b><small>${escapeHtml(m.d)}</small></button>`,
    )
    .join('');
}

export let stories: Story[] = [];

function branchStories(): Story[] {
  const m: Story[] = [],
    ids = (gs: number[]) => [...new Set(gs)].flatMap(idsOfBranch),
    days: Record<string, Commit[]> = {};
  commits.forEach((c) => (days[day(c.t)] ??= []).push(c));
  const [d0, cs] = Object.entries(days).sort(
      (a, b) =>
        new Set(b[1].map((c) => c.g)).size - new Set(a[1].map((c) => c.g)).size || b[1].length - a[1].length,
    )[0],
    gs = new Set(cs.map((c) => c.g));
  if (gs.size > 2)
    m.push({
      t: `${gs.size} branches in one day`,
      d: `${plural(cs.length, 'commit')} on ${d0}.`,
      b: [...new Set(cs.map((c) => c.id))],
      zoom: 1,
    });
  const by = (o: Line['o']) => lines.map((_, k) => k).filter((k) => lines[k].o === o),
    name = (ks: number[]) => {
      const names = [...new Set(ks.map((k) => (isFolded(k) ? lines[k].n : branches[homeOf[k]].n)))];
      return names.length > 3
        ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`
        : names.join(' and ');
    },
    lost = by(2),
    open = by(1);
  if (lost.length)
    m.push({
      t: 'Tried and dropped',
      d: `${name(lost)}. Deleted, but still in your local git log.`,
      b: lost,
      zoom: 1,
    });
  if (open.length)
    m.push({
      t: 'Never merged',
      d: `${name(open)}, last touched ${day(commits[lines[open[0]].c[lines[open[0]].c.length - 1]].t)}.`,
      b: open,
      zoom: 1,
    });
  const spine = lines[0].c;
  let gap = 0,
    gi = 0;
  for (let i = 1; i < spine.length; i++) {
    const v = commits[spine[i]].t - commits[spine[i - 1]].t;
    if (v > gap) {
      gap = v;
      gi = i;
    }
  }
  if (gap > 14 * 86400)
    m.push({
      t: 'The long silence',
      d: `${span(gap)} without a commit here, from ${day(commits[spine[gi - 1]].t)}.`,
      b: [commits[spine[gi]].id],
    });
  const base = repo.refs.find((r) => /^(main|master)$/.test(r[0]));
  if (base && last(lines[0].c) !== base[1]) {
    const seen = new Set(),
      st = [base[1]];
    while (st.length) {
      const c = st.pop()!;
      if (seen.has(c)) continue;
      seen.add(c);
      st.push(...commits[c].par);
    }
    const tip = new Set(),
      s2 = [last(lines[0].c)];
    while (s2.length) {
      const c = s2.pop()!;
      if (tip.has(c)) continue;
      tip.add(c);
      s2.push(...commits[c].par);
    }
    const n = [...tip].filter((c) => !seen.has(c)).length;
    if (n > 5)
      m.push({
        t: `Where ${base[0]} stopped`,
        d: `Local ${base[0]} is ${number(n)} commits behind ${repo.main}.`,
        b: idsOfBranch(commits[base[1]].g),
      });
  }
  m.unshift(...infoStories());
  const big = [...people.names.keys()]
    .filter((a) => !isBot(people.names[a]))
    .sort((a, b) => people.count[b] - people.count[a])[1];
  if (big !== undefined)
    m.push({
      t: `${people.names[big]}’s part`,
      d: `${number(people.count[big])} of ${number(commits.length)} commits, on the lit branches.`,
      b: ids(commits.filter((c) => c.a === big).map((c) => c.g)),
    });
  return m;
}

function lineStories(): Story[] {
  const by: Record<number, Record<number, number>> = {};
  commits.forEach((c) => {
    const y = new Date(c.t * 1000).getUTCFullYear();
    (by[y] ??= {})[c.a] = (by[y][c.a] || 0) + 1;
  });
  // Whoever made the most commits in each year, bots aside.
  const lead: [year: number, person: number][] = [];
  for (const [y, o] of Object.entries(by)) {
    const most = Object.entries(o)
      .filter(([a]) => !isBot(people.names[+a]))
      .sort((a, b) => b[1] - a[1])[0];
    if (most) lead.push([+y, +most[0]]);
  }
  const during = (a: number, b: number, who?: number) =>
      lines
        .map((_, k) => k)
        .filter(
          (k) =>
            k &&
            lines[k].t1 >= a &&
            lines[k].t1 < b &&
            (who === undefined || lines[k].c.some((c) => commits[c].a === who)),
        ),
    ys = (y: number) => Date.UTC(y, 0, 1) / 1000,
    m: Story[] = [];
  const eras: { a: number; y0: number; y1: number }[] = [];
  for (const [y, a] of lead) {
    const l = eras[eras.length - 1];
    if (l && l.a === a) l.y1 = y;
    else eras.push({ a, y0: y, y1: y });
  }
  eras
    .sort((p, q) => q.y1 - q.y0 - (p.y1 - p.y0))
    .slice(0, 3)
    .sort((p, q) => p.y0 - q.y0)
    .forEach((e, i) =>
      m.push({
        t: i ? `${people.names[e.a]} takes over` : `${people.names[e.a]} begins`,
        d:
          e.y0 === e.y1
            ? `Led the work in ${e.y0}.`
            : `Led the work from ${e.y0} to ${e.y1 === new Date(lastTime * 1000).getUTCFullYear() ? 'today' : e.y1}.`,
        b: during(ys(e.y0), ys(e.y1 + 1), e.a),
      }),
    );
  const one = lines.map((_, k) => k).filter((k) => k && lines[k].m.length === 1),
    big = [...one].sort((a, b) => nest[b].length - nest[a].length)[0];
  if (big && nest[big].length > 20)
    m.push({
      t: 'Main loses its way',
      d: `For ${span(lines[big].t1 - lines[big].t0)}, ${number(nest[big].length)} branches grew on a side path instead.`,
      k: big,
    });
  const old = one
    .filter((k) => k !== big)
    .sort((a, b) => lines[b].t1 - lines[b].t0 - (lines[a].t1 - lines[a].t0))[0];
  if (old)
    m.push({
      t: 'The longest way home',
      d: `${lines[old].n} came back after ${span(lines[old].t1 - lines[old].t0)}.`,
      k: old,
    });
  const mo: Record<number, number> = {};
  commits.forEach((c) => {
    const q = new Date(c.t * 1000),
      k = q.getUTCFullYear() * 12 + q.getUTCMonth();
    mo[k] = (mo[k] || 0) + 1;
  });
  const [bk, bn] = Object.entries(mo).sort((a, b) => b[1] - a[1])[0],
    Y = Math.floor(+bk / 12),
    M = +bk % 12,
    from = Date.UTC(Y, M, 1) / 1000,
    to = Date.UTC(Y, M + 1, 1) / 1000;
  const bb = during(from, to);
  if (bb.length)
    m.push({ t: 'The busiest month', d: `${number(bn)} commits in ${month(from + 864e3)}.`, b: bb, zoom: 1 });
  const open = lines.map((_, k) => k).filter((k) => lines[k].o);
  if (open.length)
    m.push({
      t: open.length === 1 ? 'One loose thread' : `${open.length} loose threads`,
      d: `${open
        .slice(0, 2)
        .map((k) => lines[k].n)
        .join(' and ')}${open.length > 2 ? ` and ${open.length - 2} more` : ''} not merged yet.`,
      b: open,
      zoom: 1,
    });
  return m;
}
