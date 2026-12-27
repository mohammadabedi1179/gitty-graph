// Where the page runs: in a browser with the local server, in a VS Code tab, or in the desktop app.
import type { Questions } from './types';

interface VsCode {
  postMessage(message: unknown): void;
  setState(state: unknown): void;
}
/** What desktop/preload.ts puts on the page. */
export interface Desktop {
  ask(what: string, args: object): Promise<{ answer: unknown } | { error: string }>;
}
declare const acquireVsCodeApi: (() => VsCode) | undefined;
declare global {
  interface Window {
    gittyGraph?: Desktop;
  }
}

const vscode = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : null;
export const inVsCode = vscode !== null;
const desktop = window.gittyGraph;
export const inDesktop = desktop !== undefined;

const waiting = new Map<number, { resolve(answer: never): void; reject(e: Error): void }>();
let asked = 0;

if (vscode) {
  // Lets VS Code open the same repo again after a restart.
  vscode.setState({ repo: document.documentElement.dataset.repo });
  addEventListener('message', ({ data }) => {
    const mine = waiting.get(data?.id);
    if (!mine) return;
    waiting.delete(data.id);
    data.error === undefined ? mine.resolve(data.answer as never) : mine.reject(Error(data.error));
  });
}

const CHANGES = ['note', 'summary', 'branch'];

/** Asks the repo something, or tells it to change. Fails with a message people can read. */
export async function ask<K extends keyof Questions>(
  what: K,
  args: Questions[K]['args'],
): Promise<Questions[K]['answer']> {
  if (vscode)
    return new Promise((resolve, reject) => {
      waiting.set(++asked, { resolve, reject });
      vscode.postMessage({ id: asked, what, args });
    });
  if (desktop) {
    const reply = await desktop.ask(what, args);
    if ('error' in reply) throw Error(reply.error);
    return reply.answer as Questions[K]['answer'];
  }
  const url = what === 'history' ? 'history.json' : `/api/${what}`,
    r = CHANGES.includes(what)
      ? await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(args),
        })
      : await fetch(`${url}?${new URLSearchParams(args)}`, { cache: 'no-cache' }),
    answer = await r.json();
  if (!r.ok) throw Error(answer.error);
  return answer;
}

/** Calls back with true for a light VS Code theme, now and whenever the theme changes. */
export function onTheme(use: (light: boolean) => void) {
  if (!vscode) return;
  const body = document.body,
    isLight = () => /\bvscode-(light|high-contrast-light)\b/.test(body.className);
  let was = isLight();
  if (was) use(true);
  new MutationObserver(() => {
    if (isLight() !== was) use((was = !was));
  }).observe(body, { attributes: true, attributeFilter: ['class'] });
}
