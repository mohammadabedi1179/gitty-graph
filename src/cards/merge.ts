// Merge forecast and finished branches.
import { flyTo } from '../camera';
import { deleteButton } from './actions';
import { branchLink, fileRow, showCard } from './card';
import { branchNamed, branches, repo } from '../history';
import { needLive } from '../live';
import { escapeHtml, plural } from '../util';
import { clearInfo, finish, view } from '../view';
import type { ClashPair } from '../types';

export function showClash(p: ClashPair) {
  const pairs = needLive().health.pairs ?? [];
  clearInfo();
  view.pick = view.moment = view.hover = -1;
  finish();
  const gs = [branchNamed(p.a), branchNamed(p.b)].filter((g) => g >= 0);
  view.clash = gs;
  view.clashN = p.files.length;
  flyTo(0, 0, 1);
  const rest = pairs.filter((q) => q !== p);
  showCard(`<h2 style="font-size:24px">If ${escapeHtml(p.b)} met ${escapeHtml(p.a)}</h2><p>${p.files.length ? `Merging them today would conflict in <strong>${plural(p.files.length, 'file')}</strong>.` : 'They would merge cleanly today.'}</p>
   <ol>${p.files
     .slice(0, 40)
     .map((f) => {
       const i = repo.paths.indexOf(f);
       return i >= 0 ? fileRow(f, `data-file="${i}"`, '') : `<li>${escapeHtml(f)}</li>`;
     })
     .join('')}</ol>
   ${
     rest.length
       ? `<p>Other pairs:</p><ol style="margin-top:0">${rest
           .sort((x, y) => y.files.length - x.files.length)
           .map(
             (q) =>
               `<li><button type="button" data-pair="${pairs.indexOf(q)}">${escapeHtml(q.b)} and ${escapeHtml(q.a)}<span>${q.files.length ? plural(q.files.length, 'conflict') : 'Clean'}</span></button></li>`,
           )
           .join('')}</ol>`
       : ''
   }`);
}

export function showSafe() {
  const state = needLive();
  clearInfo();
  view.pick = view.moment = view.hover = -1;
  finish();
  const s = state.health.safe;
  view.clash = s.map(branchNamed).filter((g) => g >= 0);
  view.clashN = -1;
  flyTo(0, 0, 1);
  showCard(
    `<h2 style="font-size:26px">Finished branches</h2><p>Everything on these is already in ${branchLink(repo.main)}. Deleting the names on this computer would lose no commits.</p><ol>${s
      .map((n) => {
        const g = branchNamed(n);
        return g >= 0
          ? `<li><button type="button" data-g="${g}">${escapeHtml(n)}<span>${plural(branches[g].c.length, 'commit')}</span></button>${deleteButton(n)}</li>`
          : `<li>${escapeHtml(n)}<span>No commits of its own</span>${deleteButton(n)}</li>`;
      })
      .join('')}</ol>`,
  );
}
