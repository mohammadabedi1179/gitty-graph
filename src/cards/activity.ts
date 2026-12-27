// When the work happened.
import { clearSelection, commitRow, showCard } from './card';
import { commits } from '../history';
import { $, last, plural } from '../util';
import { relight, view } from '../view';

const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

let heatSlots: { list: number[]; label: string }[] = [];

export function activity() {
  const days = new Map<string, number[]>(),
    hours = Array.from({ length: 7 }, () => Array.from({ length: 24 }, (): number[] => []));
  commits.forEach((c, i) => {
    const d = new Date(c.t * 1000),
      k = dayKey(d);
    days.has(k) ? days.get(k)!.push(i) : days.set(k, [i]);
    hours[d.getDay()][d.getHours()].push(i);
  });
  const ks = [...days.keys()].sort(),
    nx = (k: string, n: number) => {
      const [y, m, d] = k.split('-').map(Number);
      return dayKey(new Date(y, m - 1, d + n));
    };
  let best: [days: number, end: string] = [0, ''],
    run = 0;
  ks.forEach((k, i) => {
    run = i && nx(ks[i - 1], 1) === k ? run + 1 : 1;
    if (run > best[0]) best = [run, k];
  });
  const today = dayKey(new Date()),
    latest = last(ks);
  return {
    days,
    hours,
    ks,
    nx,
    best,
    now: latest === today || nx(latest, 1) === today ? run : 0,
    top: ks.reduce((a, b) => (days.get(b)!.length > days.get(a)!.length ? b : a)),
  };
}

function weekStart() {
  try {
    // Newer than the type library: some browsers have a method, others a property.
    const l = new Intl.Locale(navigator.language) as Intl.Locale & {
      getWeekInfo?(): { firstDay: number };
      weekInfo: { firstDay: number };
    };
    return (l.getWeekInfo?.() || l.weekInfo).firstDay % 7;
  } catch {
    return 1;
  }
}

const niceDay = (k: string) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const hourName = (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function showActivity() {
  clearSelection();
  const a = activity(),
    ws = weekStart(),
    order = [0, 1, 2, 3, 4, 5, 6].map((i) => (i + ws) % 7);
  heatSlots = [];
  const cell = (list: number[], max: number, label: string, x: number, y: number, s: number) => {
    if (!list.length)
      return `<rect x="${x}" y="${y}" width="${s - 2}" height="${s - 2}" rx="2" class="none"/>`;
    heatSlots.push({ list, label });
    return `<rect x="${x}" y="${y}" width="${s - 2}" height="${s - 2}" rx="2" class="on" style="fill-opacity:${(0.28 + 0.72 * Math.sqrt(list.length / max)).toFixed(2)}" tabindex="0" role="button" data-slot="${heatSlots.length - 1}" aria-label="${label}, ${plural(list.length, 'commit')}"/>`;
  };
  let k = a.ks[0];
  {
    const [y, m, d] = k.split('-').map(Number);
    k = a.nx(k, -((new Date(y, m - 1, d).getDay() - ws + 7) % 7));
  }
  const all = [];
  while (k <= last(a.ks)) {
    all.push(k);
    k = a.nx(k, 1);
  }
  const shown = all.slice(-Math.min(all.length, 52 * 7 + (all.length % 7 || 7))),
    weeks = Math.ceil(shown.length / 7),
    s = Math.min(12, 236 / weeks),
    dm = a.days.get(a.top)!.length;
  const cal = shown
      .map((d, i) =>
        cell(a.days.get(d) || [], dm, niceDay(d), 26 + Math.floor(i / 7) * s, 14 + (i % 7) * s, s),
      )
      .join(''),
    months = shown
      .map((d, i): [string, number] => [d, i])
      .filter(([d]) => d.endsWith('-01'))
      .map(([d, i]) => `<text x="${26 + Math.floor(i / 7) * s}" y="9">${niceDay(d).split(' ')[1]}</text>`)
      .join('');
  const hm = Math.max(...a.hours.flat().map((l) => l.length)),
    q = 9.8,
    hrs = order
      .map((w, r) =>
        a.hours[w]
          .map((l, h) => cell(l, hm, `${weekdays[w]} ${hourName(h)}`, 26 + h * q, 14 + r * q, q))
          .join(''),
      )
      .join(''),
    names = (z: number) =>
      order
        .map((w, r) => (r % 2 ? '' : `<text x="0" y="${14 + r * z + z * 0.75}">${weekdays[w]}</text>`))
        .join('');
  showCard(`<h2 style="font-size:27px">When the work happened</h2><p>${a.best[0] > 1 ? `The longest streak was <strong>${plural(a.best[0], 'day')}</strong>, ending ${niceDay(a.best[1])}.` : 'No two days in a row yet.'}${a.now > 1 ? ` You are on day ${a.now} of one now.` : ''} The busiest day was ${niceDay(a.top)}, with ${plural(a.days.get(a.top)!.length, 'commit')}.</p>
   <div id="heat"><p>By day</p><svg viewBox="0 0 264 ${16 + 7 * s}" role="group" aria-label="Commits by day">${months}${names(s)}${cal}</svg><p>By hour, in your time zone</p><svg viewBox="0 0 264 ${16 + 7 * q}" role="group" aria-label="Commits by weekday and hour">${[0, 6, 12, 18].map((h) => `<text x="${26 + h * q}" y="9">${hourName(h)}</text>`).join('')}${names(q)}${hrs}</svg><p id="slot" aria-live="polite">Stronger squares had more commits. Click one to light them up.</p></div><ol id="slotlist"></ol>`);
}

export function slotInfo(e: Event) {
  const r = (e.target as Element).closest<SVGElement>('[data-slot]');
  if (!r || !$('slot')) return;
  const s = heatSlots[+r.dataset.slot!];
  $('slot').textContent = `${s.label}: ${plural(s.list.length, 'commit')}`;
  if (
    e.type === 'click' ||
    (e instanceof KeyboardEvent && e.type === 'keydown' && (e.key === 'Enter' || e.key === ' '))
  ) {
    e.preventDefault();
    view.marks = { list: s.list, rgb: [1, 0.8, 0.42] };
    $('slotlist').innerHTML = s.list
      .slice(0, 30)
      .map((i) => commitRow(i))
      .join('');
    relight();
  }
}
