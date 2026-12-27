import { dimColor, mixColor } from '../color';
import { TAU, ageOf, bezier, mainId, placeCommit, setBody, settle, spots } from './shared';
import { birthOf, branches, bulk, commits, magnitude, threadsPer } from '../history';
import { clamp01, hash } from '../util';
import type { Form, Point } from '../types';

export const jellyfish: Form = {
  name: 'Jellyfish',
  read: 'Each creature is a branch and each tentacle is a commit. They rise from oldest to newest, tethered to the branch they came from.',
  build(strand) {
    const R = branches.map((g) => 0.085 + 0.025 * Math.sqrt(bulk(g.c.length))),
      P = settle(R, {
        tx: (g) => -0.85 + 1.7 * ageOf(g) + (g.i % 2 ? 0.12 : -0.12),
        ty: (g) => 0.42 - 0.95 * ageOf(g) + ((g.i % 3) - 1) * 0.22,
        gap: 0.04,
        by: 0.86,
        pull: 0.03,
      });
    branches.forEach((g, i) => {
      const n = g.c.length,
        [x, y0] = P[i],
        r = 0.034 + 0.0165 * Math.sqrt(bulk(n)),
        y = y0 - R[i] * 0.25,
        b = birthOf(g),
        tilt = (hash(i + 6) - 0.5) * 0.5,
        ct = Math.cos(tilt),
        sn = Math.sin(tilt),
        rot = (px: number, py: number): Point => [x + px * ct - py * sn, y + px * sn + py * ct];
      const th = Math.round(26 + 6 * Math.sqrt(bulk(n)));
      for (let j = 0; j < th; j++) {
        const l = Math.cos((j / th) * Math.PI * 2 + 0.1),
          pts = [],
          cols = [];
        for (let q = 0; q <= 22; q++) {
          const v = (q / 22) * Math.PI * 0.6,
            k = Math.sin(v) * (v > 1.55 ? 1 - 0.35 * (v - 1.55) : 1);
          pts.push([
            ...rot(l * r * k, -r * 0.95 * Math.cos(v) * (1 + 0.04 * Math.sin(j * 3))),
            clamp01(b + (q / 22) * 0.014),
            0.36,
          ]);
          cols.push(dimColor(mixColor(g.rgb, [1, 1, 1], 0.15), 0.45 + (0.55 * q) / 22));
        }
        strand(mainId(g), pts, cols, 0.55);
      }
      for (let j = 0; j < 4; j++) {
        const pts = [];
        for (let q = 0; q <= 40; q++) {
          const a = (q / 40) * TAU,
            w = 1 - 0.05 * j;
          pts.push([
            ...rot(
              Math.cos(a) * r * w * 0.97,
              r * (0.12 + 0.02 * j) + Math.sin(a) * r * 0.17 + 0.004 * Math.sin(a * 14),
            ),
            clamp01(b + 0.014),
            0.36,
          ]);
        }
        strand(mainId(g), pts, [g.rgb], 0.7);
      }
      for (let j = 0; j < 5 + Math.sqrt(bulk(n)); j++) {
        const pts = [],
          cols = [],
          l = (hash(j + i * 5) - 0.5) * 0.7,
          L = r * (1.3 + hash(j) * 1.1);
        for (let q = 0; q <= 26; q++) {
          const u = q / 26;
          pts.push([
            ...rot(l * r * (1 - u * 0.4) + Math.sin(u * 9 + j * 2) * r * 0.1 * (0.3 + u), r * 0.1 + L * u),
            clamp01(b + u * 0.03),
            0.36 + u * 0.5,
          ]);
          cols.push(dimColor(g.rgb, 1 - u * 0.8));
        }
        strand(mainId(g), pts, cols, 0.8);
      }
      g.c.forEach((c, k) => {
        const l = n === 1 ? 0 : (k / (n - 1) - 0.5) * 1.86,
          L = 0.1 + 0.032 * Math.sqrt(bulk(n)) + 0.17 * magnitude(commits[c]) - 0.05,
          ph = hash(c) * 6;
        let tip: number[] = [];
        for (let j = 0; j < threadsPer(2); j++) {
          const pts = [],
            cols = [];
          for (let q = 0; q <= 30; q++) {
            const u = q / 30;
            pts.push([
              ...rot(
                l * r * (1 - 0.18 * u) + (0.006 + 0.012 * u) * Math.sin(u * 7 + ph + j * 0.5),
                r * 0.12 + L * u,
              ),
              clamp01(commits[c].at + u * 0.02),
              0.36 + u * 0.8,
            ]);
            cols.push(dimColor(commits[c].rgb, 1 - u * 0.45));
          }
          tip = pts[30];
          strand(commits[c].id, pts, cols, 0.6);
        }
        placeCommit(c, tip[0], tip[1], 1.16);
      });
      if (g.from >= 0 && g.from !== i) {
        const p = P[g.from],
          py = p[1] - R[g.from] * 0.25,
          e = rot(0, -r),
          dx = e[0] - p[0];
        for (let j = 0; j < 3; j++) {
          const pts = [],
            cols = [];
          for (let q = 0; q <= 36; q++) {
            const u = q / 36,
              z = bezier(
                [p[0], py],
                [p[0] + dx * 0.1 + (j - 1) * 0.03, py - 0.16],
                [e[0] - dx * 0.1 + (j - 1) * 0.03, e[1] - 0.16],
                e,
                u,
              );
            pts.push([z[0], z[1], clamp01(b - 0.03 + u * 0.03), 0.36]);
            cols.push(dimColor(mixColor(branches[g.from].rgb, g.rgb, u), 0.7));
          }
          strand(mainId(g), pts, cols, 0.42);
        }
      }
      setBody(
        g,
        [
          [x, y - r * 0.3, 0.36],
          [...rot(0, r * 1.4), 0.5],
        ],
        r,
      );
      spots[i] = [...rot(0, -r - 0.035), 0.36];
    });
  },
};
