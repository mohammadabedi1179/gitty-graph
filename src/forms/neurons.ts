import { mixColor } from '../color';
import { TAU, ageOf, bezier, mainId, placeCommit, setBody, settle, spots } from './shared';
import { birthOf, branches, bulk, commits, magnitude, threadsPer } from '../history';
import { clamp01, hash } from '../util';
import type { Form } from '../types';

export const neurons: Form = {
  name: 'Neurons',
  read: 'Each cell is a branch, sized by its work. Every dendrite is a commit, and signals run from each branch to the ones it led to.',
  build(strand) {
    const R = branches.map((g) => 0.088 + 0.021 * Math.sqrt(bulk(g.c.length))),
      P = settle(R, {
        tx: (g) => -0.95 + 1.9 * ageOf(g),
        ty: (g) => Math.sin(ageOf(g) * TAU) * 0.5,
        gap: 0.045,
      });
    branches.forEach((g, i) => {
      const n = g.c.length,
        [x, y] = P[i],
        rs = 0.018 + 0.0082 * Math.sqrt(bulk(n)),
        b = birthOf(g),
        kids = g.kids.map((k) => Math.atan2(P[k][1] - y, P[k][0] - x));
      for (let j = 0; j < 22 + bulk(n) * 0.5; j++) {
        const rr = rs * (0.35 + 0.65 * Math.sqrt(hash(j + i * 9))),
          ph = hash(j * 3 + i) * TAU,
          pts = [];
        for (let q = 0; q <= 36; q++) {
          const a = (q / 36) * TAU,
            w = rr * (1 + 0.16 * Math.sin(3 * a + ph) + 0.08 * Math.sin(5 * a - ph * 2));
          pts.push([x + Math.cos(a) * w, y + Math.sin(a) * w, clamp01(b + (q / 36) * 0.012), 0.12]);
        }
        strand(mainId(g), pts, [mixColor(g.rgb, [1, 1, 1], 0.18)], 0.5);
      }
      if (g.from >= 0 && g.from !== i) {
        const p = P[g.from],
          d = Math.hypot(x - p[0], y - p[1]),
          nx = -(y - p[1]) / d,
          ny = (x - p[0]) / d,
          bend = (hash(i + 3) - 0.5) * 0.5 * d;
        for (let j = 0; j < 8; j++) {
          const f = j / 7 - 0.5,
            pts = [],
            cols = [];
          for (let q = 0; q <= 44; q++) {
            const u = q / 44,
              z = bezier(
                p,
                [p[0] + (x - p[0]) * 0.3 + nx * bend, p[1] + (y - p[1]) * 0.3 + ny * bend],
                [p[0] + (x - p[0]) * 0.7 + nx * bend, p[1] + (y - p[1]) * 0.7 + ny * bend],
                [x, y],
                u,
              ),
              o =
                f * 0.02 * (1 - Math.sin(Math.PI * u) * 0.72) +
                0.004 * Math.sin(u * 11 + j * 2.1) * Math.sin(Math.PI * u);
            pts.push([z[0] + nx * o, z[1] + ny * o, clamp01(b - 0.03 + u * 0.03), 0.12]);
            cols.push(mixColor(branches[g.from].rgb, g.rgb, u));
          }
          strand(mainId(g), pts, cols, 0.7);
        }
      }
      g.c.forEach((c, k) => {
        let a = k * 2.39996 + hash(i) * 6;
        if (n < 4) a = (k / n) * TAU + hash(i) * 6;
        for (const t of kids) {
          const d = Math.atan2(Math.sin(a - t), Math.cos(a - t));
          if (Math.abs(d) < 0.16) a += 0.2 * Math.sign(d || 1);
        }
        const len = (R[i] - rs) * (0.42 + 0.58 * magnitude(commits[c])),
          cu = (hash(c + 7) - 0.5) * 1.1,
          tip = [];
        for (let j = 0; j < threadsPer(4, 2); j++) {
          const pts = [],
            fork = (j - 1.5) * 0.3;
          for (let q = 0; q <= 18; q++) {
            const u = q / 18,
              aa = a + cu * u * u * 0.6 + (u > 0.55 ? fork * (u - 0.55) * (u - 0.55) * 4 : 0),
              r = rs * 0.7 + (len + rs * 0.3) * u * (j === 1 ? 1 : 0.93 + 0.05 * j),
              wob = 0.0035 * Math.sin(u * 13 + c + j) * u + (j - 1.5) * 0.0022 * (1 - u);
            pts.push([
              x + Math.cos(aa) * r - Math.sin(aa) * wob,
              y + Math.sin(aa) * r + Math.cos(aa) * wob,
              clamp01(commits[c].at + u * 0.012),
              0.12 + u * 0.05,
            ]);
          }
          if (j === 1) tip.push(...pts[18]);
          strand(commits[c].id, pts, [commits[c].rgb], 0.62);
        }
        placeCommit(c, tip[0], tip[1], 0.17);
      });
      setBody(
        g,
        [
          [x, y, 0.12],
          [x + 0.001, y, 0.12],
        ],
        R[i] * 0.8,
      );
      spots[i] = [x, y + R[i] + 0.03, 0.12];
    });
  },
};
