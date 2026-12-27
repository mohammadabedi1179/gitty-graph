// The files that make history large.
import { clearSelection, fileRow, showCard } from './card';
import { byHash, repo } from '../history';
import { facts } from '../live';
import { escapeHtml, fileSize, folderOf } from '../util';
import { view } from '../view';

export function showHeavy() {
  if (!facts?.heavy) return;
  const { heavy, total, gone } = facts;
  const l = [...new Set(heavy.map((h) => byHash.get(h.c)).filter((i) => i !== undefined))];
  clearSelection();
  view.marks = { list: l, rgb: [1, 0.62, 0.4] };
  showCard(
    `<h2 style="font-size:27px">The heaviest files</h2><p>All versions of all files take ${fileSize(total)}.${gone > 1e6 ? ` ${fileSize(gone)} of that is old versions or deleted files that ${escapeHtml(repo.main)} no longer uses.` : ''}</p><ol>${heavy
      .slice(0, 20)
      .map((h) => {
        const i = byHash.get(h.c);
        return fileRow(
          h.path,
          i === undefined ? 'disabled' : `data-c="${i}"`,
          `<span class="pm">${fileSize(h.size)}</span>`,
          `${folderOf(h.path)}${h.here ? '' : ' (no longer used)'}`,
        );
      })
      .join('')}</ol><p>Click one to see the commit that added it.</p>`,
  );
}
