// Merge requests and test results.
import { clearSelection, commitRow, showCard } from './card';
import { byHash } from '../history';
import { inVsCode } from '../host';
import { live, needLive } from '../live';
import { escapeHtml, number, plural } from '../util';
import { view } from '../view';
import type { MergeRequest } from '../types';

const testStates: Record<string, [label: string, mood: string]> = {
  success: ['Tests passed', 'good'],
  failed: ['Tests failed', 'bad'],
  running: ['Tests are running', ''],
  pending: ['Tests are waiting', ''],
  canceled: ['Tests were canceled', ''],
  skipped: ['Tests were skipped', ''],
};

const requestStates: Record<string, string> = {
  opened: 'Open',
  merged: 'Merged',
  closed: 'Closed',
  locked: 'Locked',
};

const outLink = (url: string | null, t: string) =>
  url
    ? `<a class="act" style="margin:0" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${t}</a>`
    : t;

export function testNote(h: string) {
  const t = live?.host?.tests?.[h];
  return t
    ? `<p>${outLink(t.url, `${t.status === 'success' ? '✓ ' : t.status === 'failed' ? '✕ ' : ''}${escapeHtml(testStates[t.status]?.[0] || 'Tests: ' + t.status)}`)}</p>`
    : '';
}

const requestRow = (m: MergeRequest) =>
  `<li>${outLink(m.url, `!${+m.n} ${escapeHtml(m.title)}`)}<span>${m.draft && m.state === 'opened' ? 'Draft' : escapeHtml(requestStates[m.state] || m.state)}, ${escapeHtml(m.src)} into ${escapeHtml(m.dst)}${m.who ? `, by ${escapeHtml(m.who)}` : ''}</span></li>`;

export function showHost() {
  const state = needLive();
  clearSelection();
  const h = state.host;
  if (!h.on)
    return showCard(
      `<h2 style="font-size:27px">Connect GitLab</h2>${h.error ? `<p><strong>${escapeHtml(h.error)}</strong></p>` : ''}<p>Merge requests and test results state on ${escapeHtml(h.host)}. To show them here:</p><p>1. In GitLab, open your profile settings and make an access token with only the <strong>read_api</strong> permission.</p>${
        inVsCode
          ? '<p>2. <button class="act" type="button" data-connect style="margin:0">Paste the token</button> in the box VS Code opens.</p>'
          : `<p>2. In a terminal, in this app's folder, run this and paste the token there:</p><p><code>node serve.js --gitlab-token ${escapeHtml(state.path)}</code></p>`
      }<p>It is saved in a file only you can read, and sent only to ${escapeHtml(h.host)}.${h.plain ? ' That address has no encryption, so use this on a network you trust.' : ''}</p>`,
    );
  const t = Object.entries(h.tests ?? {}),
    bad = t
      .filter((x) => x[1].status === 'failed')
      .map((x) => byHash.get(x[0]))
      .filter((i) => i !== undefined),
    open = (h.mrs ?? []).filter((m) => m.state === 'opened'),
    rest = (h.mrs ?? []).filter((m) => m.state !== 'opened');
  view.marks = { list: t.map((x) => byHash.get(x[0])).filter((i) => i !== undefined), rgb: [0.8, 0.8, 0.8] };
  showCard(
    `<h2 style="font-size:27px">Merge requests</h2><p>${open.length ? `${number(open.length)} open.` : 'None are open.'} ${t.length ? `Tests ran on ${plural(t.length, 'commit')}.` : 'No test runs were found in GitLab.'}</p><ol>${open.map(requestRow).join('')}${rest.slice(0, 30).map(requestRow).join('')}</ol>${bad.length ? `<p>Tests failed on:</p><ol>${bad.map((i) => commitRow(i)).join('')}</ol>` : ''}`,
  );
}

export function hostNote(n: string) {
  const l = (live?.host?.mrs || []).filter((m) => m.src === n);
  return l.length ? `<ol>${l.map(requestRow).join('')}</ol>` : '';
}
