import { colAt, dimColor, mixColor } from '../color';
import { TAU, bezier, mainId, placeCommit, setBody, spots } from './shared';
import { birthOf, branches, bulk, commits } from '../history';
import { clamp01, hash } from '../util';
import type { Form, Point } from '../types';

export const flower: Form = {
  name: 'Flower',
  read: 'Petals open clockwise in the order the branches began, longer for more work. Threads across the heart tie each branch to its parent.',
  build(strand) {
    const wt = branches.map((g) => 0.75 + Math.sqrt(bulk(g.c.length)) * 0.62),
      sum = wt.reduce((a, b) => a + b, 0),
      X = 1.13,
      r0 = 0.2;
    let acc = 0;
    const A = wt.map((w) => {
      const a = ((acc + w / 2) / sum) * TAU - Math.PI / 2;
      acc += w;
      return a;
    });
    branches.forEach((g, i) => {
      const n = g.c.length,
        a = A[i],
        half = (wt[i] / sum) * Math.PI,
        L = 0.24 + 0.075 * Math.sqrt(bulk(n)),
        b = birthOf(g),
        end = commits[g.c[n - 1]].at,
        curl = 0.16 * (hash(i + 4) - 0.3);
      const at = (u: number, lane: number): Point => {
        const r = r0 + L * u,
          wid =
            Math.min(half * 1.5, 0.62) *
            (0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.72))) *
            Math.pow(Math.max(0, 1 - Math.pow(u, 3.2)), 0.62),
          q = a + lane * wid + curl * u * u;
        return [Math.cos(q) * r * X, Math.sin(q) * r];
      };
      const th = Math.round(20 + 7 * Math.sqrt(bulk(n)));
      for (let j = 0; j < th; j++) {
        const lane = (j / (th - 1) - 0.5) * 2,
          pts = [],
          cols = [];
        for (let q = 0; q <= 52; q++) {
          const u = q / 52,
            p = at(u, lane + 0.05 * Math.sin(u * 8 + j));
          pts.push([p[0], p[1], clamp01(b + (end - b + 0.012) * u), 0.03 + 0.15 * u]);
          cols.push(
            dimColor(
              mixColor(colAt(g.c, u), [1, 0.95, 0.85], 0.22 * (1 - u)),
              0.55 + 0.45 * Math.max(Math.abs(lane), u),
            ),
          );
        }
        strand(mainId(g), pts, cols, 0.5);
      }
      for (let ring = 1; ring <= Math.min(5, (1 + n / 8) | 0); ring++) {
        const pts = [],
          u = ring / (Math.min(5, (1 + n / 8) | 0) + 1);
        for (let q = 0; q <= 20; q++) {
          const l = q / 10 - 1,
            p = at(u * (1 - 0.12 * l * l), l * 0.96);
          pts.push([p[0], p[1], clamp01(b + (end - b) * u), 0.03 + 0.15 * u]);
        }
        strand(mainId(g), pts, [g.rgb], 0.4);
      }
      g.c.forEach((c, k) => {
        const u = ((k + 0.7) / (n + 0.6)) * 0.9,
          p = at(u, n > 6 ? ((k % 3) - 1) * 0.34 : 0);
        placeCommit(c, p[0], p[1], 0.03 + 0.15 * u);
      });
      if (g.from >= 0 && g.from !== i) {
        const f = A[g.from],
          s = [Math.cos(f) * r0 * X, Math.sin(f) * r0],
          e = [Math.cos(a) * r0 * X, Math.sin(a) * r0];
        for (let j = 0; j < 7; j++) {
          const k = 0.12 + j * 0.055,
            pts = [],
            cols = [];
          for (let q = 0; q <= 26; q++) {
            const u = q / 26,
              z = bezier(s, [s[0] * k, s[1] * k], [e[0] * k, e[1] * k], e, u);
            pts.push([z[0], z[1], clamp01(b - 0.03 + u * 0.03), 0.01]);
            cols.push(mixColor(branches[g.from].rgb, g.rgb, u));
          }
          strand(mainId(g), pts, cols, 0.75);
        }
      }
      const mid = [];
      for (let q = 0; q <= 10; q++) {
        const p = at(q / 10, 0);
        mid.push([...p, 0.03 + 0.015 * q]);
      }
      setBody(g, mid, Math.min(half, 0.5) * (r0 + L * 0.5) * 0.75);
      const lp = [Math.cos(a + curl) * (r0 + L + 0.05) * X, Math.sin(a + curl) * (r0 + L + 0.05)];
      spots[i] = [lp[0], lp[1], 0.18];
    });
  },
};
