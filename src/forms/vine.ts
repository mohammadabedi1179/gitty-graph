import { colAt, mixColor } from '../color';
import { TAU, ageOf, bezier, mainId, placeCommit, setBody, settle, spots } from './shared';
import { birthOf, branches, bulk, commits, magnitude, threadsPer } from '../history';
import { clamp01 } from '../util';
import type { Branch, Form, Point } from '../types';

export const vine: Form = {
  name: 'Vine',
  read: 'Each scroll is a branch, curling off the one it grew from. Every leaf is a commit, oldest at the outside.',
  build(strand) {
    const R = branches.map((g) => 0.062 + 0.031 * Math.sqrt(bulk(g.c.length))),
      P = settle(R, {
        tx: (g) => -1 + 2 * ageOf(g),
        ty: (g) => Math.sin(ageOf(g) * TAU * 1.3) * 0.45,
        gap: 0.05,
      }),
      depth = (g: Branch): number => (g.from < 0 || g.from === g.i ? 0 : 1 + depth(branches[g.from]));
    branches.forEach((g, i) => {
      const n = g.c.length,
        r = R[i] * 0.8,
        [x, y] = P[i],
        spin = depth(g) % 2 ? 1 : -1,
        root = g.from < 0 || g.from === i,
        b = birthOf(g),
        end = commits[g.c[n - 1]].at,
        turns = 0.95 + 0.16 * Math.sqrt(bulk(n));
      const pp = root ? [x - r * 1.25, y + r * 2.1] : P[g.from],
        a0 = Math.atan2(pp[1] - y, pp[0] - x) + spin * 1.15,
        at = (u: number): Point => {
          const q = r * Math.pow(1 - u * 0.93, 0.92),
            a = a0 + spin * u * turns * TAU;
          return [x + Math.cos(a) * q, y + Math.sin(a) * q];
        };
      const e = at(0),
        e2 = at(0.004),
        l = Math.hypot(e2[0] - e[0], e2[1] - e[1]),
        tan = [(e2[0] - e[0]) / l, (e2[1] - e[1]) / l],
        pr = root ? 0 : R[i === g.from ? 0 : g.from] * 0.8,
        dir = Math.atan2(y - pp[1], x - pp[0]),
        ps = root ? 1 : depth(branches[g.from]) % 2 ? 1 : -1,
        sa = dir - ps * 1.1,
        s = root ? pp : [pp[0] + Math.cos(sa) * pr, pp[1] + Math.sin(sa) * pr],
        st = root ? [-0.25, -0.97] : [-Math.sin(sa) * ps, Math.cos(sa) * ps],
        D0 = Math.hypot(e[0] - s[0], e[1] - s[1]) * 0.45;
      const th = Math.round(7 + 3.2 * Math.sqrt(bulk(n))),
        from = root ? g.rgb : branches[g.from].rgb,
        wide = 0.006 + 0.0032 * Math.sqrt(bulk(n));
      for (let j = 0; j < th; j++) {
        const f = (j / (th - 1) - 0.5) * 2,
          pts = [],
          cols = [],
          K = 26,
          M2 = Math.round(60 + bulk(n) * 3);
        const base = (u: number): Point =>
          u < 0
            ? bezier(
                s,
                [s[0] + st[0] * D0, s[1] + st[1] * D0],
                [e[0] - tan[0] * D0, e[1] - tan[1] * D0],
                e,
                1 + u,
              )
            : at(u);
        for (let q = -K; q <= M2; q++) {
          const u = q < 0 ? q / K : q / M2,
            h = 0.004,
            A = base(Math.max(-1, u - h)),
            Z = base(Math.min(1, u + h)),
            p = base(u),
            dx = Z[0] - A[0],
            dy = Z[1] - A[1],
            L = Math.hypot(dx, dy) || 1,
            o =
              wide *
              f *
              (u < 0 ? 0.45 + 0.55 * (1 + u) : 1 - u * 0.75) *
              (0.8 + 0.35 * Math.sin(u * 7 + j * 1.7));
          pts.push([
            p[0] - (dy / L) * o,
            p[1] + (dx / L) * o,
            clamp01(u < 0 ? b - 0.02 * -u : b + (end - b + 0.012) * u),
            0.05,
          ]);
          cols.push(u < 0 ? mixColor(from, colAt(g.c, 0), 1 + u) : colAt(g.c, u));
        }
        strand(mainId(g), pts, cols, 0.62);
      }
      g.c.forEach((c, k) => {
        const u = ((k + 0.6) / (n + 0.4)) * 0.9,
          p = at(u),
          q = at(u + 0.01),
          dx = q[0] - p[0],
          dy = q[1] - p[1],
          L = Math.hypot(dx, dy) || 1,
          side = k % 2 ? 1 : -1,
          len = (0.05 + 0.085 * magnitude(commits[c])) * (1 - u * 0.6) * (n < 3 ? 1.2 : 1),
          nx = (-dy / L) * side,
          ny = (dx / L) * side,
          fx = (dx / L) * 0.8 + nx,
          fy = (dy / L) * 0.8 + ny,
          fl = Math.hypot(fx, fy),
          ax = fx / fl,
          ay = fy / fl;
        const leaf = threadsPer(7, 2);
        for (let j = 0; j < leaf; j++) {
          const lane = (j / (leaf - 1) - 0.5) * 2,
            pts = [];
          for (let i2 = 0; i2 <= 12; i2++) {
            const v = i2 / 12,
              w = len * 0.3 * lane * Math.sin(Math.PI * Math.pow(v, 0.75));
            pts.push([
              p[0] + ax * len * v - ay * w,
              p[1] + ay * len * v + ax * w,
              clamp01(commits[c].at + v * 0.012),
              0.05 + v * 0.05,
            ]);
          }
          strand(commits[c].id, pts, [mixColor(commits[c].rgb, [1, 1, 1], 0.12)], 0.85);
        }
        placeCommit(c, p[0] + ax * len, p[1] + ay * len, 0.1);
      });
      setBody(
        g,
        [
          [x, y, 0.05],
          [x + 0.001, y, 0.05],
        ],
        r * 1.02,
      );
      spots[i] = [x, y + r + 0.055, 0.05];
    });
  },
};
