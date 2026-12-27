// Pan, zoom and the step from picture to screen.
import { sway } from './geometry';
import { canvas } from './gpu';
import { commits, podMode } from './history';
import { samples } from './scene';
import { $, reducedMotion } from './util';
import { view } from './view';
import type { Point } from './types';

export const spotOf = (i: number): Point => {
  const c = commits[i];
  sway(c.x, c.y, c.off, view.t, swayed);
  return toScreen(swayed[0], swayed[1]);
};

const overlay = $('ov');

export const pen = overlay.getContext('2d')!;

export const camera = { x: 0, y: 0, z: 1 };

export const cameraGoal = { x: 0, y: 0, z: 1 };

export let width: number;

export let height: number;

export let dpr: number;

export const swayed: Point = [0, 0];

export const phone = () => width <= 860;

export const unit = () =>
  phone()
    ? Math.min(width / 2.5, height * 0.27)
    : Math.min((width - 620) / 2.5, (height - (podMode ? 166 : 120)) / 2.12);

export const middle = (): Point =>
  phone()
    ? [width / 2, height * 0.36]
    : [(width - 60) / 2 + (width > 1300 ? 0 : -6), (height - (podMode ? 92 : 44)) / 2];

export const toScreen = (x: number, y: number): Point => {
  const k = unit() * camera.z,
    c = middle();
  return [(x - camera.x) * k + c[0], (y - camera.y) * k + c[1]];
};

export const toWorld = (x: number, y: number): Point => {
  const k = unit() * camera.z,
    c = middle();
  return [(x - c[0]) / k + camera.x, (y - c[1]) / k + camera.y];
};

// The whole picture: normally centred at 1, but backed off when side branches reach past the edges.
function fullView(): [x: number, y: number, zoom: number] {
  let a = 0,
    b = 0,
    c = 0,
    d = 0;
  for (const k in samples) {
    const q = samples[k]?.box;
    if (q) {
      a = Math.min(a, q[0]);
      b = Math.min(b, q[1]);
      c = Math.max(c, q[2]);
      d = Math.max(d, q[3]);
    }
  }
  const u = unit(),
    w = (phone() ? width * 0.94 : width - 580) / u,
    h = phone() ? 2.3 : 2.14,
    z = Math.min(1, w / (c - a || 1), h / (d - b || 1));
  if (podMode && z < 0.995) return [(a + c) / 2, (b + d) / 2, z * 0.97];
  // It fits, but may lean to one side: move just enough to show that side too.
  const shift = (from: number, to: number, room: number) =>
    from < -room - 0.04 ? from + room : to > room + 0.04 ? to - room : 0;
  return podMode ? [shift(a, c, w / 2), shift(b, d, h / 2), 1] : [0, 0, 1];
}

export function flyTo(x: number, y: number, z: number) {
  if (!x && !y && z === 1) [x, y, z] = fullView();
  cameraGoal.x = x;
  cameraGoal.y = y;
  cameraGoal.z = z;
  if (reducedMotion) Object.assign(camera, cameraGoal);
}

export function flyToIds(ks: number[]) {
  let a = 9,
    b = 9,
    c = -9,
    d = -9;
  for (const k of ks) {
    const q = samples[k];
    if (!q || !q.length) continue;
    const w = q.w || 0;
    for (const p of q) {
      a = Math.min(a, p[0] - w);
      b = Math.min(b, p[1] - w);
      c = Math.max(c, p[0] + w);
      d = Math.max(d, p[1] + w);
    }
  }
  if (c < a) return;
  const z = Math.max(
    1,
    Math.min(
      16,
      Math.min(
        (width - (phone() ? 40 : 660)) / (c - a + 0.05),
        (height - (phone() ? 420 : 240)) / (d - b + 0.05),
      ) / unit(),
    ),
  );
  flyTo((a + c) / 2, (b + d) / 2, z);
}

export function resize() {
  width = innerWidth;
  height = innerHeight;
  dpr = Math.min(2, devicePixelRatio || 1);
  for (const c of [canvas, overlay]) {
    c.width = width * dpr;
    c.height = height * dpr;
  }
}
