// Work that is not committed or pushed yet.
import { flyTo } from '../camera';
import { branchLink, fileRow, showCard } from './card';
import { byHash, commits } from '../history';
import { live, needLive } from '../live';
import { $, escapeHtml, number, plural } from '../util';
import { clearInfo, finish, view } from '../view';
import { news, sinceText } from '../visit';
import type { Live } from '../types';

type Change = Live['dirty'][number];
export function workSummary() {
  const state = needLive();
  const n = (k: (x: Change) => boolean) => state.dirty.filter(k).length,
    un = n((x) => x[0] === '??'),
    del = n((x) => x[0] !== '??' && x[0].includes('D')),
    ed = state.dirty.length - un - del,
    st = n((x) => x[0] !== '??' && x[0][0] !== ' ');
  return {
    un,
    del,
    ed,
    st,
    text: [ed && `${number(ed)} edited`, del && `${number(del)} deleted`, un && `${number(un)} new`]
      .filter(Boolean)
      .join(', '),
  };
}

export function showWork() {
  const state = needLive();
  clearInfo();
  view.pick = view.moment = view.hover = -1;
  finish();
  const w = workSummary(),
    h = byHash.get(state.head);
  if (h !== undefined) {
    view.pick = commits[h].g;
    flyTo(commits[h].x, commits[h].y, 2.4);
  }
  const part = (t: string, k: (x: Change) => boolean) => {
    const l = state.dirty.filter(k);
    return l.length
      ? `<p>${t} (${number(l.length)})</p><ol style="margin-top:0">${l
          .slice(0, 25)
          .map((x) => fileRow(x[1].replace(/\/$/, ''), `data-work="${escapeHtml(x[1])}"`, ''))
          .join('')}</ol>${l.length > 25 ? `<p>And ${number(l.length - 25)} more.</p>` : ''}`
      : '';
  };
  showCard(`<h2>${state.dirty.length ? 'Not committed yet' : 'Nothing waiting'}</h2><p>You are on ${branchLink(state.branch)}.${state.dirty.length ? ` ${plural(state.dirty.length, 'change')}: ${w.text}. ${w.st ? `${number(w.st)} staged for the next commit.` : 'Nothing is staged.'}` : ' Every change is committed.'}</p>
   <p>${state.unpushed.length ? `${plural(state.unpushed.length, 'commit')} not pushed.` : state.remote ? 'All commits are pushed.' : 'This repo has no remote to push to.'}${
     state.stashes.length
       ? ` ${plural(state.stashes.length, 'stash')} set aside: ${state.stashes
           .slice(0, 4)
           .map((s) => escapeHtml(s[1]))
           .join('; ')}.`
       : ''
   }</p>
   ${part('Staged', (x) => x[0] !== '??' && x[0][0] !== ' ')}${part('Edited', (x) => x[0] !== '??' && x[0][0] === ' ' && x[0][1] !== 'D')}${part('Deleted', (x) => x[0] === ' D')}${part('New, not tracked', (x) => x[0] === '??')}`);
}

export function showNow() {
  const el = $('now');
  el.hidden = !live;
  if (!live) return;
  const w = workSummary();
  const n = $('since'),
    t = news && sinceText();
  n.hidden = !t;
  if (t) n.innerHTML = `<b>Since you last looked</b><small>${t}</small>`;
  el.innerHTML = `<b>On ${escapeHtml(live.branch)}</b><small>${live.dirty.length ? `${plural(live.dirty.length, 'change')} not committed: ${w.text}.` : 'Everything is committed.'} ${live.unpushed.length ? `${plural(live.unpushed.length, 'commit')} not pushed.` : live.remote ? 'All commits pushed.' : 'No remote.'}${live.stashes.length ? ` ${plural(live.stashes.length, 'stash')}.` : ''}</small>`;
}
