// Names on the picture.
import { camera, dpr, height, pen, phone, spotOf, swayed, toScreen, unit, width } from '../camera';
import { drawOverlay } from './overlay';
import { marksAt, spots } from '../forms/shared';
import { offset, place, sway } from '../geometry';
import { gpu } from '../gpu';
import { birthOf, branches, commits, homeOf, isFolded, lines, podMode, pods } from '../history';
import { yearMarks } from '../scene';
import { $, last } from '../util';
import { view } from '../view';
import type { Point, PutLabel } from '../types';

export function drawLabels() {
  pen.setTransform(dpr, 0, 0, dpr, 0, 0);
  pen.clearRect(0, 0, width, height);
  if (podMode) drawOverlay();
  const css = getComputedStyle(document.documentElement),
    ink = css.getPropertyValue('--ink'),
    ink2 = css.getPropertyValue('--ink2'),
    halo = css.getPropertyValue('--halo'),
    used: [number, number, number, number][] = [];
  const put: PutLabel = (s, x, y, size, color, force, serif) => {
    pen.font = `${size}px ${serif ? '"Noto Serif Display",Didot,Palatino,Georgia,serif' : 'Lato,"Segoe UI",system-ui,sans-serif'}`;
    const w = pen.measureText(s).width,
      r: [number, number, number, number] = [x - w / 2 - 6, y - size, x + w / 2 + 6, y + 6];
    if (x < -50 || x > width + 50 || y < 0 || y > height) return false;
    if (!force && used.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) return false;
    used.push(r);
    pen.textAlign = 'center';
    pen.lineJoin = 'round';
    pen.lineWidth = 3.5;
    pen.strokeStyle = halo;
    pen.globalAlpha = 0.6;
    pen.strokeText(s, x, y);
    pen.globalAlpha = 1;
    pen.fillStyle = color;
    pen.fillText(s, x, y);
    return true;
  };
  if (!phone()) {
    used.push(
      [
        width - 330,
        0,
        width,
        Math.min(
          height - 110,
          $('moments').hidden ? $('card').offsetHeight + 60 : $('moments').offsetHeight + 130,
        ),
      ],
      [0, 0, 300, 140],
      [0, height - 290, 240, height],
    );
  }
  used.push([0, height - (podMode ? 122 : 76), width, height]);
  if (phone()) used.push([0, 0, width, 118], [0, height * 0.69 - 152, width, height]);
  if (podMode) return podLabels(put, ink, ink2);
  const f = view.hover > 0 ? view.hover : view.pick;
  const spot = (k: number) => {
    const b = lines[k],
      s = (b.s0 + b.s1) / 2,
      o = offset(k, b.o ? b.s1 : s),
      p = place(b.o ? b.s1 : s, o + (b.dir * 0.012) / Math.sqrt(camera.z));
    sway(p[0], p[1], o, view.t, swayed);
    return toScreen(swayed[0], swayed[1]);
  };
  if (f > 0) {
    let p = spot(f);
    if (p[0] < 0 || p[0] > width || p[1] < 20 || p[1] > height - 80)
      p = [Math.max(150, Math.min(width - 150, p[0])), Math.max(40, Math.min(height - 100, p[1]))];
    put(lines[f].n, p[0], p[1] - 6, 19, ink, true, true);
  }
  for (const [s, y] of yearMarks)
    if (s < view.now) {
      const p = place(s, -0.034 / Math.sqrt(camera.z)),
        q = toScreen(p[0], p[1]);
      put(y, q[0], q[1] + 5, 13, ink2);
    }
  const px = unit() * camera.z;
  if (camera.z > 1.8 || view.set) {
    const list = view.set && view.set.length < 40 ? view.set : camera.z > 1.8 ? gpu.order : [];
    let n = 0;
    for (const k of list) {
      if (n > 45) break;
      const b = lines[k];
      if (k === f || b.s1 > view.now + 0.001) continue;
      if (!(view.set && view.set.length < 8) && Math.abs(b.h) * px < 22) continue;
      if (view.set && !gpu.goal[k]) continue;
      const p = spot(k);
      if (p[0] < 0 || p[0] > width || p[1] < 0 || p[1] > height) continue;
      if (put(b.n.slice(0, 34), p[0], p[1] - 3, 13, ink)) n++;
    }
  }
  if (camera.z > 5 && f > 0)
    for (const c of lines[f].c.slice(-40)) {
      const q = commits[c];
      sway(q.x, q.y, q.off, view.t, swayed);
      const p = toScreen(swayed[0], swayed[1]);
      put(q.s.slice(0, 46), p[0], p[1] + 20, 13, ink2);
    }
}

const branchLabelSpot = (id: number): Point => {
  const inner = branches[homeOf[id]].inner;
  if (inner && !view.form) {
    const c = commits[branches[homeOf[id]].c[0]];
    return toScreen(c.x, c.y + 0.05);
  }
  if (view.form) {
    const p = spots[homeOf[id]];
    sway(p[0], p[1], p[2], view.t, swayed);
    return toScreen(swayed[0], swayed[1]);
  }
  if (id >= lines.length) {
    const q = pods[id - lines.length],
      s = (q.s0 + q.s1) / 2,
      side = -1,
      p = place(s, side * (q.w + 0.03 / Math.sqrt(camera.z)));
    return toScreen(p[0], p[1]);
  }
  const b = lines[id],
    s = b.o ? b.s1 : b.s0 + (b.s1 - b.s0) * Math.pow(0.5, 1 / b.skew),
    o = offset(id, s),
    p = place(s, o + (b.dir * 0.03) / Math.sqrt(camera.z));
  sway(p[0], p[1], o, view.t, swayed);
  return toScreen(swayed[0], swayed[1]);
};

function podLabels(put: PutLabel, ink: string, ink2: string) {
  const small = view.line > 0 ? view.line : isFolded(view.hover) ? view.hover : 0,
    focus = small ? -1 : view.hover > 0 ? homeOf[view.hover] : view.pick,
    start = (id: number) =>
      branches[homeOf[id]].inner
        ? birthOf(branches[homeOf[id]])
        : id >= lines.length
          ? pods[id - lines.length].s0
          : commits[lines[id].c[0]].at;
  if (view.hoverC >= 0 || view.commit >= 0) {
    const c = commits[view.hoverC >= 0 ? view.hoverC : view.commit];
    sway(c.x, c.y, c.off, view.t, swayed);
    const p = toScreen(swayed[0], swayed[1]);
    put(
      c.s.length > 60 ? c.s.slice(0, 58) + '…' : c.s,
      Math.max(200, Math.min(width - 200, p[0])),
      p[1] - 16,
      15,
      ink,
      true,
    );
  }
  if (small) {
    const p = view.form ? spotOf(last(lines[small].c)) : branchLabelSpot(small);
    put(lines[small].n, Math.max(150, Math.min(width - 150, p[0])), p[1] - 10, 19, ink, true, true);
  }
  const items: { id: number; i: number; j: number; n: number }[] = [];
  branches.forEach((g, i) => {
    const list =
      g.ids.length < 2
        ? [...g.ids]
        : [...g.ids].sort(
            (a, b) =>
              (b >= lines.length ? pods[b - lines.length].c.length : lines[b].c.length) -
              (a >= lines.length ? pods[a - lines.length].c.length : lines[a].c.length),
          );
    if (view.form || (i !== focus && camera.z < 1.7)) list.length = 1;
    list.forEach((id, j) => items.push({ id, i, j, n: g.c.length }));
  });
  items.sort((a, b) => +(b.i === focus) - +(a.i === focus) || a.j - b.j || b.n - a.n);
  for (const q of items) {
    if ((view.form ? birthOf(branches[q.i]) : start(q.id)) > view.now) continue;
    const lit = !view.set || gpu.goal[q.id];
    if (!lit) continue;
    const own = isFolded(q.id);
    if (q.id === small || (own && camera.z < 1.7)) continue;
    const p = branchLabelSpot(q.id);
    put(
      own ? lines[q.id].n.slice(0, 34) : branches[q.i].n,
      p[0],
      p[1] + 5,
      q.i === focus && !q.j ? 19 : 14,
      ink,
      q.i === focus && !q.j,
      q.i === focus && !q.j,
    );
  }
  if (view.form) {
    for (const [x, y, t, s] of marksAt)
      if (s < view.now) {
        const q = toScreen(x, y);
        put(t, q[0], q[1], 13, ink2);
      }
  } else
    for (const [s, y] of yearMarks)
      if (s < view.now) {
        const p = place(s, (pods.find((q) => q.s1 >= s) || pods[0]).w + 0.045),
          q = toScreen(p[0], p[1]);
        put(y, q[0], q[1] + 5, 13, ink2);
      }
  if (camera.z > 2.6 && view.commit < 0 && view.file < 0) {
    commits.forEach((c) => {
      if (c.at > view.now || (view.set && !gpu.goal[c.id])) return;
      sway(c.x, c.y, c.off, view.t, swayed);
      const p = toScreen(swayed[0], swayed[1]);
      if (p[0] < -50 || p[0] > width + 50 || p[1] < -20 || p[1] > height) return;
      put(c.s.length > 44 ? c.s.slice(0, 42) + '…' : c.s, p[0], p[1] + 20, 13, ink2);
    });
  }
}
