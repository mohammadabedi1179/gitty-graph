// Mouse, touch, keyboard and buttons.
import { camera, cameraGoal, flyToIds, middle, resize, unit } from './camera';
import { confirmAction } from './cards/actions';
import { slotInfo } from './cards/activity';
import { pickBranch, pickLine } from './cards/branch';
import { cardClick, showWhole, syncPressed } from './cards/card';
import { showCommit } from './cards/commit';
import { findFile, followFile } from './cards/file';
import { connectHost } from './cards/gitlab';
import { showPerson } from './cards/people';
import { askSummary } from './cards/summary';
import { showWork } from './cards/work';
import { overBud } from './draw/overlay';
import { canvas } from './gpu';
import { branches, isFolded, lines, podMode } from './history';
import { onTheme } from './host';
import { showArea } from './lens';
import { nearestCommit, nearestId } from './scene';
import { stories } from './stories';
import { buttonOf, $ } from './util';
import { finish, relight, syncBar, view } from './view';
import type { Line, Point } from './types';

export function moreCardClick(b: HTMLElement) {
  const s = b.dataset;
  if (s.do) confirmAction(s.do as 'switch' | 'merge' | 'delete', s.name!);
  else if (s.sum) askSummary(b as HTMLButtonElement);
  else if (s.person) showPerson(+s.person);
  else if ('connect' in s) void connectHost(b);
  else return false;
  return true;
}

export function startMore() {
  const c = $('card');
  for (const t of ['click', 'keydown', 'pointerover', 'focusin']) c.addEventListener(t, slotInfo);
  $('ano').onclick = () => $('ask').close();
}

export function listen() {
  let drag = { x: 0, y: 0, moved: true, gap: 0 }; // moved: true until a press starts

  const pts = new Map<number, Point>();
  canvas.addEventListener(
    'wheel',
    (e: WheelEvent) => {
      e.preventDefault();
      const f = Math.exp(-e.deltaY * 0.0016),
        z = Math.max(0.5, Math.min(60, cameraGoal.z * f)),
        c = middle(),
        b = unit(),
        ux = (e.clientX - c[0]) / b,
        uy = (e.clientY - c[1]) / b;
      cameraGoal.x += ux / cameraGoal.z - ux / z;
      cameraGoal.y += uy / cameraGoal.z - uy / z;
      cameraGoal.z = z;
    },
    { passive: false },
  );
  canvas.onpointerdown = (e: PointerEvent) => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    drag = { x: e.clientX, y: e.clientY, moved: false, gap: 0 };
  };
  canvas.onpointermove = (e: PointerEvent) => {
    if (pts.has(e.pointerId)) {
      const o = pts.get(e.pointerId)!,
        k = unit() * cameraGoal.z;
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()],
          g = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (drag.gap) cameraGoal.z = Math.max(0.5, Math.min(60, (cameraGoal.z * g) / drag.gap));
        drag.gap = g;
        drag.moved = true;
      } else if (drag.moved) {
        cameraGoal.x -= (e.clientX - o[0]) / k;
        cameraGoal.y -= (e.clientY - o[1]) / k;
        canvas.style.cursor = 'grabbing';
      }
      return;
    }
    if (e.pointerType === 'touch') return;
    view.hoverC = podMode ? nearestCommit(e.clientX, e.clientY) : -1;
    const h = nearestId(e.clientX, e.clientY);
    if (h !== view.hover) {
      view.hover = h;
      relight();
    }
    canvas.style.cursor = h > 0 || view.hoverC >= 0 || overBud(e.clientX, e.clientY) ? 'pointer' : 'grab';
  };
  const up = (e: PointerEvent) => {
    pts.delete(e.pointerId);
    if (!drag.moved && e.type === 'pointerup') {
      const hc = podMode ? nearestCommit(e.clientX, e.clientY) : -1;
      if (podMode && overBud(e.clientX, e.clientY)) showWork();
      else if (hc >= 0) showCommit(hc);
      else {
        const h = nearestId(e.clientX, e.clientY);
        h > 0 ? pickLine(h, camera.z < 2.5) : view.pick >= 0 || view.set ? showWhole() : 0;
      }
    }
    canvas.style.cursor = 'grab';
  };
  canvas.onpointerup = canvas.onpointercancel = up;
  canvas.onpointerleave = () => {
    view.hoverC = -1;
    if (view.hover > 0) {
      view.hover = -1;
      relight();
    }
  };
  $('play').onclick = () => {
    if (!view.play && view.now >= 1) {
      view.now = 0;
      view.rate = 24;
      showWhole();
    }
    view.play = !view.play;
    syncBar();
  };
  $('time').oninput = () => {
    view.play = false;
    view.now = +$('time').value;
    syncBar();
  };
  const usePaper = (on: boolean) => {
    view.paperGoal = on ? 1 : 0;
    document.documentElement.toggleAttribute('data-paper', on);
    $('paper').textContent = on ? 'Night' : 'Paper';
  };
  $('paper').onclick = () => usePaper(!view.paperGoal);
  onTheme(usePaper);
  $('people').onclick = (e) => {
    const b = buttonOf(e);
    if (!b) return;
    if (b.dataset.area) return showArea(+b.dataset.area);
    const a = +b.dataset.a!;
    if (podMode) return view.pick === a ? showWhole() : pickBranch(a);
    const on = view.person === a;
    showWhole();
    if (!on) {
      view.person = a;
      syncPressed();
      relight();
    }
  };
  $('moments').onclick = (e) => {
    const b = buttonOf(e);
    if (!b) return;
    const i = +b.dataset.i!,
      m = stories[i];
    if (view.moment === i) return showWhole();
    finish();
    if (m.go) return m.go();
    if (m.k) return pickLine(m.k);
    showWhole();
    view.moment = i;
    syncPressed();
    relight();
    if (m.zoom && m.b) flyToIds(m.b);
  };
  $('card').onclick = (e) => {
    const b = buttonOf(e);
    if (!b || cardClick(b)) return;
    'back' in b.dataset ? showWhole() : b.dataset.g ? pickBranch(+b.dataset.g) : pickLine(+b.dataset.k!);
  };
  const search = $('q');
  const complain = (text: string) => {
    search.setCustomValidity(text);
    search.reportValidity();
  };
  search.oninput = () => search.setCustomValidity('');
  search.onkeydown = (e) => {
    if (e.key !== 'Enter') return;
    const v = search.value.trim().toLowerCase();
    if (!v) return;
    if (podMode) {
      const g = [
          branches.findIndex((q) => q.n.toLowerCase() === v),
          branches.findIndex((q) => q.n.toLowerCase().includes(v)),
        ].find((i) => i >= 0),
        exact = g !== undefined && branches[g].n.toLowerCase() === v,
        file = exact ? -1 : findFile(v),
        small = lines.findIndex(
          (b, k) => isFolded(k) && (b.pr === '#' + v.replace('#', '') || b.n.toLowerCase().includes(v)),
        );
      if (file >= 0 && (g === undefined || /[./]/.test(v))) followFile(file);
      else if (g !== undefined) pickBranch(g);
      else if (small > 0) {
        finish();
        pickLine(small);
      } else {
        complain('No branch or file matches that.');
      }
      return;
    }
    const f = (t: (b: Line) => boolean) => lines.findIndex((b, k) => k && t(b)),
      k = [
        f((b) => b.pr === v || b.pr === '#' + v),
        f((b) => b.n.toLowerCase() === v),
        f((b) => b.n.toLowerCase().includes(v)),
      ].find((i) => i > 0);
    if (k) {
      finish();
      pickLine(k);
    } else {
      complain('No branch matches that.');
    }
  };
  addEventListener('keydown', (e) => {
    if (
      e.key === 'Escape' &&
      !/TEXTAREA|INPUT/.test((e.target as Element).tagName) &&
      !$('diff').open &&
      !$('ask').open
    )
      showWhole();
  });
  addEventListener('resize', resize);
}
