// Colours for branches, people and runs of commits.
import { commits, people, podMode } from './history';
import type { Color, Commit } from './types';

export const palette = ['#35d6cb', '#ffa53a', '#ff5488', '#8f78ff', '#b9e04c', '#4c90ff'];

export const otherColor = '#c9ad93';

const hexColor = (h: string): Color => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/* Small local repos: git's reflog tells which branch every commit was made on.
   Each stretch of work on one branch becomes a pod on the coil; real forks become loops. */
export function wheel(i: number, n: number): Color {
  // evenly bright hues (OKLCH), stepped so neighbours in time contrast
  const step =
      n > 6
        ? [5, 7, 3, 11].find((k) => {
            let a = n,
              b = k;
            while (b) [a, b] = [b, a % b];
            return a === 1;
          }) || 1
        : 1,
    h = (((((i * step) % n) / n) * 330 + 55) * Math.PI) / 180,
    L = 0.79,
    c = 0.15,
    a = c * Math.cos(h),
    b = c * Math.sin(h);
  const l = (L + 0.3963 * a + 0.2158 * b) ** 3,
    m = (L - 0.1056 * a - 0.0639 * b) ** 3,
    s = (L - 0.0895 * a - 1.2915 * b) ** 3;
  return [
    4.0767 * l - 3.3077 * m + 0.2309 * s,
    -1.2685 * l + 2.6098 * m - 0.3413 * s,
    -0.0042 * l - 0.7034 * m + 1.7076 * s,
  ].map((v) => {
    v = Math.max(0, Math.min(1, v));
    return v <= 0.0031 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  });
}

export const tint = (c: Commit): Color => (podMode ? c.rgb : colorOf(c.a));

// Colour along a run of commits, u from first to last.
export function colAt(list: number[], u: number): Color {
  const k = Math.max(0, Math.min(1, u)) * (list.length - 1),
    i = Math.floor(k),
    a = commits[list[i]].rgb,
    b = commits[list[Math.min(list.length - 1, i + 1)]].rgb;
  return a === b ? a : a.map((v, j) => v + (b[j] - v) * (k - i));
}

export const colorOf = (a: number): Color => {
  const i = people.slot[a];
  return i < 0 ? hexColor(otherColor) : hexColor(palette[i]);
};

export const mixColor = (a: Color, b: Color, u: number): Color => a.map((v, i) => v + (b[i] - v) * u);

export const dimColor = (a: Color, k: number): Color => a.map((v) => v * k);
