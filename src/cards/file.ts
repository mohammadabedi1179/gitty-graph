// Follow one file through history.
import { flyTo } from '../camera';
import { fileRow, showCard } from './card';
import { branches, commits, fileCommits, people, repo } from '../history';
import { day, escapeHtml, fileName, folderOf, generatedFile, plural, plusMinus } from '../util';
import { clearInfo, finish, view } from '../view';

export function followFile(f: number) {
  clearInfo();
  view.pick = view.moment = view.hover = -1;
  finish();
  view.file = f;
  flyTo(0, 0, 1);
  const cs = fileCommits(f),
    p = repo.paths[f],
    who = new Map(),
    near = new Map();
  let a = 0,
    d = 0;
  for (const i of cs) {
    const c = commits[i],
      x = c.f!.find((x) => x[0] === f)!;
    a += x[1];
    d += x[2];
    who.set(c.a, (who.get(c.a) || 0) + 1);
    if (c.f!.length < 40) for (const y of c.f!) if (y[0] !== f) near.set(y[0], (near.get(y[0]) || 0) + 1);
  }
  const gs = new Set(cs.map((i) => commits[i].g)),
    pals = [...near]
      .filter((x) => x[1] > 1 && !generatedFile.test(repo.paths[x[0]]))
      .sort((x, y) => y[1] - x[1])
      .slice(0, 3);
  showCard(`<h2 style="font-size:24px">${escapeHtml(fileName(p))}</h2><p>${escapeHtml(folderOf(p))}</p><p><strong>${plural(cs.length, 'commit')}</strong> on ${plural(gs.size, 'branch')} ${plusMinus(a, d)}<br>${[
    ...who,
  ]
    .sort((x, y) => y[1] - x[1])
    .slice(0, 3)
    .map(([w, n]) => `${escapeHtml(people.names[w])} (${n})`)
    .join(', ')}</p>
   ${pals.length ? `<p>Usually changes together with:</p><ol style="margin-top:0">${pals.map(([q, n]) => fileRow(repo.paths[q], `data-file="${q}"`, `<span class="pm">${n} times</span>`)).join('')}</ol>` : ''}
   <p>Its path, newest first:</p><ol style="margin-top:0">${[...cs]
     .reverse()
     .slice(0, 30)
     .map((i) => {
       const x = commits[i].f!.find((x) => x[0] === f)!;
       return `<li><button type="button" data-c="${i}">${escapeHtml(commits[i].s)}<span>${plusMinus(x[1], x[2])}, ${escapeHtml(branches[commits[i].g].n)}, ${day(commits[i].t)}</span></button></li>`;
     })
     .join('')}</ol>`);
}

export function findFile(v: string) {
  let best = -1,
    score = 0;
  const n = repo.paths.map(() => 0);
  commits.forEach((c) => c.f && c.f.forEach((x) => n[x[0]]++));
  repo.paths.forEach((p, i) => {
    const q = p.toLowerCase(),
      b = fileName(q),
      s =
        q === v ? 1e7 : b === v ? 1e6 : b.startsWith(v) ? 1e5 : b.includes(v) ? 1e4 : q.includes(v) ? 1e3 : 0;
    if (s && s + n[i] > score) {
      score = s + n[i];
      best = i;
    }
  });
  return best;
}
