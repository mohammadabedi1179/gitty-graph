// What the living forms share. A form gives every commit a place, every branch a label spot and a body to point at.
import { birthOf, branches, commits } from '../history';
import { hash } from '../util';
import type { Branch, Outline, Point, ThreadPoint } from '../types';

interface Settling {
  bx?: number;
  by?: number;
  tx?: (g: Branch) => number;
  ty?: (g: Branch) => number;
  pull?: number;
  gap?: number;
}

export const TAU = Math.PI * 2;

export const bezier = (a: number[], b: number[], c: number[], d: number[], u: number): Point => {
  const v = 1 - u;
  const along = (i: 0 | 1) =>
    v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i];
  return [along(0), along(1)];
};

export const mainId = (g: Branch) => g.ids[0];

export const spots: ThreadPoint[] = [];

export const bodies: Outline[] = [];

export const marksAt: [x: number, y: number, label: string, at: number][] = [];

export function setBody(g: Branch, pts: number[][], w: number) {
  bodies[mainId(g)] ??= [];
  const p: Outline = pts.map((q) => [q[0], q[1], q[2] || 0, birthOf(g)]);
  p.w = w;
  p.box = [
    Math.min(...p.map((q) => q[0])) - w,
    Math.min(...p.map((q) => q[1])) - w,
    Math.max(...p.map((q) => q[0])) + w,
    Math.max(...p.map((q) => q[1])) + w,
  ];
  bodies[mainId(g)] = p;
}

export const placeCommit = (c: number, x: number, y: number, off: number) => {
  commits[c].x = x;
  commits[c].y = y;
  commits[c].off = off;
};

// Lets branches settle like cells: children pulled to parents, everyone kept apart, older to the start side.
export function settle(
  R: number[],
  { bx = 1.2, by = 0.95, tx = () => 0, ty = () => 0, pull = 0.02, gap = 0.03 }: Settling = {},
): Point[] {
  const P = branches.map((g, i): Point => [
    tx(g) + (hash(i + 1) - 0.5) * 0.3,
    ty(g) + (hash(i + 50) - 0.5) * 0.5,
  ]);
  for (let it = 0; it < 1400; it++) {
    const k = it < 900 ? 1 : 0.4;
    branches.forEach((g, i) => {
      P[i][0] += (tx(g) - P[i][0]) * pull * k;
      P[i][1] += (ty(g) - P[i][1]) * pull * k;
      if (g.from >= 0 && g.from !== i) {
        const p = P[g.from],
          dx = P[i][0] - p[0],
          dy = P[i][1] - p[1],
          d = Math.hypot(dx, dy) || 1e-3,
          f = ((d - (R[i] + R[g.from]) * 1.12 - gap) * 0.045 * k) / d;
        P[i][0] -= dx * f;
        P[i][1] -= dy * f;
        p[0] += dx * f;
        p[1] += dy * f;
      }
    });
    for (let a = 0; a < branches.length; a++)
      for (let b = a + 1; b < branches.length; b++) {
        const dx = P[b][0] - P[a][0],
          dy = P[b][1] - P[a][1],
          d = Math.hypot(dx, dy) || 1e-3,
          m = R[a] + R[b] + gap;
        if (d < m) {
          const f = ((m - d) * 0.5) / d,
            wa = R[b] / (R[a] + R[b]);
          P[a][0] -= dx * f * wa;
          P[a][1] -= dy * f * wa;
          P[b][0] += dx * f * (1 - wa);
          P[b][1] += dy * f * (1 - wa);
        }
      }
    branches.forEach((_, i) => {
      P[i][0] = Math.max(-bx + R[i], Math.min(bx - R[i], P[i][0]));
      P[i][1] = Math.max(-by + R[i], Math.min(by - R[i], P[i][1]));
    });
  }
  return P;
}

export const ageOf = (g: Branch) => (branches.length > 1 ? g.i / (branches.length - 1) : 0.5);
