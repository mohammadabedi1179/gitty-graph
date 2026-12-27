// What is selected, lit and playing right now.
import { gpu } from './gpu';
import {
  commits,
  fileCommits,
  homeOf,
  idsOfBranch,
  isFolded,
  lines,
  longHistory,
  nest,
  podMode,
  repo,
} from './history';
import { stories } from './stories';
import type { Lens, Marks } from './types';
import { $, reducedMotion } from './util';

export function clearInfo() {
  view.commit = view.file = view.line = -1;
  view.clash = view.marks = view.link = null;
}

interface View {
  lens: Lens;
  /** first point of a comparison, while waiting for the second */ cmp: number | null;
  /** commit under the pointer */ hoverC: number;
  commit: number;
  file: number;
  /** a small branch that is shown on its own */ line: number;
  /** two branches that clash, or the finished ones */ clash: number[] | null;
  /** files in conflict; -1 when not showing a clash */ clashN: number;
  marks: Marks | null;
  /** the two compared commits */ link: [number, number] | null;
  /** how far history has grown, 0 to 1 */ now: number;
  play: boolean;
  /** seconds a full regrow takes */ rate: number;
  t: number;
  any: number;
  anyGoal: number;
  /** threads that are lit; null means all */ set: number[] | null;
  pick: number;
  hover: number;
  person: number;
  moment: number;
  paper: number;
  paperGoal: number;
  form: string | null;
}
export const view: View = {
  lens: 'branch',
  cmp: null,
  hoverC: -1,
  commit: -1,
  file: -1,
  line: -1,
  clash: null,
  clashN: -1,
  marks: null,
  link: null,
  rate: 24,
  now: reducedMotion ? 1 : 0,
  play: !reducedMotion,
  t: 0,
  any: 0,
  anyGoal: 0,
  set: null,
  pick: -1,
  hover: -1,
  person: -1,
  moment: -1,
  paper: 0,
  paperGoal: 0,
  form: null,
};

function setLight(list: number[] | null, level: number = 255) {
  // null = everything
  view.set = list;
  view.anyGoal = list ? 1 : 0;
  if (list) {
    gpu.goal.fill(0);
    list.forEach((k) => (gpu.goal[k] = level));
  }
}

export function relight() {
  if (podMode) {
    if (view.marks) return setLight([...new Set(view.marks.list.map((i) => commits[i].id))], 75);
    if (view.file >= 0) return setLight([...new Set(fileCommits(view.file).map((i) => commits[i].id))], 75);
    if (view.line > 0) return setLight([view.line]);
    if (view.clash) return setLight(view.clash.flatMap(idsOfBranch));
    if (view.hover > 0)
      return setLight(isFolded(view.hover) ? [view.hover] : idsOfBranch(homeOf[view.hover]));
    if (view.pick >= 0) return setLight(idsOfBranch(view.pick));
    const m = view.moment >= 0 ? (stories[view.moment].b ?? null) : null;
    return setLight(
      m && view.form && view.form !== 'aurora'
        ? [...new Set(m.map((k) => homeOf[k]))].flatMap(idsOfBranch)
        : m,
    );
  }
  if (view.hover > 0 && view.hover !== view.pick) return setLight([view.hover]);
  if (view.pick > 0) {
    const kin = [view.pick];
    const down = (k: number) =>
      nest[k].forEach((c) => {
        kin.push(c);
        down(c);
      });
    down(view.pick);
    return setLight(kin);
  }
  const lit = view.moment >= 0 && stories[view.moment].b;
  if (lit) return setLight(lit);
  if (view.person >= 0)
    return setLight(
      lines.map((_, k) => k).filter((k) => k && lines[k].c.some((c) => commits[c].a === view.person)),
    );
  setLight(null);
}

export const finish = () => {
  view.now = 1;
  view.play = false;
  syncBar();
};

export function syncBar() {
  $('play').textContent = view.play ? 'Pause' : view.now >= 1 ? 'Regrow' : 'Grow';
  $('time').value = String(view.now);
  $('year').textContent = podMode
    ? new Date(repo.T(view.now) * 1000).toLocaleDateString('en-US', {
        month: 'short',
        ...(longHistory() ? { year: 'numeric' } : { day: 'numeric' }),
      })
    : String(new Date(repo.T(view.now) * 1000).getUTCFullYear());
}
