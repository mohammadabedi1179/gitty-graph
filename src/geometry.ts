// Where things sit: a coiled trunk, with branches that peel off at the fork and weave back at the merge.
import { innerRadius, lines, turns } from './history';
import { smoothstep } from './util';
import type { Line, Point } from './types';

const stretch = 1.2;

// Equal steps of s are equal lengths along the coil.
function coil(s: number): Point {
  const r = Math.sqrt(innerRadius * innerRadius + Math.max(0, s) * (1 - innerRadius * innerRadius)),
    a = ((r - innerRadius) / (1 - innerRadius)) * turns * 2 * Math.PI + 2.2;
  return [r, a];
}

export function place(s: number, off: number): Point {
  const [r, a] = coil(s);
  return [Math.cos(a) * (r + off) * stretch, Math.sin(a) * (r + off)];
}

export function sway(x: number, y: number, off: number, t: number, out: Point): Point {
  const k = 0.013 * smoothstep(0.004, 0.16, Math.abs(off)),
    e = 0.05 * Math.max(0, Math.abs(off) - 0.3);
  out[0] = x + k * Math.sin(y * 5 + t * 0.55 + x * 2) + e * Math.sin(y * 8 - t * 1.25 + x * 5);
  out[1] = y + k * Math.cos(x * 4 + t * 0.47 - y * 3) + e * 0.4 * Math.cos(x * 6 + t * 0.9);
  return out;
}

export const bump = (b: Line, u: number) =>
  b.o
    ? Math.pow(Math.sin((Math.PI / 2) * Math.min(1, u)), 0.8) * (1 + 0.1 * u)
    : Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, b.skew))), 0.85);

export function offset(k: number, s: number): number {
  if (k <= 0) return 0;
  const b = lines[k],
    u = Math.max(0, Math.min(1, (s - b.s0) / (b.s1 - b.s0 || 1)));
  return offset(b.p, s) + b.h * bump(b, u);
}
