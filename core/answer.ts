// Answers the page's questions about one repo, whichever way they arrive.
import type { Questions } from '../src/types';
import { Refused } from './git';
import type { Repo } from './repo';

type Args = Record<string, unknown>;
type Core = Exclude<keyof Questions, 'open' | 'connect'>;
type Answerer = { [K in Core]: (repo: Repo, args: Args) => Promise<Questions[K]['answer']> };

/** The question was malformed. */
export class Unreadable extends Error {}
/** The question was fine, but there is no such thing. */
export class NotFound extends Error {}

const text = (args: Args, key: string) => {
  const v = args[key];
  if (typeof v !== 'string') throw new Unreadable('That request could not be read.');
  return v;
};
const found = <T>(answer: T | null, otherwise: string) => {
  if (answer === null) throw new NotFound(otherwise);
  return answer;
};

/** Questions that only look. */
export const reads: Pick<Answerer, 'history' | 'state' | 'more' | 'compare' | 'diff'> = {
  history: async (repo) => repo.history,
  state: (repo) => repo.state(),
  more: async (repo) => repo.more,
  compare: async (repo, a) =>
    found(await repo.compare(text(a, 'a'), text(a, 'b')), 'Those commits were not found.'),
  diff: async (repo, a) => found(await repo.diff(text(a, 'c'), text(a, 'f')), 'That change was not found.'),
};

/** Requests that change something: a note, a summary or a branch. */
export const changes: Pick<Answerer, 'note' | 'summary' | 'branch'> = {
  note: async (repo, a) => {
    const commit = text(a, 'c');
    if (!/^[0-9a-f]{7}$/.test(commit)) throw new Unreadable('That request could not be read.');
    return { notes: await repo.note(commit, text(a, 'text')) };
  },
  summary: async (repo, a) => ({ text: await repo.summary(text(a, 'name'), text(a, 'tip')) }),
  branch: async (repo, a) => ({
    done: await repo.act(text(a, 'do'), text(a, 'name'), text(a, 'tip'), text(a, 'on')),
  }),
};

/** Answers any question by its name. Undefined if there is no such question. */
export async function answer(repo: Repo, what: string, args: Args): Promise<unknown> {
  if (Object.hasOwn(reads, what)) return reads[what as keyof typeof reads](repo, args);
  if (Object.hasOwn(changes, what)) return changes[what as keyof typeof changes](repo, args);
}

/** The HTTP status that fits an error. */
export const statusOf = (e: unknown) =>
  e instanceof Unreadable ? 400 : e instanceof NotFound ? 404 : e instanceof Refused ? 409 : 500;
