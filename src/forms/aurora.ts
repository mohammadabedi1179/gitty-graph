import { colAt, dimColor, mixColor } from '../color';
import { bodies, marksAt, placeCommit, setBody, spots } from './shared';
import { offset } from '../geometry';
import { branches, bulk, commits, homeOf, lines, pods } from '../history';
import { yearMarks } from '../scene';
import { clamp01, hash } from '../util';
import type { Branch, Form, Outline } from '../types';

export const aurora: Form = {
  name: 'Aurora',
  read: 'Time runs left to right. Each curtain of light is a stretch of work on a branch, and curtains that hang apart were worked on in parallel.',
  build(strand) {
    const X = (s: number) => -1.27 + 2.54 * s,
      wave = (s: number) => 0.3 + 0.13 * Math.sin(s * 8.2 + 0.6) + 0.05 * Math.sin(s * 19),
      Y = (s: number, o: number) => wave(s) + (o > 0 ? -o * 1.9 : -o * 2.2);
    const veil = (
      g: Branch,
      id: number,
      s0: number,
      s1: number,
      off: (s: number) => number,
      H: number,
      glow: number,
      list: number[],
    ) => {
      const len = s1 - s0,
        n = Math.max(16, Math.round(len * 1500)),
        hi = mixColor(g.rgb, [1, 1, 1], 0.25);
      for (let j = 0; j <= n; j++) {
        const u = j / n,
          col = colAt(list, (u - 0.1) / 0.8),
          hi = mixColor(col, [1, 1, 1], 0.25),
          s = s0 + len * u,
          edge = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, 0.04 + u * 0.92)))), 0.4),
          nz = 0.5 + 0.28 * Math.sin(s * 190 + g.i) + 0.22 * Math.sin(s * 77 + g.i * 2),
          h = H * edge * (0.45 + 0.55 * nz) * (0.8 + 0.35 * hash(j + g.i * 99)),
          x = X(s) + 0.012 * Math.sin(s * 60),
          y = Y(s, off(s)),
          lean = 0.05 + 0.05 * Math.sin(s * 14),
          pts = [],
          cols = [];
        for (let q = 0; q <= 9; q++) {
          const v = q / 9;
          pts.push([x + lean * h * v * 2, y - h * v, clamp01(s + v * 0.01), 0.05 + 0.7 * v]);
          cols.push(
            dimColor(mixColor(hi, col, Math.min(1, v * 2.5)), Math.pow(1 - v, 1.35) * (0.55 + 0.6 * nz)),
          );
        }
        strand(id, pts, cols, glow);
      }
      for (let k = 0; k < 6; k++) {
        const pts = [];
        for (let q = 0; q <= Math.max(12, len * 260); q++) {
          const s = s0 + (len * q) / Math.max(12, Math.floor(len * 260));
          if (s > s1 + 1e-6) break;
          pts.push([
            X(s) + 0.012 * Math.sin(s * 60),
            Y(s, off(s)) + (k - 2.5) * 0.0032 * (1 + 0.6 * Math.sin(s * 50 + k)),
            clamp01(s),
            0.05,
          ]);
        }
        strand(id, pts, [hi], 0.8);
      }
    };
    for (const q of pods) {
      const g = branches[q.g];
      veil(g, q.id, q.s0, q.s1, () => 0, 0.3 + 0.055 * Math.sqrt(bulk(q.c.length)), 0.52, q.c);
      q.c.forEach((c) =>
        placeCommit(c, X(commits[c].at) + 0.012 * Math.sin(commits[c].at * 60), Y(commits[c].at, 0), 0.05),
      );
    }
    for (let k = 1; k < lines.length; k++) {
      const b = lines[k],
        g = branches[homeOf[k]];
      veil(
        g,
        k,
        b.s0,
        b.s1,
        (s) => offset(k, s),
        0.12 + 0.035 * Math.sqrt(bulk(b.c.length)),
        b.o === 2 ? 0.36 : 0.6,
        b.c,
      );
      b.c.forEach((c) => {
        const s = commits[c].at;
        placeCommit(c, X(s) + 0.012 * Math.sin(s * 60), Y(s, offset(k, s)), 0.05);
      });
    }
    branches.forEach((g, i) => {
      if (g.inner) {
        const c = commits[g.c[0]];
        setBody(
          g,
          [
            [c.x, c.y, 0.05],
            [c.x + 0.001, c.y, 0.05],
          ],
          0.03,
        );
        spots[i] = [c.x, c.y + 0.05, 0.05];
        return;
      }
      const own = g.ids
        .map((id) =>
          id >= lines.length
            ? {
                a: pods[id - lines.length].s0,
                z: pods[id - lines.length].s1,
                n: pods[id - lines.length].c.length,
                o: () => 0,
                id,
              }
            : {
                a: lines[id].s0,
                z: lines[id].s1,
                n: lines[id].c.length,
                o: (s: number) => offset(id, s),
                id,
              },
        )
        .sort((x, y) => y.n - x.n);
      own.forEach((w) => {
        const p: Outline = [];
        for (let q = 0; q <= 12; q++) {
          const s = w.a + ((w.z - w.a) * q) / 12;
          p.push([X(s), Y(s, w.o(s)) - 0.05, 0.05, s]);
        }
        p.w = 0.07;
        p.box = [
          Math.min(...p.map((v) => v[0])) - 0.07,
          Math.min(...p.map((v) => v[1])) - 0.07,
          Math.max(...p.map((v) => v[0])) + 0.07,
          Math.max(...p.map((v) => v[1])) + 0.07,
        ];
        bodies[w.id] = p;
      });
      const w = own[0],
        s = (w.a + w.z) / 2;
      spots[i] = [X(s), Y(s, w.o(s)) + 0.055, 0.05];
    });
    for (const [s, t] of yearMarks) marksAt.push([X(s), 0.93, t, s]);
  },
};
