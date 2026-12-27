// Keeps up with the repo while the page is open.
import { showNow, showWork } from './cards/work';
import { branches, commits, forgetTrail, indexHashes, load, podMode, repo } from './history';
import { startMore } from './input';
import { legend, setLens } from './lens';
import { podSetup, setForm } from './scene';
import { listStories } from './stories';
import { buttonOf, $, escapeHtml, generatedFile, reducedMotion } from './util';
import { syncBar, view } from './view';
import { findNew, lastVisit, loadSeen, rememberWatched, showSince } from './visit';
import type { Facts, Live, Lens, RepoData } from './types';

export let facts: Facts | null = null;

let lastPoll = 0;

/** The repo's state right now, or null until the server has answered. */
export let live: Live | null = null;

/** For places that can only be reached once the server has answered. */
export function needLive(): Live {
  if (!live) throw Error('The live state has not loaded yet.');
  return live;
}

let liveVersion = 0;

let polling = false;

export async function poll() {
  if (document.hidden || polling) return;
  polling = true;
  try {
    const gap = Date.now() - lastPoll;
    lastPoll = Date.now();
    const r = await fetch('/api/state');
    if (!r.ok) return;
    const s: Live = await r.json();
    if (s.repo !== repo.repo) return;
    const first = !live,
      sig = (s: Live | null) => JSON.stringify([s?.health, s?.host]),
      h = sig(live);
    live = s;
    if (liveVersion && s.version !== liveVersion) {
      liveVersion = s.version;
      await adoptNew(gap < 9000);
    }
    liveVersion = s.version;
    if (first) loadSeen();
    if (s.more && s.more !== facts?.version) {
      facts = await (await fetch('/api/more')).json();
      if (view.lens === 'life') setLens('life');
      listStories();
    }
    showNow();
    if (first || h !== sig(s)) listStories();
  } catch {
    /* plain file server: no live data */
  } finally {
    polling = false;
  }
}

async function adoptNew(watched: boolean) {
  // history moved: rebuild, then let only the new part grow in
  const old = new Set(commits.map((c) => c.h)),
    d: RepoData = await (await fetch('history.json', { cache: 'no-cache' })).json();
  load(d);
  if (!podMode) return location.reload();
  indexHashes();
  forgetTrail();
  const form = view.form;
  podSetup();
  setForm(form, false);
  const fresh = commits.filter((c) => !old.has(c.h));
  if (watched && lastVisit) rememberWatched(fresh);
  findNew();
  if (fresh.length && !reducedMotion) {
    view.now = Math.max(0, Math.min(...fresh.map((c) => c.at)) - 0.02);
    view.rate = 60;
    view.play = true;
    syncBar();
  }
}

export function startLive() {
  indexHashes();
  $('names').innerHTML = [
    ...branches.map((g) => g.n),
    ...(repo.paths || []).filter((p) => !generatedFile.test(p)).slice(0, 3000),
  ]
    .map((n) => `<option value="${escapeHtml(n)}">`)
    .join('');
  startMore();
  $('now').onclick = showWork;
  $('since').onclick = showSince;
  $('lens').hidden = false;
  $('lens').onclick = (e) => {
    const b = buttonOf(e);
    if (b) setLens(b.dataset.l as Lens);
  };
  legend();
  $('dclose').onclick = () => $('diff').close();
  $('diff').onclick = (e) => {
    if (e.target === $('diff')) $('diff').close();
  };
  if (!new URLSearchParams(location.search).get('repo')) {
    poll();
    setInterval(poll, 4000);
    document.addEventListener('visibilitychange', poll);
  }
}
