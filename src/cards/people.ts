// Who did how much.
import { branchLink, clearSelection, commitRow, showCard } from './card';
import { branches, commits, people } from '../history';
import { survivalNote, survivalOf } from '../lens';
import { facts } from '../live';
import { escapeHtml, number, plural } from '../util';
import { view } from '../view';

interface Person {
  a: number;
  list: number[];
  files: Set<number>;
  life: [alive: number, added: number] | null;
  score: number;
}

let crew: Person[] = [];

export function showPeople() {
  clearSelection();
  const m = new Map();
  commits.forEach((c, i) => {
    const p = m.get(c.a) || m.set(c.a, { a: c.a, list: [], files: new Set() }).get(c.a);
    p.list.push(i);
    (c.f || []).forEach((x) => p.files.add(x[0]));
  });
  crew = [...m.values()].map((p) => ({ ...p, life: survivalOf(p.list) }));
  const mx = (f: (p: Person) => number) => Math.max(1, ...crew.map(f)),
    parts: ((p: Person) => number)[] = [
      (p) => p.list.length,
      (p) => p.files.size,
      ...(facts?.alive ? [(p: Person) => p.life?.[0] || 0] : []),
    ],
    tops = parts.map(mx);
  crew.forEach(
    (p) => (p.score = Math.round((parts.reduce((s, f, i) => s + f(p) / tops[i], 0) / parts.length) * 100)),
  );
  crew.sort((a, b) => b.score - a.score);
  showCard(
    `<h2>People</h2><p>The score is the average of ${facts?.alive ? 'three' : 'two'} things, each compared with the highest: commits${facts?.alive ? ', files touched and code lines still in use' : ' and files touched'}. It measures volume, not quality or effort.</p><ol>${crew
      .slice(0, 30)
      .map(
        (p, i) =>
          `<li><button type="button" class="f" data-person="${i}"><b>${escapeHtml(people.names[p.a])}</b><span class="pm" style="font-size:16px">${p.score}</span><small>${plural(p.list.length, 'commit')}, ${plural(p.files.size, 'file')}${p.life ? `, ${number(p.life[0])} lines still in use` : ''}</small></button></li>`,
      )
      .join('')}</ol>`,
  );
}

export function showPerson(i: number) {
  const p = crew[i];
  clearSelection();
  view.marks = { list: p.list, rgb: [1, 0.8, 0.42] };
  const g = new Map();
  p.list.forEach((k) => g.set(commits[k].g, (g.get(commits[k].g) || 0) + 1));
  showCard(
    `<h2 style="font-size:27px">${escapeHtml(people.names[p.a])}</h2><p><strong>${plural(p.list.length, 'commit')}</strong>, mostly on ${[
      ...g,
    ]
      .sort((x, y) => y[1] - x[1])
      .slice(0, 4)
      .map(([k, n]) => `${branchLink(branches[k].n)} (${n})`)
      .join(', ')}.</p>${survivalNote(p.list)}<ol>${[...p.list]
      .reverse()
      .slice(0, 30)
      .map((k) => commitRow(k))
      .join('')}</ol>`,
  );
}
