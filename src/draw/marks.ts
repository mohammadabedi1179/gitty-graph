// Small marks on commits: new, selected, compared, noted and tested.
import { pen, spotOf } from '../camera';
import { byHash, commits, magnitude } from '../history';
import { live } from '../live';
import { reducedMotion } from '../util';
import { view } from '../view';
import { news } from '../visit';
import type { Color, Glow } from '../types';

export function drawMarks(ink: string, glow: Glow, paper: boolean, z: number) {
  const css = (c: Color) => `rgb(${c.map((v) => Math.round(v * (paper ? 165 : 255)))})`;
  if (news && news.list.length && view.now >= 1 && !view.marks) {
    const col = paper ? '#b06a00' : '#ffcf6b';
    pen.strokeStyle = col;
    glow(col, 14);
    pen.lineWidth = 1.6;
    pen.globalAlpha = reducedMotion ? 0.8 : 0.55 + 0.35 * Math.sin(view.t * 2.2);
    for (const i of news.list) {
      const p = spotOf(i);
      pen.beginPath();
      pen.arc(p[0], p[1], 6.5 * z, 0, 7);
      pen.stroke();
    }
    pen.globalAlpha = 1;
  }
  if (view.marks) {
    const col = css(view.marks.rgb);
    pen.fillStyle = col;
    glow(col, 14);
    for (const i of view.marks.list) {
      if (commits[i].at > view.now) continue;
      const p = spotOf(i);
      pen.beginPath();
      pen.arc(p[0], p[1], 3 + magnitude(commits[i]) * 4, 0, 7);
      pen.fill();
    }
  }
  if (view.link) {
    const [a, b] = view.link.map(spotOf),
      mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * 0.22,
      my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * 0.22;
    pen.strokeStyle = ink;
    glow(ink, 12);
    pen.lineWidth = 1.7;
    pen.setLineDash([7, 7]);
    pen.lineDashOffset = -view.t * 16;
    pen.beginPath();
    pen.moveTo(...a);
    pen.quadraticCurveTo(mx, my, ...b);
    pen.stroke();
    pen.setLineDash([]);
    for (const p of [a, b]) {
      pen.beginPath();
      pen.arc(p[0], p[1], 9, 0, 7);
      pen.stroke();
    }
  }
  if (live && view.now >= 1) {
    pen.shadowBlur = 0;
    for (const h in live.notes) {
      const i = byHash.get(h);
      if (i === undefined) continue;
      const p = spotOf(i),
        y = p[1] - 6 * z;
      pen.strokeStyle = pen.fillStyle = ink;
      pen.lineWidth = 1.3;
      pen.beginPath();
      pen.moveTo(p[0], p[1]);
      pen.lineTo(p[0], y - 13);
      pen.stroke();
      pen.beginPath();
      pen.moveTo(p[0], y - 14);
      pen.lineTo(p[0] + 11, y - 10);
      pen.lineTo(p[0], y - 6);
      pen.fill();
    }
  }
}

export function drawTests(paper: boolean, z: number) {
  const t = live?.host?.tests;
  if (!t || view.now < 1) return;
  pen.shadowBlur = 0;
  pen.lineWidth = 2;
  pen.setLineDash([]);
  for (const h in t) {
    const i = byHash.get(h),
      k = t[h].status;
    if (i === undefined || (k !== 'success' && k !== 'failed')) continue;
    const p = spotOf(i),
      x = p[0] + 8 * z,
      y = p[1] + 7 * z,
      r = 3.2 * Math.min(z, 1.6);
    pen.strokeStyle = k === 'success' ? (paper ? '#1c7a43' : '#5fd08a') : paper ? '#b3322f' : '#ff6b5e';
    pen.beginPath();
    if (k === 'success') {
      pen.moveTo(x - r, y);
      pen.lineTo(x - r * 0.2, y + r * 0.8);
      pen.lineTo(x + r * 1.1, y - r);
    } else {
      pen.moveTo(x - r, y - r);
      pen.lineTo(x + r, y + r);
      pen.moveTo(x + r, y - r);
      pen.lineTo(x - r, y + r);
    }
    pen.stroke();
  }
}
