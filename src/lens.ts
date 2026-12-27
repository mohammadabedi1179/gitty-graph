// Ways of colouring: by branch, by area, and by what survived.
import { branchLink, clearSelection, fileRow, showCard } from './cards/card';
import { mixColor, wheel } from './color';
import { forms } from './forms/index';
import { uploadMesh } from './gpu';
import { branches, commits, repo } from './history';
import { facts } from './live';
import { buildMesh } from './mesh';
import { $, escapeHtml, generatedFile, percent, plural, press } from './util';
import { view } from './view';
import type { Color, Lens } from './types';

let areas: { n: string; rgb: Color; c: number[] }[] = [];

export function survivalOf(list: number[]): [alive: number, added: number] | null {
  let a = 0,
    b = 0;
  for (const i of list) {
    const v = facts?.alive?.[commits[i].h];
    if (v) {
      a += v[0];
      b += v[1];
    }
  }
  return b ? [a, b] : null;
}

export function survivalNote(list: number[]) {
  const v = survivalOf(list);
  return v
    ? `<p>${percent(...v)} of the ${plural(v[1], 'code line')} ${list.length > 1 ? 'these commits' : 'it'} added ${v[1] === 1 ? 'is' : 'are'} still in ${escapeHtml(repo.main)}.</p>`
    : '';
}

function findAreas() {
  const w = new Map<string, number>(),
    top = (p: string) => (p.includes('/') ? p.slice(0, p.indexOf('/')) : 'Top-level files');
  commits.forEach((c) => {
    const m = new Map<string, number>();
    (c.f || []).forEach((x) =>
      m.set(top(repo.paths[x[0]]), (m.get(top(repo.paths[x[0]])) || 0) + Math.min(400, x[1] + x[2]) + 1),
    );
    c.areas = [...m].sort((a, b) => b[1] - a[1]);
    if (c.areas[0]) w.set(c.areas[0][0], (w.get(c.areas[0][0]) || 0) + 1);
  });
  const names = [...w].sort((a, b) => b[1] - a[1]).map((x) => x[0]),
    shown = names.slice(0, names.length > 8 ? 7 : 8);
  areas = shown.map((n, i) => ({ n, rgb: wheel(i, shown.length), c: [] }));
  if (names.length > shown.length) areas.push({ n: 'Everything else', rgb: [0.62, 0.58, 0.54], c: [] });
  commits.forEach((c) => {
    const i = c.areas[0] ? shown.indexOf(c.areas[0][0]) : -1;
    c.area = !c.areas[0] ? -1 : i >= 0 ? i : areas.length - 1;
  });
  areas.forEach((a, i) => (a.c = commits.map((_, k) => k).filter((k) => commits[k].area === i)));
}

const fadedColor = [0.27, 0.235, 0.21];

const plainColor = [0.5, 0.48, 0.46];

export function paintLens() {
  if (view.lens === 'area') findAreas();
  commits.forEach((c) => {
    const b = branches[c.g].base,
      v = facts?.alive?.[c.h];
    c.rgb =
      view.lens === 'area'
        ? c.area < 0
          ? plainColor
          : areas[c.area].rgb
        : view.lens === 'life'
          ? v
            ? mixColor(
                fadedColor,
                b.map((q) => Math.min(1, q * 1.12)),
                Math.pow(v[0] / v[1], 0.7),
              )
            : fadedColor
          : b;
  });
  branches.forEach(
    (g) =>
      (g.rgb =
        view.lens === 'branch'
          ? g.base
          : g.c.reduce((s, i) => s.map((v, j) => v + commits[i].rgb[j] / g.c.length), [0, 0, 0])),
  );
}

export function setLens(l: Lens) {
  view.lens = l;
  paintLens();
  uploadMesh(buildMesh(forms[view.form ?? '']));
  legend();
}

export function legend() {
  press('#lens', (b) => b.dataset.l === view.lens);
  const css = (c: Color) => `rgb(${c.map((v) => Math.round(v * 255))})`,
    el = $('people');
  if (view.lens === 'area')
    el.innerHTML = areas
      .map(
        (a, i) =>
          `<button type="button" data-area="${i}" aria-pressed="false"><i style="background:${css(a.rgb)}"></i>${escapeHtml(a.n)}</button>`,
      )
      .join('');
  else if (view.lens === 'life') {
    const v = survivalOf(commits.map((_, i) => i)),
      g = branches[0].base;
    el.innerHTML = `<p class="k"><i style="background:linear-gradient(90deg,${css(fadedColor)},${css(g)})"></i>Bright commits still live in the code. Faded ones were rewritten or removed since, only moved data, or never reached ${escapeHtml(repo.main)}.</p>${v ? `<p class="k" style="color:var(--ink)">${percent(...v)} of the code lines added to ${escapeHtml(repo.main)} are still there.</p>` : '<p class="k">Still counting.</p>'}`;
  } else
    el.innerHTML =
      branches
        .map(
          (g) =>
            `<button type="button" data-a="${g.i}" aria-pressed="${view.pick === g.i}"><i style="background:${css(g.base)}"></i>${escapeHtml(g.n)}</button>`,
        )
        .join('') +
      (repo.folded
        ? `<p class="k">And ${plural(repo.folded, 'smaller branch')}, in the color of the branch they joined.</p>`
        : '');
  el.setAttribute('aria-label', view.lens === 'area' ? 'Areas' : 'Branches');
}

export function showArea(i: number) {
  clearSelection();
  const a = areas[i];
  view.marks = { list: a.c, rgb: a.rgb };
  const g = new Map(),
    f = new Map();
  a.c.forEach((k) => {
    g.set(commits[k].g, (g.get(commits[k].g) || 0) + 1);
    commits[k].f!.forEach((x) => {
      const p = repo.paths[x[0]];
      if (
        !generatedFile.test(p) &&
        (p.startsWith(a.n + '/') || (!p.includes('/') && a.n === 'Top-level files'))
      )
        f.set(x[0], (f.get(x[0]) || 0) + 1);
    });
  });
  showCard(
    `<h2>${escapeHtml(a.n)}</h2><p><strong>${plural(a.c.length, 'commit')}</strong> were mostly about this area.</p>${survivalNote(a.c)}<p>Worked on in ${[
      ...g,
    ]
      .sort((x, y) => y[1] - x[1])
      .slice(0, 5)
      .map(([k, n]) => `${branchLink(branches[k].n)} (${n})`)
      .join(', ')}.</p>${
      f.size
        ? `<p>Busiest files:</p><ol style="margin-top:0">${[...f]
            .sort((x, y) => y[1] - x[1])
            .slice(0, 6)
            .map(([p, n]) => fileRow(repo.paths[p], `data-file="${p}"`, `<span class="pm">${n} times</span>`))
            .join('')}</ol>`
        : ''
    }`,
  );
}
