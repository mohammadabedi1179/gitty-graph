// The window that shows changed lines.
import { followFile } from './file';
import { messageOf, $, fileName } from '../util';

export async function showDiff(c: string, path: string, f?: number) {
  const d = $('diff');
  $('dtitle').textContent = fileName(path.replace(/\/$/, ''));
  $('dsub').textContent = `${path}${c === 'work' ? ', not committed yet' : `, in ${c}`}`;
  $('dbody').textContent = 'Loading…';
  $('dfollow').hidden = f === undefined || f < 0;
  $('dfollow').onclick = () => {
    d.close();
    if (f !== undefined) followFile(f);
  };
  d.showModal();
  try {
    const r = await fetch(`/api/diff?c=${encodeURIComponent(c)}&f=${encodeURIComponent(path)}`),
      j = await r.json();
    if (!r.ok) throw Error(j.error);
    const all: string[] = j.diff.split('\n'),
      start = all.findIndex((l) => l.startsWith('@@')),
      lines = start > 0 ? all.slice(start) : all.filter((l) => !/^(index|diff|---|\+\+\+) /.test(l)),
      box = document.createDocumentFragment();
    for (const l of lines.slice(0, 4000)) {
      const s = document.createElement('span');
      s.textContent = l || ' ';
      s.className = l[0] === '+' ? 'a' : l[0] === '-' ? 'd' : l[0] === '@' ? 'h' : '';
      box.append(s);
    }
    if (j.cut || lines.length > 4000) {
      const s = document.createElement('span');
      s.className = 'h';
      s.textContent = 'The rest is too long to show here.';
      box.append(s);
    }
    $('dbody').replaceChildren(box);
    if (!j.diff.trim()) $('dbody').textContent = 'No text changes to show.';
    $('dbody').scrollTop = 0;
  } catch (e) {
    $('dbody').textContent =
      `Could not load this change. Start the page with serve.js to read diffs. ${messageOf(e)}`;
  }
}
