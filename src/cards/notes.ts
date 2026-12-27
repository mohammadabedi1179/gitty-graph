// Notes live beside this app, never in the repo.
import { clearSelection, commitRow, showCard } from './card';
import { byHash, commits } from '../history';
import { needLive } from '../live';
import { listStories } from '../stories';
import { $, escapeHtml } from '../util';
import { view } from '../view';

export const noteBox = (h: string) =>
  `<p><label for="note">Your note</label><textarea id="note" maxlength="2000" placeholder="Only saved on this computer">${escapeHtml(needLive().notes[h] || '')}</textarea><button class="act" type="button" data-note="${h}">Save note</button></p>`;

export async function saveNote(h: string) {
  const state = needLive();
  const b = document.querySelector<HTMLButtonElement>('[data-note]')!,
    text = $('note').value;
  b.textContent = 'Saving…';
  try {
    const r = await fetch('/api/note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ c: h, text }),
      }),
      j = await r.json();
    if (!r.ok) throw Error(j.error);
    state.notes = j.notes;
    b.textContent = text.trim() ? 'Saved' : 'Removed';
    listStories();
    setTimeout(() => (b.textContent = 'Save note'), 1800);
  } catch (e) {
    b.textContent = 'Not saved. Try again';
  }
}

export function showNotes() {
  const state = needLive();
  const l = Object.keys(state.notes)
    .filter((h) => byHash.has(h))
    .map((h) => byHash.get(h)!);
  clearSelection();
  view.marks = { list: l, rgb: [1, 0.86, 0.6] };
  showCard(
    `<h2>Your notes</h2><ol>${l
      .sort((a, b) => commits[b].at - commits[a].at)
      .map((i) => commitRow(i, escapeHtml(state.notes[commits[i].h])))
      .join('')}</ol>`,
  );
}
