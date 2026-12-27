// The current form, and finding what is under the pointer.
import { camera, cameraGoal, flyTo, swayed, toScreen, toWorld, unit } from './camera';
import { showWhole } from './cards/card';
import { otherColor, palette } from './color';
import { forms } from './forms/index';
import { bodies, marksAt, spots } from './forms/shared';
import { offset, place, sway } from './geometry';
import { gpu, resizeLit, uploadMesh } from './gpu';
import {
  branches,
  commits,
  fileCommits,
  firstTime,
  idCount,
  lastTime,
  lines,
  longHistory,
  people,
  podMode,
  pods,
  repo,
} from './history';
import { legend, paintLens } from './lens';
import { buildMesh } from './mesh';
import { listStories } from './stories';
import { $, escapeHtml, number, press, reducedMotion } from './util';
import { finish, syncBar, view } from './view';
import type { Outline } from './types';

export function nearestCommit(mx: number, my: number) {
  const only = view.file >= 0 ? new Set(fileCommits(view.file)) : null;
  let best = -1,
    // a big history is so dense that a wide reach would leave no room to pick a branch
    d = (camera.z > 2 ? 12 : 7 * Math.min(1, Math.sqrt(700 / commits.length))) ** 2;
  for (let i = 0; i < commits.length; i++) {
    const c = commits[i];
    if (c.at > view.now || (only && !only.has(i))) continue;
    sway(c.x, c.y, c.off, view.t, swayed);
    const p = toScreen(swayed[0], swayed[1]),
      q = (p[0] - mx) ** 2 + (p[1] - my) ** 2;
    if (q < d) {
      d = q;
      best = i;
    }
  }
  return best;
}

export let samples: Outline[];

export const yearMarks: [at: number, label: string][] = [];

const coilText = 'Each pod is a branch. Loops left the main line, and most came back.';

let coilSamples: Outline[];

export function setForm(id: string | null, grow: boolean = true) {
  const f = forms[id ?? ''] || null;
  view.form = f ? id : null;
  showWhole();
  spots.length = bodies.length = 0;
  marksAt.length = 0;
  uploadMesh(buildMesh(f));
  samples = f ? bodies : coilSamples;
  flyTo(0, 0, 1);
  Object.assign(camera, cameraGoal);
  $('sub').textContent = `${number(commits.length)} commits. ${f ? f.read : coilText}`;
  press('#forms', (b) => b.dataset.f === (view.form || 'coil'));
  if (grow && !reducedMotion) {
    view.now = 0;
    view.rate = 9;
    view.play = true;
  } else finish();
  syncBar();
}

export function nearestId(mx: number, my: number) {
  const [x, y] = toWorld(mx, my),
    k = unit() * camera.z;
  let best = -1,
    d = (13 / k) ** 2;
  for (let b = 1; b < idCount(); b++) {
    const p = samples[b];
    if (!p || !p.length) continue;
    const bx = p.box!,
      wide = p.w || 0,
      m = 0.03;
    if (p[0][3] > view.now) continue;
    if (x < bx[0] - m || x > bx[2] + m || y < bx[1] - m || y > bx[3] + m) continue;
    let ax = 0,
      ay = 0;
    for (let i = 0; i < p.length; i++) {
      if (p[i][3] > view.now) break;
      sway(p[i][0], p[i][1], p[i][2], view.t, swayed);
      const px = swayed[0],
        py = swayed[1];
      if (i) {
        const dx = px - ax,
          dy = py - ay,
          u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))),
          e = Math.hypot(ax + dx * u - x, ay + dy * u - y),
          q = (Math.max(0, e - wide) + 0.12 * Math.min(e, wide)) ** 2;
        if (q < d) {
          d = q;
          best = b;
        }
      }
      ax = px;
      ay = py;
    }
  }
  return best;
}

export function prepare() {
  yearMarks.length = 0;
  gpu.goal = new Uint8Array(gpu.lit.length);
  gpu.val = new Float32Array(gpu.lit.length);
  gpu.order = lines
    .map((_, k) => k)
    .slice(1)
    .sort((a, b) => Math.abs(lines[b].h) - Math.abs(lines[a].h));
  samples = lines.map((b, k) => {
    if (!k) return [];
    const n = Math.round(Math.max(10, Math.min(120, (b.s1 - b.s0) * 700))),
      p: Outline = [];
    for (let i = 0; i <= n; i++) {
      const s = b.s0 + ((b.s1 - b.s0) * i) / n,
        o = offset(k, s);
      p.push([...place(s, o), o, s]);
    }
    p.box = [
      Math.min(...p.map((q) => q[0])),
      Math.min(...p.map((q) => q[1])),
      Math.max(...p.map((q) => q[0])),
      Math.max(...p.map((q) => q[1])),
    ];
    return p;
  });
  if (podMode)
    pods.forEach((q) => {
      const p: Outline = [],
        n = Math.round(Math.max(8, (q.s1 - q.s0) * 260));
      for (let i = 0; i <= n; i++) {
        const s = q.s0 + ((q.s1 - q.s0) * i) / n;
        p.push([...place(s, 0), 0, s]);
      }
      p.w = q.w;
      p.box = [
        Math.min(...p.map((v) => v[0])) - q.w,
        Math.min(...p.map((v) => v[1])) - q.w,
        Math.max(...p.map((v) => v[0])) + q.w,
        Math.max(...p.map((v) => v[1])) + q.w,
      ];
      samples[q.id] = p;
    });
  if (podMode) {
    const a = new Date(firstTime * 1000),
      years = longHistory();
    let lastS = 0;
    for (let i = 1; i < 240; i++) {
      const t = Date.UTC(a.getUTCFullYear() + (years ? i : 0), years ? 0 : a.getUTCMonth() + i, 1) / 1000;
      if (t > lastTime) break;
      const c = lines[0].c.find((c) => commits[c].t >= t);
      if (c === undefined) break;
      const s = commits[c].at;
      if (s - lastS > 0.03) {
        yearMarks.push([
          s,
          years
            ? String(new Date(t * 1000).getUTCFullYear())
            : new Date(commits[c].t * 1000).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' }),
        ]);
        lastS = s;
      }
    }
  } else
    for (let y = new Date(firstTime * 1000).getUTCFullYear() + 1; Date.UTC(y, 0, 1) / 1000 < lastTime; y++)
      yearMarks.push([repo.S(Date.UTC(y, 0, 1) / 1000), String(y)]);
  document.title = repo.repo + ', a living repository';
  $('name').textContent = repo.repo;
  $('sub').textContent =
    `${number(commits.length)} commits and ${number(lines.length - 1)} branches by ${number(people.names.length)} people, grown from the center outward.`;
  $('people').innerHTML =
    people.top
      .map(
        (a, i) =>
          `<button type="button" data-a="${a}" aria-pressed="false"><i style="background:${palette[i]}"></i>${escapeHtml(people.names[a])}</button>`,
      )
      .join('') +
    `<span style="display:flex;align-items:center;gap:10px;color:var(--ink2)"><i style="background:${otherColor}"></i>Everyone else</span>`;
  if (podMode) {
    $('sub').textContent =
      `${number(commits.length)} commits, grown from the center outward. Each pod is a branch. Loops left the main line, and most came back.`;
    document.documentElement.toggleAttribute('data-pods', true);
    legend();
  }
  listStories();
  if (podMode) {
    branches
      .filter((g) => g.inner)
      .forEach((g) => {
        const c = commits[g.c[0]],
          p: Outline = [
            [c.x, c.y, c.off, c.at],
            [c.x + 0.001, c.y, c.off, c.at],
          ];
        p.w = 0.012;
        p.box = [c.x - 0.012, c.y - 0.012, c.x + 0.013, c.y + 0.012];
        samples[g.ids[0]] = p;
      });
    coilSamples = samples;
  }
}

// History changed underneath us: rebuild everything that depends on it.
export function podSetup() {
  resizeLit(idCount());
  view.set = null;
  paintLens();
  uploadMesh(buildMesh());
  prepare();
  legend();
}
