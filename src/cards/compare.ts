// Compare two points.
import { clearSelection, commitRow, fileRow, showCard } from './card';
import { commits, lines, repo } from '../history';
import { escapeHtml, generatedFile, last, messageOf, number, plural, plusMinus } from '../util';
import { view } from '../view';
import type { Comparison } from '../types';

const pointName = (i: number) => {
  const r = repo.refs.find((r) => r[1] === i);
  return r ? r[0] : commits[i].h;
};

export function startCompare(i: number) {
  clearSelection();
  view.cmp = i;
  view.commit = i;
  const tip = last(lines[0].c);
  showCard(
    `<h2 style="font-size:25px">Compare ${escapeHtml(pointName(i))}</h2><p>${escapeHtml(commits[i].s)}</p><p>Now pick the other point: click any commit or branch, or search for one.</p>${tip !== i ? `<ol>${commitRow(tip, `The latest on ${escapeHtml(repo.main)}`)}</ol>` : ''}`,
  );
}

export async function showCompare(a: number, b: number) {
  if (commits[a].t > commits[b].t || (commits[a].t === commits[b].t && a > b)) [a, b] = [b, a];
  clearSelection();
  view.link = [a, b];
  view.clash = [...new Set([commits[a].g, commits[b].g])];
  view.clashN = -1;
  const title = `<h2 style="font-size:24px">${escapeHtml(pointName(a))} to ${escapeHtml(pointName(b))}</h2>`,
    mine = view.link;
  showCard(title + '<p>Comparing…</p>');
  try {
    const r = await fetch(`/api/compare?a=${commits[a].h}&b=${commits[b].h}`),
      j: Comparison & { error?: string } = await r.json();
    if (!r.ok) throw Error(j.error);
    if (view.link !== mine) return;
    const fs = j.files.sort((x, y) => (y[1] || 0) + (y[2] || 0) - (x[1] || 0) - (x[2] || 0)),
      code = fs.filter((f) => !generatedFile.test(f[0])),
      list = code.length ? code : fs;
    showCard(`${title}<p>${j.left ? `They split apart: ${plural(j.left, 'commit')} only on the first, ${number(j.right)} only on the second.` : `${plural(j.right, 'commit')} apart, in a straight line.`}</p>
     <p>${
       fs.length
         ? `${plural(fs.length, 'file')} differ ${plusMinus(
             fs.reduce((s, f) => s + (f[1] || 0), 0),
             fs.reduce((s, f) => s + (f[2] || 0), 0),
           )}`
         : 'The files are identical.'
     } Changes in line endings are left out.</p><ol>${list
       .slice(0, 60)
       .map((f) =>
         fileRow(
           f[0],
           `data-diff="${commits[a].h}..${commits[b].h}" data-path="${escapeHtml(f[0])}"`,
           f[1] === null ? '<span class="pm">binary</span>' : plusMinus(f[1], f[2] ?? 0),
         ),
       )
       .join(
         '',
       )}</ol>${fs.length > 60 || (list !== fs && fs.length > list.length) ? `<p>${number(fs.length - Math.min(60, list.length))} more not listed, mostly data files.</p>` : ''}<ol>${commitRow(a, 'First point')}${commitRow(b, 'Second point')}</ol>`);
  } catch (e) {
    showCard(`${title}<p>Could not compare them. ${escapeHtml(messageOf(e))}</p>`);
  }
}
