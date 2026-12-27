// Drawn over the picture each frame: heartbeat, bud, unpushed rings, file trail, clash knot.
import { camera, middle, pen, spotOf, unit } from '../camera';
import { workSummary } from '../cards/work';
import { drawMarks, drawTests } from './marks';
import { branches, byHash, commits, fileCommits, podMode } from '../history';
import { live } from '../live';
import { last, reducedMotion } from '../util';
import { view } from '../view';
import type { Glow, Point } from '../types';

let budSpot: Point | null = null;

export const overBud = (x: number, y: number) =>
  !!(podMode && budSpot && Math.hypot(budSpot[0] - x, budSpot[1] - y) < 24);

export function drawOverlay() {
  const css = getComputedStyle(document.documentElement),
    ink = css.getPropertyValue('--ink'),
    z = Math.pow(camera.z, 0.4),
    paper = view.paperGoal > 0,
    glow: Glow = (c, b) => {
      pen.shadowColor = c;
      pen.shadowBlur = paper ? 0 : b;
    };
  pen.save();
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  budSpot = null;
  if (view.file >= 0) {
    const cs = fileCommits(view.file).filter((i) => commits[i].at <= view.now),
      P = cs.map(spotOf),
      col = paper ? '#a8431a' : '#ffd9a0';
    if (P.length > 1) {
      const seg = (i: number): [number, number, number, number, number, number] => {
        const a = P[Math.max(0, i - 1)],
          b = P[i],
          c = P[i + 1],
          d = P[Math.min(P.length - 1, i + 2)];
        return [
          b[0] + (c[0] - a[0]) / 6,
          b[1] + (c[1] - a[1]) / 6,
          c[0] - (d[0] - b[0]) / 6,
          c[1] - (d[1] - b[1]) / 6,
          c[0],
          c[1],
        ];
      };
      pen.beginPath();
      pen.moveTo(...P[0]);
      for (let i = 0; i < P.length - 1; i++) pen.bezierCurveTo(...seg(i));
      pen.strokeStyle = col;
      glow(col, 14);
      pen.globalAlpha = 0.75;
      pen.lineWidth = 1.8;
      pen.stroke();
      const u = reducedMotion ? P.length - 1 : (view.t * 1.6) % (P.length - 1),
        i = Math.min(P.length - 2, Math.floor(u)),
        v = u - i,
        b = P[i],
        s = seg(i),
        pt = [0, 1].map(
          (k) =>
            (1 - v) ** 3 * b[k] +
            3 * (1 - v) ** 2 * v * s[k] +
            3 * (1 - v) * v * v * s[k + 2] +
            v ** 3 * s[k + 4],
        );
      pen.globalAlpha = 1;
      pen.fillStyle = paper ? col : '#fff';
      pen.beginPath();
      pen.arc(pt[0], pt[1], 4.5, 0, 7);
      pen.fill();
    }
    pen.globalAlpha = 1;
    pen.fillStyle = col;
    cs.forEach((i, k) => {
      const x = commits[i].f!.find((x) => x[0] === view.file)!;
      pen.beginPath();
      pen.arc(P[k][0], P[k][1], 2.5 + Math.log10(1 + x[1] + x[2]) * 1.7, 0, 7);
      pen.fill();
    });
  }
  drawMarks(ink, glow, paper, z);
  drawTests(paper, z);
  if (view.clash && view.clash.length === 2 && view.clashN >= 0) {
    const [a, b] = view.clash.map((g) => spotOf(last(branches[g].c))),
      n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      nx = -(b[1] - a[1]) / n,
      ny = (b[0] - a[0]) / n,
      bad = view.clashN > 0,
      strands = bad ? Math.min(9, 3 + Math.round(Math.sqrt(view.clashN))) : 2;
    for (let j = 0; j < strands; j++) {
      pen.beginPath();
      for (let q = 0; q <= 70; q++) {
        const u = q / 70,
          e = Math.sin(Math.PI * u),
          k = bad ? Math.exp(-(((u - 0.5) / 0.16) ** 2)) : 0,
          o =
            e * n * 0.14 +
            Math.sin(u * (bad ? 34 : 9) + j * 1.9 + view.t * (bad ? 1.3 : 0.5)) * (3 + k * 24) * e,
          l = k * Math.cos(u * 41 + j * 2.3 + view.t) * 20;
        pen.lineTo(
          a[0] + (b[0] - a[0]) * u + nx * o + ((b[0] - a[0]) / n) * l,
          a[1] + (b[1] - a[1]) * u + ny * o + ((b[1] - a[1]) / n) * l,
        );
      }
      const col = bad ? (paper ? '#b3322f' : '#ff6b5e') : paper ? '#1c7a43' : '#7fe0a4';
      pen.strokeStyle = col;
      glow(col, 10);
      pen.globalAlpha = 0.7;
      pen.lineWidth = 1.3;
      pen.stroke();
    }
    pen.globalAlpha = 1;
  }
  if (view.commit >= 0) {
    const p = spotOf(view.commit);
    pen.strokeStyle = ink;
    glow(ink, 8);
    pen.lineWidth = 1.6;
    pen.beginPath();
    pen.arc(p[0], p[1], 11 * z * 0.8 + 3, 0, 7);
    pen.stroke();
  }
  if (live && view.now >= 1) {
    pen.strokeStyle = ink;
    pen.lineWidth = 1.3;
    pen.shadowBlur = 0;
    for (const h of live.unpushed) {
      const i = byHash.get(h);
      if (i === undefined) continue;
      const p = spotOf(i);
      pen.beginPath();
      pen.setLineDash([2.5, 3]);
      pen.arc(p[0], p[1], 7 * z, 0, 7);
      pen.stroke();
    }
    pen.setLineDash([]);
    for (const [h] of live.stashes) {
      const i = byHash.get(h);
      if (i === undefined) continue;
      const p = spotOf(i);
      pen.fillStyle = ink;
      pen.beginPath();
      pen.ellipse(p[0] + 11 * z, p[1] - 9 * z, 4.5 * z, 2.6 * z, -0.7, 0, 7);
      pen.fill();
    }
    const h = byHash.get(live.head);
    if (h !== undefined) {
      const c = commits[h],
        p = spotOf(h),
        col = `rgb(${branches[c.g].rgb.map((v) => Math.round(v * (paper ? 150 : 255)))})`,
        quiet = view.file >= 0 || view.clash ? 0.45 : 1;
      const beat = reducedMotion ? 0.4 : (view.t * 0.85) % 1;
      pen.strokeStyle = col;
      glow(col, 12);
      for (const o of [0, 0.16]) {
        const u = beat - o;
        if (u < 0 || u > 0.8) continue;
        pen.globalAlpha = quiet * (1 - u / 0.8) * 0.9;
        pen.lineWidth = 2;
        pen.beginPath();
        pen.arc(p[0], p[1], (5 + u * 34) * z, 0, 7);
        pen.stroke();
      }
      if (live.dirty.length) {
        const o = middle(),
          k = unit() * camera.z,
          cx = o[0] - camera.x * k,
          cy = o[1] - camera.y * k,
          a = Math.atan2(p[1] - cy, p[0] - cx),
          len = (17 + 7 * Math.log10(1 + live.dirty.length)) * z,
          fl = reducedMotion ? 0.8 : 0.62 + 0.2 * Math.sin(view.t * 5.3) + 0.18 * Math.sin(view.t * 8.9 + 1),
          st = workSummary().st / live.dirty.length;
        budSpot = [p[0] + Math.cos(a) * len * 1.1, p[1] + Math.sin(a) * len * 1.1];
        pen.translate(p[0], p[1]);
        pen.rotate(a);
        pen.globalAlpha = quiet * fl;
        pen.lineWidth = 1.3;
        pen.strokeStyle = ink;
        glow(col, 16);
        for (let j = -3; j <= 3; j++) {
          const w = (j / 3) * len * 0.42;
          pen.setLineDash(j / 6 + 0.5 < st ? [] : [3, 3.5]);
          pen.beginPath();
          pen.moveTo(4, 0);
          pen.bezierCurveTo(len * 0.4, w * 1.5, len * 1.1, w * 1.3, len * 1.6, 0);
          pen.stroke();
        }
        pen.setLineDash([]);
      }
    }
  }
  pen.restore();
}
