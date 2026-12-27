// What is new since you last looked, remembered by this browser.
import { branchLink, clearSelection, commitRow, showCard, showWhole } from './cards/card';
import { showNow } from './cards/work';
import { commits, repo } from './history';
import { needLive } from './live';
import { escapeHtml, plural } from './util';
import { view } from './view';
import type { Commit } from './types';

interface News {
  list: number[];
  born: string[];
  gone: string[];
  moved: string[];
  clash: string[];
}
interface Visit {
  t: number;
  commits: string[];
  refs: Record<string, string>;
  clash: Record<string, number>;
}

export let news: News | null = null;

export let lastVisit: Visit | null = null;

const seenKey = () => 'seen:' + repo.repo;

const refMap = (): Record<string, string> => Object.fromEntries(repo.refs.map(([n, c]) => [n, commits[c].h]));

const clashes = (): Record<string, number> =>
  Object.fromEntries(
    (needLive().health.pairs || []).filter((p) => p.a === repo.main).map((p) => [p.b, p.files.length]),
  );

function saveVisit() {
  try {
    localStorage.setItem(seenKey(), JSON.stringify(lastVisit));
  } catch {
    /* private window: nothing to remember */
  }
}

export function loadSeen() {
  try {
    lastVisit = JSON.parse(localStorage.getItem(seenKey()) ?? 'null');
  } catch {
    lastVisit = null;
  }
  if (!lastVisit?.commits) return markSeen(true);
  findNew();
}

export function findNew() {
  const before = lastVisit;
  if (!before) return;
  const s = new Set(before.commits),
    r = refMap(),
    c = clashes(),
    list = commits.map((_, i) => i).filter((i) => !s.has(commits[i].h));
  news = {
    list,
    born: Object.keys(r).filter((n) => !before.refs[n]),
    gone: Object.keys(before.refs).filter((n) => !r[n]),
    moved: Object.keys(r).filter((n) => before.refs[n] && before.refs[n] !== r[n]),
    clash: Object.keys(c).filter((n) => c[n] > (before.clash[n] || 0)),
  };
}

export function sinceText() {
  if (!news) return '';
  const n = news,
    p = [
      n.list.length && plural(n.list.length, 'new commit'),
      n.born.length && plural(n.born.length, 'new branch'),
      n.gone.length && `${plural(n.gone.length, 'branch')} deleted`,
      n.clash.length && `new conflicts with ${n.clash.map(escapeHtml).join(', ')}`,
    ].filter(Boolean);
  return p.length ? p.join(', ') + '.' : '';
}

export function rememberWatched(fresh: Commit[]) {
  if (!lastVisit) return;
  lastVisit.commits.push(...fresh.map((c) => c.h));
  lastVisit.refs = refMap();
  saveVisit();
}

export function markSeen(quiet?: boolean) {
  lastVisit = { t: Date.now(), commits: commits.map((c) => c.h), refs: refMap(), clash: clashes() };
  saveVisit();
  findNew();
  showNow();
  if (quiet !== true) showWhole();
}

export function showSince() {
  if (!news || !lastVisit) return;
  const n = news;
  clearSelection();
  view.marks = { list: n.list, rgb: [1, 0.8, 0.42] };
  const names = (t: string, l: string[]) => (l.length ? `<p>${t} ${l.map(branchLink).join(', ')}.</p>` : '');
  showCard(
    `<h2 style="font-size:27px">Since you last looked</h2><p>On ${new Date(lastVisit.t).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}.</p>${names('New branches:', n.born)}${names('Moved on:', n.moved)}${n.gone.length ? `<p>Deleted: ${n.gone.map(escapeHtml).join(', ')}.</p>` : ''}${n.clash.length ? `<p>New conflicts with ${escapeHtml(repo.main)}: ${n.clash.map(branchLink).join(', ')}.</p>` : ''}<ol>${[
      ...n.list,
    ]
      .reverse()
      .slice(0, 40)
      .map((i) => commitRow(i))
      .join('')}</ol><p><button class="act" type="button" data-seen>Mark all as seen</button></p>`,
  );
}
