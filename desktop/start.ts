// The start screen: pick a repo, or one you opened before.
import type { Desktop } from '../src/host';

declare const gittyGraph: Desktop;
const by = (id: string) => document.getElementById(id)!;

async function ask(what: string, args: object = {}) {
  by('problem').textContent = '';
  const reply = await gittyGraph.ask(what, args);
  if ('error' in reply) by('problem').textContent = reply.error;
  else return reply.answer;
}

by('choose').onclick = () => void ask('choose');
void ask('recent').then((folders) => {
  for (const folder of folders as string[]) {
    const row = document.createElement('button'),
      where = document.createElement('small');
    row.textContent = folder.split(/[\\/]/).pop()!;
    where.textContent = folder;
    row.append(where);
    row.onclick = () => void ask('reopen', { folder });
    by('recent').append(row);
  }
  by('before').hidden = !by('recent').children.length;
});
