// One commit.
import { camera, flyTo } from '../camera';
import { branchLink, fileRow, showCard } from './card';
import { showCompare } from './compare';
import { testNote } from './gitlab';
import { noteBox } from './notes';
import { branches, commits, isFolded, madeOn, people, repo } from '../history';
import { survivalNote } from '../lens';
import { live } from '../live';
import { day, escapeHtml, number, plural, plusMinus } from '../util';
import { clearInfo, finish, view } from '../view';

export function showCommit(i: number, move: boolean = true) {
  if (view.cmp === i) return;
  if (view.cmp != null) {
    const a = view.cmp;
    view.cmp = null;
    return showCompare(a, i);
  }
  clearInfo();
  view.pick = commits[i].g;
  view.moment = view.hover = -1;
  finish();
  view.commit = i;
  const c = commits[i],
    fs = [...(c.f || [])].sort((a, b) => b[1] + b[2] - a[1] - a[2]);
  if (move) flyTo(c.x, c.y, Math.max(camera.z, 3.2));
  const extra =
    live && live.unpushed.includes(c.h) ? '<p>Only on this computer. It has not been pushed.</p>' : '';
  showCard(`<h2 style="font-size:22px">${escapeHtml(c.s)}</h2><p>${escapeHtml(people.names[c.a])}, ${day(c.t)}<br>${c.h} on ${isFolded(c.id) ? `<button class="act" type="button" data-k="${c.id}" style="margin:0">${escapeHtml(madeOn(i))}</button>` : branchLink(branches[c.g].n)}</p>${extra}${testNote(c.h)}${survivalNote([i])}${live ? noteBox(c.h) : ''}${live ? `<p><button class="act" type="button" data-cmp="${i}">Compare with another point</button></p>` : ''}
   ${
     fs.length
       ? `<p>${plural(fs.length, 'file')} changed ${plusMinus(c.add, c.del)}</p><ol>${fs
           .slice(0, 40)
           .map((x) =>
             fileRow(repo.paths[x[0]], `data-diff="${c.h}" data-p="${x[0]}"`, plusMinus(x[1], x[2])),
           )
           .join('')}</ol>${fs.length > 40 ? `<p>And ${number(fs.length - 40)} more.</p>` : ''}`
       : `<p>${c.par.length > 1 ? 'A merge. Its changes are in the commits it brought together.' : 'No files changed.'}</p>`
   }`);
}
