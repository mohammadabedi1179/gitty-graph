// The card in the right column, and the rows it is made of.
import { flyTo } from '../camera';
import { showCommit } from './commit';
import { startCompare } from './compare';
import { showDiff } from './diff';
import { followFile } from './file';
import { showClash } from './merge';
import { saveNote } from './notes';
import { branches, commits, podMode, repo } from '../history';
import { moreCardClick } from '../input';
import { needLive } from '../live';
import { $, day, escapeHtml, fileName, folderOf, press, sizeText } from '../util';
import { clearInfo, finish, relight, view } from '../view';
import { markSeen } from '../visit';

export const commitRow = (i: number, right?: string) =>
  `<li><button type="button" data-c="${i}">${escapeHtml(commits[i].s)}<span>${right ?? `${sizeText(commits[i])}${escapeHtml(branches[commits[i].g].n)}, ${day(commits[i].t)}`}</span></button></li>`;

export function clearSelection() {
  clearInfo();
  view.cmp = null;
  view.pick = view.moment = view.hover = -1;
  finish();
  flyTo(0, 0, 1);
}

export function showCard(html: string) {
  $('card').innerHTML =
    html + '<p><button class="act" type="button" data-back>Back to the whole</button></p>';
  $('card').hidden = false;
  $('moments').hidden = true;
  $('card').parentElement!.scrollTop = 0;
  syncPressed();
  relight();
}

export const fileRow = (p: string, attr: string, right: string, sub?: string) =>
  `<li><button type="button" class="f" ${attr}><b>${escapeHtml(fileName(p))}</b>${right}<small>${escapeHtml(sub ?? folderOf(p))}</small></button></li>`;

export const branchLink = (n: string) => {
  const g = branches.find((q) => q.n === n);
  return g
    ? `<button class="act" type="button" data-g="${g.i}" style="margin:0">${escapeHtml(n)}</button>`
    : escapeHtml(n);
};

export function cardClick(b: HTMLElement) {
  const s = b.dataset;
  if (moreCardClick(b)) return true;
  if (s.cmp) startCompare(+s.cmp);
  else if (s.note) saveNote(s.note);
  else if ('seen' in s) markSeen();
  else if (s.diff) {
    const p = s.path ?? repo.paths[+s.p!];
    showDiff(s.diff, p, repo.paths.indexOf(p));
  } else if (s.work !== undefined) showDiff('work', s.work, repo.paths.indexOf(s.work));
  else if (s.c) showCommit(+s.c);
  else if (s.file) followFile(+s.file);
  else if (s.pair) showClash(needLive().health.pairs![+s.pair]);
  else return false;
  return true;
}

export function syncPressed() {
  const on = podMode ? view.pick : view.person;
  press('#people', (b) => +b.dataset.a! === on);
  $('people').classList.toggle('some', on >= 0);
  press('#moments', (_, i) => i === view.moment);
}

export function showWhole() {
  view.cmp = null;
  clearInfo();
  view.pick = view.moment = view.person = view.hover = -1;
  $('card').hidden = true;
  $('moments').hidden = false;
  syncPressed();
  relight();
  flyTo(0, 0, 1);
}
