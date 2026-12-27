import type { Commit } from './types';

// Small helpers for text, numbers and the page.
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

export const smoothstep = (a: number, b: number, v: number) => {
  const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const fileSize = (n: number) =>
  n > 1e9
    ? (n / 1e9).toFixed(1) + ' GB'
    : n > 1e6
      ? Math.round(n / 1e6) + ' MB'
      : Math.max(1, Math.round(n / 1e3)) + ' KB';

export const percent = (a: number, b: number) =>
  a && a / b < 0.01 ? 'under 1%' : Math.round((a / b) * 100) + '%';

export async function postJson<Answer>(path: string, body: object): Promise<Answer> {
  const r = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    j = await r.json();
  if (!r.ok) throw Error(j.error);
  return j;
}

export const plusMinus = (a: number, d: number) =>
  `<span class="pm"><i>+${number(a)}</i> <u>−${number(d)}</u></span>`;

export const sizeText = (c: Commit) => (c.lines ? `${plusMinus(c.add, c.del)}, ` : '');

export const fileName = (p: string): string => p.slice(p.lastIndexOf('/') + 1);

export const folderOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');

export const generatedFile =
  /(\.(lock|tsbuildinfo|png|jpe?g|pdf|svg|zip|ico|map|sum|csv)|lock\.(json|yaml)|\.min\.\w+)$/i;

/** The elements in index.html, by id. */
interface PageElements {
  gl: HTMLCanvasElement;
  ov: HTMLCanvasElement;
  time: HTMLInputElement;
  q: HTMLInputElement;
  note: HTMLTextAreaElement;
  play: HTMLButtonElement;
  paper: HTMLButtonElement;
  now: HTMLButtonElement;
  since: HTMLButtonElement;
  dfollow: HTMLButtonElement;
  dclose: HTMLButtonElement;
  ano: HTMLButtonElement;
  ayes: HTMLButtonElement;
  diff: HTMLDialogElement;
  ask: HTMLDialogElement;
}
type PlainId =
  | 'atext'
  | 'atitle'
  | 'card'
  | 'dbody'
  | 'dsub'
  | 'dtitle'
  | 'forms'
  | 'lens'
  | 'moments'
  | 'msg'
  | 'name'
  | 'names'
  | 'people'
  | 'slot'
  | 'slotlist'
  | 'sub'
  | 'toast'
  | 'year';
export function $<K extends keyof PageElements>(id: K): PageElements[K];
export function $(id: PlainId): HTMLElement;
export function $(id: string): HTMLElement {
  return document.getElementById(id)!;
}
/** The button that was clicked, if any. */
export const buttonOf = (e: Event) => (e.target as Element).closest('button');
/** The last item of a list that is known not to be empty. */
export const last = <T>(list: T[]): T => list[list.length - 1];
/** Marks which buttons in a group are on, for the eye and for screen readers. */
export const press = (group: string, isOn: (button: HTMLButtonElement, index: number) => boolean) =>
  document
    .querySelectorAll<HTMLButtonElement>(`${group} button`)
    .forEach((b, i) => b.setAttribute('aria-pressed', String(isOn(b, i))));
export const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e));

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const escapeHtml = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => entities[c]);

export const number = (n: number) => n.toLocaleString('en-US');

export const plural = (n: number, w: string) =>
  `${number(n)} ${n === 1 ? w : w.endsWith('ch') ? w + 'es' : w + 's'}`;

export const month = (t: number) =>
  new Date(t * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'long' });

export const day = (t: number) =>
  new Date(t * 1000).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

export const span = (s: number) => {
  const d = s / 86400;
  return d < 1
    ? 'less than a day'
    : d < 60
      ? plural(Math.round(d), 'day')
      : d < 700
        ? plural(Math.round(d / 30.4), 'month')
        : (d / 365).toFixed(1).replace('.0', '') + ' years';
};
