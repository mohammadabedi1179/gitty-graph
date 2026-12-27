// One branch.
import { flyToIds } from '../camera';
import { branchButtons } from './actions';
import { syncPressed } from './card';
import { showCompare } from './compare';
import { hostNote } from './gitlab';
import { summaryNote } from './summary';
import { branches, commits, hits, homeOf, lines, isFolded, nest, people, podMode, repo } from '../history';
import { survivalNote } from '../lens';
import { live } from '../live';
import { $, day, escapeHtml, last, number, plural, sizeText, span } from '../util';
import { clearInfo, finish, relight, view } from '../view';
import type { Branch } from '../types';

function branchNote(q: Branch) {
  if (!live) return '';
  const h = live.health,
    out = [];
  if (h.safe?.includes(q.n)) out.push(`Finished: everything here is already in ${escapeHtml(repo.main)}.`);
  if (q.n === live.branch) out.push('You are on this branch now.');
  const n = q.c.filter((c) => live!.unpushed.includes(commits[c].h)).length;
  if (n) out.push(`${plural(n, 'commit')} not pushed.`);
  const p = h.pairs?.find((p) => p.a === repo.main && p.b === q.n);
  if (p)
    out.push(
      p.files.length
        ? `Merging it into ${escapeHtml(repo.main)} today would conflict in <button class="act" type="button" data-pair="${h.pairs!.indexOf(p)}" style="margin:0">${plural(p.files.length, 'file')}</button>.`
        : `It would merge into ${escapeHtml(repo.main)} cleanly today.`,
    );
  return (
    summaryNote(q) +
    (out.length ? `<p>${out.join(' ')}</p>` : '') +
    survivalNote(q.c) +
    hostNote(q.n) +
    branchButtons(q.n) +
    `<p><button class="act" type="button" data-cmp="${q.c.at(-1)}">Compare with another point</button></p>`
  );
}

export function pickBranch(g: number, move: boolean = true) {
  if (view.cmp != null) {
    const a = view.cmp,
      z = last(branches[g].c);
    if (z === a) return;
    view.cmp = null;
    return showCompare(a, z);
  }
  clearInfo();
  view.pick = g;
  view.moment = view.hover = -1;
  finish();
  const q = branches[g];
  if (move) flyToIds(q.ids);
  const names = new Map();
  q.c.forEach((c) => names.set(commits[c].a, (names.get(commits[c].a) || 0) + 1));
  const most = [...names].sort((a, b) => b[1] - a[1]),
    shown = most.length > 6 ? 5 : 6;
  const who = most
    .slice(0, shown)
    .map(([a, n]) => `${escapeHtml(people.names[a])}${names.size > 1 ? ` (${n})` : ''}`)
    .join(', ')
    .concat(most.length > shown ? ` and ${number(most.length - shown)} more` : '');
  const firstDay = commits[q.c[0]].t,
    lastDay = commits[q.c[q.c.length - 1]].t,
    own = q.ids.filter((k) => k < lines.length),
    ended = own.find((k) => lines[k].o),
    btn = (i: number) =>
      `<button class="act" type="button" data-g="${i}" style="margin:0">${escapeHtml(branches[i].n)}</button>`,
    refs = repo.refs.filter(([n, c]) => n !== q.n && commits[c].g === g).map((r) => escapeHtml(r[0]));
  const stretches = q.ids.length,
    fate =
      ended === undefined
        ? ''
        : lines[ended].o === 2
          ? 'It was dropped and deleted, and only survives in your local git log.'
          : 'It was never merged.';
  $('card').innerHTML =
    `<h2>${escapeHtml(q.n)}</h2><p><strong>${plural(q.c.length, 'commit')}</strong> by ${who}.</p>
   <p>${day(firstDay) === day(lastDay) ? `All on ${day(firstDay)}.` : `From ${day(firstDay)} to ${day(lastDay)}${stretches > 1 ? `, in ${stretches} stretches` : ''}.`} ${fate}</p>` +
    branchNote(q) +
    (q.from >= 0 && q.from !== g ? `<p>Grew from ${btn(q.from)}.</p>` : '') +
    (q.kids.length ? `<p>Led to ${q.kids.map(btn).join(', ')}.</p>` : '') +
    (refs.length ? `<p>Also resting on its commits: ${refs.join(', ')}.</p>` : '') +
    `<ol>${q.c
      .slice(-7)
      .reverse()
      .map(
        (c) =>
          `<li><button type="button" data-c="${c}">${escapeHtml(commits[c].s)}<span>${sizeText(commits[c])}${day(commits[c].t)}</span></button></li>`,
      )
      .join('')}</ol><button class="act" type="button" data-back>Back to the whole</button>`;
  $('card').hidden = false;
  $('moments').hidden = true;
  $('card').parentElement!.scrollTop = 0;
  syncPressed();
  relight();
}

export function pickLine(k: number, move: boolean = true) {
  if (podMode && !isFolded(k)) return pickBranch(homeOf[Math.max(k, 0)] ?? commits[lines[0].c[0]].g, move);
  if (podMode) {
    clearInfo();
    view.pick = -1;
    view.line = k;
  } else view.pick = k;
  view.moment = -1;
  view.person = -1;
  view.hover = -1;
  if (k > 0) {
    if (view.now < lines[k].s1) finish();
    if (move) flyToIds([k]);
    lineCard(k);
  } else {
    $('card').hidden = true;
    $('moments').hidden = false;
  }
  syncPressed();
  relight();
}

function lineCard(k: number) {
  const b = lines[k],
    who = [...new Set(b.c.map((c) => commits[c].a))].sort(
      (x, y) => b.c.filter((c) => commits[c].a === y).length - b.c.filter((c) => commits[c].a === x).length,
    ),
    names =
      who
        .slice(0, 2)
        .map((a) => escapeHtml(people.names[a]))
        .join(' and ') + (who.length > 2 ? ` and ${number(who.length - 2)} more` : '');
  const swallowed = b.m.length === 1 && nest[k].length > 20,
    hs = [...new Map(hits[k].map((h) => [lines[h[0]].n, h])).values()].slice(0, 3);
  $('card').innerHTML =
    `<h2>${escapeHtml(b.n)}</h2><p><strong>${plural(b.c.length, 'commit')}</strong> by ${names}.</p>
   <p>${b.f === null ? 'Started from nothing' : `Left ${escapeHtml(lines[b.p].n)}`} on ${day(b.t0)} and ${b.o ? 'is still out there.' : `came back after ${span(b.t1 - b.t0)}${b.m.length > 1 ? `, merging ${b.m.length} times along the way` : ''}.`}${nest[k].length ? ` ${plural(nest[k].length, 'branch')} grew from it.` : ''}</p>` +
    (swallowed
      ? `<p>So much grew here that this was probably ${escapeHtml(repo.main)} itself for a while, before a merge folded it back in.</p>`
      : '') +
    (hs.length
      ? `<p>Changed the same files at the same time as ${hs.map((h) => `<button class="act" type="button" data-k="${h[0]}" style="margin:0">${escapeHtml(lines[h[0]].n)}</button>`).join(', ')}.</p>`
      : '') +
    `<ol>${b.c
      .slice(-6)
      .reverse()
      .map(
        (c) =>
          `<li>${escapeHtml(commits[c].s)}<span>${escapeHtml(people.names[commits[c].a])}, ${day(commits[c].t)}</span></li>`,
      )
      .join(
        '',
      )}</ol>${b.p > 0 ? `<button class="act" type="button" data-k="${b.p}">Go to its parent</button>` : ''}<button class="act" type="button" data-back>Back to the whole</button>`;
  $('card').hidden = false;
  $('moments').hidden = true;
}
