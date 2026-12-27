// Builds the threads and commit lights for the graphics card.
import { colAt, colorOf, tint } from './color';
import { bump, offset, place } from './geometry';
import { branches, commits, lineAt, lines, magnitude, people, podMode, pods, repo, turns } from './history';
import { hash, smoothstep } from './util';
import type { Color, Form, Mesh, Pod, Strand } from './types';

// Ribbons: x,y, normal, side, born, u, offset, branch, packed colour
export function buildMesh(form?: Form | null): Mesh {
  const V: number[] = [],
    I: number[] = [],
    pack = new DataView(new ArrayBuffer(4));
  let n = 0;
  const strand: Strand = (k, pts, cols, glow) => {
    const m = pts.length,
      first = n;
    for (let i = 0; i < m; i++) {
      const p = pts[i],
        a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(m - 1, i + 1)];
      let dx = b[0] - a[0],
        dy = b[1] - a[1];
      const l = Math.hypot(dx, dy) || 1;
      dx /= l;
      dy /= l;
      const c = cols.length === m ? cols[i] : cols[0];
      for (let j = 0; j < 3; j++) pack.setUint8(j, Math.min(255, c[j] * 255));
      pack.setUint8(3, Math.min(255, glow * 255));
      const w = pack.getUint32(0, true);
      for (const side of [-1, 1]) V.push(p[0], p[1], -dy, dx, side, p[2], i / (m - 1), p[3], k, w);
      if (i) {
        const q = first + i * 2;
        I.push(q - 2, q - 1, q, q - 1, q + 1, q);
      }
    }
    n += m * 2;
  };
  if (form) form.build(strand);
  else if (podMode)
    for (const q of pods) {
      const len = q.s1 - q.s0,
        n = Math.round(18 + 6 * Math.sqrt(q.c.length)),
        m = Math.round(Math.max(30, len * 2200)),
        j0 = pods.indexOf(q),
        pr = pods[j0 - 1],
        nx = pods[j0 + 1];
      for (let j = 0; j < n; j++) {
        const ph = (j / n) * 6.283,
          pts = [],
          cols = [];
        for (let i = 0; i <= m; i++) {
          const u = i / m,
            s = q.s0 + len * u,
            env = 0.05 + 0.95 * Math.pow(Math.sin(Math.PI * u), 0.7),
            o = q.w * env * Math.sin(ph + u * (1.6 + len * 9)) * (0.82 + 0.18 * hash(j + j0 * 50));
          pts.push([...place(s, o), s, Math.abs(o) * 0.6]);
          const mix = (x: Color, o2?: Pod) =>
            o2 ? x.map((v, z) => v + (branches[o2.g].rgb[z] - v) * 0.5) : x;
          const cu = colAt(q.c, (u - 0.12) / 0.76);
          cols.push(u < 0.03 ? mix(cu, pr) : u > 0.97 ? mix(cu, nx) : cu);
        }
        strand(q.id, pts, cols, 0.42);
      }
    }
  // Trunk: a rope that thickens as work flows into it. Each thread takes the colour of whoever was working then.
  const byS = commits.map((c) => [repo.S(c.t), c.a]).sort((a, b) => a[0] - b[0]),
    TH = podMode || form ? 0 : 22,
    N = 2600;
  for (let j = 0; j < TH; j++) {
    const pts = [],
      cols = [];
    let q = 0,
      cur = colorOf(byS[0][1]);
    for (let i = 0; i <= N; i++) {
      const s = i / N,
        w = 0.0035 + 0.0125 * Math.sqrt(s),
        ph = (j / TH) * 6.283,
        o =
          w *
          Math.sin(s * turns * 60 * (j % 2 ? 1 : -1) * (0.75 + 0.5 * hash(j)) + ph) *
          (0.35 + 0.65 * hash(j + 40));
      while (q < byS.length - 1 && byS[q][0] < s) q++;
      const pick = colorOf(
        byS[Math.max(0, Math.min(byS.length - 1, q + Math.round((hash(j * 31 + (i >> 5)) - 0.5) * 70)))][1],
      );
      cur = cur.map((v, x) => v + (pick[x] - v) * 0.06);
      pts.push([...place(s, o), s, 0]);
      cols.push(cur);
    }
    strand(0, pts, cols, 0.42);
  }
  if (!form)
    for (let k = 1; k < lines.length; k++) {
      const b = lines[k],
        L = b.s1 - b.s0,
        cnt = Math.round(
          podMode ? 6 + Math.sqrt(b.c.length) * 3 : Math.min(16, 2 + Math.sqrt(b.c.length) * 1.4),
        ),
        m = Math.round(Math.max(14, Math.min(260, L * (podMode ? 3000 : 1500))));
      const own = b.c.map((c) => tint(commits[c]));
      for (let j = 0; j < cnt; j++) {
        const pts = [],
          f = cnt > 1 ? j / (cnt - 1) - 0.5 : 0,
          sp = hash(k * 7 + j) - 0.5,
          cols = [own[Math.floor((j / cnt) * own.length)]];
        for (let i = 0; i <= m; i++) {
          const u = i / m,
            s = b.s0 + L * u,
            body = bump(b, u),
            base = offset(b.p, s);
          const o =
            base +
            b.h * body * (1 + f * 0.2 + sp * 0.08) +
            f * 0.014 * Math.sin(Math.PI * Math.min(1, u)) * Math.min(1, Math.abs(b.h) * 14) +
            0.0016 * Math.sin(u * 9 + j * 2) * body;
          pts.push([...place(s, o), s, o]);
        }
        strand(
          k,
          pts,
          cols,
          Math.min(1, 0.5 + 0.14 * Math.log2(1 + b.c.length)) *
            (podMode
              ? b.o === 2
                ? 0.5
                : 1
              : people.slot[commits[b.c[Math.floor((j / cnt) * b.c.length)]].a] < 0
                ? 0.5
                : 1),
        );
      }
      if (!b.o)
        for (const mm of b.m.slice(0, -1)) {
          const s = lineAt(k, commits[mm].t),
            pts = [];
          for (let i = 0; i <= 14; i++) {
            const v = i / 14,
              ss = s - 0.004 * (1 - v),
              o = offset(b.p, ss) + (offset(k, ss) - offset(b.p, ss)) * (1 - smoothstep(0, 1, v));
            pts.push([...place(ss, o), ss, o]);
          }
          strand(k, pts, [tint(commits[mm])], 0.6);
        }
    }
  const buf = new ArrayBuffer(V.length * 4),
    F = new Float32Array(buf),
    U = new Uint32Array(buf);
  for (let i = 0; i < V.length; i++) i % 10 === 9 ? (U[i] = V[i]) : (F[i] = V[i]);
  const P = new Float32Array(commits.length * 9);
  commits.forEach((c, i) => {
    if (!form) {
      const o = offset(c.b, c.at),
        p = place(c.at, o);
      c.x = p[0];
      c.y = p[1];
      c.off = o;
    }
    const q = tint(c);
    P.set(
      [
        c.x,
        c.y,
        c.at,
        c.off,
        podMode ? c.id : c.b,
        ...q,
        c.lines === undefined ? 1 : 0.55 + 1.35 * magnitude(c),
      ],
      i * 9,
    );
  });
  return { buf, index: new Uint32Array(I), points: P };
}
