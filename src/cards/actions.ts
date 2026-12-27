// Branch buttons: always ask, never force.
import { showWhole } from './card';
import { workSummary } from './work';
import { repo } from '../history';
import { live, needLive, poll } from '../live';
import { messageOf, $, escapeHtml, plural, postJson } from '../util';
import type { Action } from '../types';

const isLocal = (n: string) => live && live.heads && Object.hasOwn(live.heads, n);

export function branchButtons(n: string) {
  if (!isLocal(n)) return '';
  const { branch: at, health } = needLive(),
    b = (d: Action, t: string) =>
      `<button class="act" type="button" data-do="${d}" data-name="${escapeHtml(n)}">${t}</button>`,
    o: string[] = [];
  if (n !== at) {
    o.push(b('switch', 'Switch to it'));
    if (at !== 'HEAD' && !(at === repo.main && health.safe?.includes(n)))
      o.push(b('merge', `Merge into ${escapeHtml(at)}`));
  }
  if (health.safe?.includes(n)) o.push(b('delete', 'Delete'));
  return o.length ? `<p>${o.join('')}</p>` : '';
}

export const deleteButton = (n: string) =>
  isLocal(n)
    ? `<button class="act" type="button" data-do="delete" data-name="${escapeHtml(n)}" style="width:auto;margin:2px 0 0">Delete</button>`
    : '';

export function confirmAction(d: Exclude<Action, 'restore'>, n: string) {
  const state = needLive();
  const at = state.branch,
    w = workSummary(),
    tracked = state.dirty.length - w.un,
    p = state.health.pairs?.find((p) => (p.a === at && p.b === n) || (p.b === at && p.a === n));
  let stop = '';
  const T = {
    switch: [
      `Switch to ${n}?`,
      `The files in your folder will change to match ${n}.${tracked ? ` You have ${plural(tracked, 'uncommitted change')}. Git carries them along, or stops if any would be overwritten.` : ''}`,
      'Switch',
    ],
    merge: [
      `Merge ${n} into ${at}?`,
      `This adds the commits from ${n} to ${at} on this computer. Nothing is pushed.`,
      'Merge',
    ],
    delete: [
      `Delete ${n}?`,
      `Only the name on this computer goes. All its commits are in ${repo.main}, and any copy on the server stays. You can undo this until the app restarts.`,
      'Delete',
    ],
  }[d];
  if (d === 'merge' && tracked)
    stop = `You have ${plural(tracked, 'uncommitted change')} to tracked files. Commit or stash them first, so the merge cannot mix with them.`;
  else if (d === 'merge' && p?.files.length)
    stop = `They conflict in ${plural(p.files.length, 'file')}. Do this merge in your editor, where you can solve them.`;
  $('atitle').textContent = T[0];
  $('atext').textContent = stop || T[1];
  $('ayes').hidden = !!stop;
  $('ayes').disabled = false;
  $('ayes').textContent = T[2];
  $('ano').textContent = stop ? 'Close' : 'Cancel';
  $('ayes').onclick = () => runAction(d, n);
  $('ask').showModal();
  $('ano').focus();
}

async function runAction(d: Action, n: string) {
  const state = needLive();
  $('ayes').disabled = true;
  $('atext').textContent = 'Working…';
  try {
    const j = await postJson<{ done: string }>('/api/branch', {
      do: d,
      name: n,
      tip: state.heads[n] || '',
      on: state.branch,
    });
    $('ask').close();
    showWhole();
    toast(j.done, d === 'delete' ? n : null);
    await poll();
  } catch (e) {
    $('ayes').hidden = true;
    $('ano').textContent = 'Close';
    $('atext').textContent = `Git did not do it. ${messageOf(e)}`;
    if (!$('ask').open) $('ask').showModal();
  }
}

let toastT: number | undefined;

function toast(t: string, undo?: string | null) {
  const el = $('toast');
  el.textContent = t + ' ';
  if (undo) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'act';
    b.style.margin = '0 0 0 10px';
    b.textContent = 'Undo';
    b.onclick = () => {
      el.hidden = true;
      runAction('restore', undo);
    };
    el.append(b);
  }
  el.hidden = false;
  clearTimeout(toastT);
  toastT = setTimeout(() => (el.hidden = true), undo ? 30000 : 6000);
}
