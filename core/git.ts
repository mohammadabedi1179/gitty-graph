// Runs git. Nothing here goes through a shell, so names and paths can hold any character.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

/** Something the user should read as it is: not a crash, just a no. */
export class Refused extends Error {}
/** A program that ran and failed. */
export class RunError extends Error {
  constructor(
    readonly code: number | null,
    readonly stdout: string,
    readonly stderr: string,
    readonly timedOut: boolean,
  ) {
    super(timedOut ? 'Git took too long to answer.' : stderr.slice(0, 300) || `Stopped with code ${code}`);
  }
}

export interface RunOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  /** exit codes that are not a failure */ ok?: number[];
  /** milliseconds */ timeout?: number;
  input?: string;
  signal?: AbortSignal;
}

export function run(exe: string, args: string[], options: RunOptions = {}): Promise<string> {
  const { cwd, env, ok = [0], timeout = 0, input, signal } = options;
  return new Promise((resolve, reject) => {
    const out: Buffer[] = [],
      err: Buffer[] = [];
    let timedOut = false;
    const child = spawn(exe, args, { cwd, env, signal, windowsHide: true });
    const timer = timeout
      ? setTimeout(() => {
          timedOut = true;
          child.kill();
        }, timeout)
      : undefined;
    child.stdout.on('data', (d) => out.push(d));
    child.stderr.on('data', (d) => err.push(d));
    child.stdin.on('error', () => {}); // it may stop before reading everything
    child.stdin.end(input);
    child.on('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      const text = Buffer.concat(out).toString();
      if (!timedOut && code !== null && ok.includes(code)) resolve(text);
      else reject(new RunError(code, text, Buffer.concat(err).toString(), timedOut));
    });
  });
}

/** Git in one repo, set up so that looking never writes, asks for a password or downloads. */
export class Git {
  readonly env: NodeJS.ProcessEnv;
  constructor(
    readonly repo: string,
    readonly signal?: AbortSignal,
    readonly exe = 'git',
  ) {
    this.env = { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', GIT_NO_LAZY_FETCH: '1' };
  }
  run(args: string[], options: RunOptions = {}): Promise<string> {
    return run(this.exe, ['-C', this.repo, ...args], {
      env: this.env,
      timeout: 60_000,
      signal: this.signal,
      ...options,
    });
  }
  /** The output without the spaces and line ends around it. */
  async one(...args: string[]): Promise<string> {
    return (await this.run(args)).trim();
  }
  async lines(...args: string[]): Promise<string[]> {
    return linesOf(await this.run(args));
  }
  /** For reading whole histories, which can take minutes in a huge repo. */
  long(...args: string[]): Promise<string> {
    return this.run(args, { timeout: 0 });
  }
  /** Feeds one git command into another: `git first | git second`. */
  pipe(first: string[], second: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
      const start = (args: string[]) =>
        spawn(this.exe, ['-C', this.repo, ...args], {
          env: this.env,
          signal: this.signal,
          windowsHide: true,
          stdio: ['pipe', 'pipe', 'ignore'],
        });
      const a = start(first),
        b = start(second),
        out: Buffer[] = [];
      let left = 2;
      const done = (code: number | null) => {
        if (code !== 0) {
          a.kill();
          b.kill();
          reject(new RunError(code, '', `git ${first[0]} | git ${second[0]} failed`, false));
        } else if (!--left) resolve(Buffer.concat(out).toString());
      };
      a.stdin.end();
      b.stdin.on('error', () => {});
      a.stdout.pipe(b.stdin);
      b.stdout.on('data', (d) => out.push(d));
      for (const p of [a, b]) p.on('error', reject).on('close', done);
    });
  }

  /** Every branch on this computer, with its last commit. */
  async heads(): Promise<Map<string, string>> {
    const rows = await this.lines('for-each-ref', 'refs/heads', '--format=%(objectname) %(refname:short)');
    return new Map(rows.map((l) => splitOnce(l, ' ')).map(([hash, name]) => [name, hash]));
  }
  /** Branches that are checked out, here or in another worktree. */
  async busy(): Promise<Set<string>> {
    const at = 'branch refs/heads/',
      rows = await this.lines('worktree', 'list', '--porcelain');
    return new Set(rows.filter((l) => l.startsWith(at)).map((l) => l.slice(at.length)));
  }
  /** Branches whose every commit is already in `main`. */
  async mergedInto(main: string): Promise<Set<string>> {
    return new Set(
      await this.lines(
        'for-each-ref',
        'refs/heads',
        '--merged',
        `refs/heads/${main}`,
        '--format=%(refname:short)',
      ),
    );
  }
  /** True for partial clones, where reading every file would make git download everything. */
  async isPartial(): Promise<boolean> {
    return !!(
      await this.run(['config', '--get-regexp', String.raw`remote\..*\.promisor`], { ok: [0, 1] })
    ).trim();
  }
}

/** The usual names for a main branch. These are never offered for deletion. */
export const KEEP = ['main', 'master', 'develop', 'dev'];
export const linesOf = (text: string) => text.split('\n').filter(Boolean);
/** Splits at the first separator only. */
export function splitOnce(text: string, by: string): [string, string] {
  const i = text.indexOf(by);
  return i < 0 ? [text, ''] : [text.slice(0, i), text.slice(i + by.length)];
}
/** The first `n` letters, without cutting an emoji in half. */
export const clip = (text: string, n: number) => (text.length <= n ? text : [...text].slice(0, n).join(''));

/** Runs `work` on every item, a few at a time, and keeps the order. */
export async function inTurns<T, R>(items: T[], atOnce: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await work(items[i]);
    }
  };
  await Promise.all(Array.from({ length: atOnce }, worker));
  return out;
}

/** Lets one task run at a time. */
export function queue() {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(task: () => Promise<T>): Promise<T> => {
    const mine = last.then(task, task);
    last = mine.catch(() => {});
    return mine;
  };
}

/** Finds a program the way a terminal would. */
export function which(name: string): string | null {
  const file = process.platform === 'win32' ? name + '.exe' : name;
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
    if (dir && existsSync(path.join(dir, file))) return path.join(dir, file);
  }
  return null;
}
