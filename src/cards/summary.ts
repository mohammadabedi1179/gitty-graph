// Summaries by Claude.
import { pickBranch } from './branch';
import { branches, commits } from '../history';
import { live, needLive } from '../live';
import { escapeHtml, last, messageOf, postJson } from '../util';
import { view } from '../view';
import type { Branch } from '../types';

const summaryKey = (q: Branch) => `${q.n}@${commits[last(q.c)].h}`;

export function summaryNote(q: Branch) {
  if (!live) return '';
  const t = live.summaries?.[summaryKey(q)];
  return t
    ? `<p style="color:var(--ink)">${escapeHtml(t)}</p><p style="font-size:13px">Written by Claude from the commit messages.</p>`
    : live.claude
      ? `<p><button class="act" type="button" data-sum="${q.i}">Summarize with Claude</button><small style="display:block">Sends this branch's commit messages and file names to Claude, not the code.</small></p>`
      : '';
}

export async function askSummary(b: HTMLButtonElement) {
  const state = needLive();
  const q = branches[+b.dataset.sum!],
    k = summaryKey(q);
  b.disabled = true;
  b.textContent = 'Reading the commits…';
  try {
    const j = await postJson<{ text: string }>('/api/summary', { name: q.n, tip: commits[last(q.c)].h });
    state.summaries = { ...state.summaries, [k]: j.text };
    if (view.pick === q.i && view.commit < 0 && !view.link) pickBranch(q.i, false);
  } catch (e) {
    b.disabled = false;
    b.textContent = 'Try the summary again';
    const s = b.parentElement!.querySelector('small');
    if (s) s.textContent = messageOf(e);
  }
}
