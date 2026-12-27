// Merge requests and test results from GitLab. Only asks, never changes anything there.
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Host } from '../src/types';
import { type Git, Refused, RunError } from './git';

interface Server {
  host: string;
  base: string;
  path: string;
}

/** Address and project path of the server behind origin, without any saved sign-in. */
export async function serverOf(git: Git): Promise<Server | null> {
  let url: string;
  try {
    url = await git.one('remote', 'get-url', 'origin');
  } catch (e) {
    if (e instanceof RunError) return null;
    throw e;
  }
  const tidy = (p: string) => p.replace(/^\/+|\/+$/g, '').replace(/\.git$/, ''),
    ssh = url.match(/^(?:ssh:\/\/)?[\w.-]+@([\w.-]+)(?::\d+\/|[:/])(.+)$/);
  if (ssh) return { host: ssh[1], base: `https://${ssh[1]}`, path: tidy(ssh[2]) };
  if (!/^https?:\/\//.test(url) || !URL.canParse(url)) return null;
  const u = new URL(url);
  return { host: u.host, base: u.origin, path: tidy(u.pathname) };
}

function tokenFile(host: string) {
  const config = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config');
  return path.join(config, 'gitty-graph', host.replace(/[^\p{L}\p{N}_.-]/gu, '_') + '.token');
}
/** Keeps a token in a file only this user can read, and returns where. */
export async function saveToken(server: Server, token: string): Promise<string> {
  if (!/^[\w.-]{10,300}$/.test(token))
    throw new Refused('That does not look like a token. Nothing was saved.');
  const file = tokenFile(server.host);
  await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
  await writeFile(file + '.tmp', token, { mode: 0o600 });
  await rename(file + '.tmp', file);
  return file;
}

class HttpError extends Error {
  constructor(readonly code: number) {
    super(`The server answered with error ${code}.`);
  }
}
const REASONS: Record<number, string> = {
  401: 'The token was not accepted. It may have expired.',
  403: 'The token may not read this project.',
  404: 'The project was not found with this token.',
};
interface ApiMergeRequest {
  iid: number;
  title: string;
  state: string;
  draft?: boolean;
  source_branch: string;
  target_branch: string;
  author?: { name?: string } | null;
  web_url?: string;
}
interface ApiPipeline {
  sha: string;
  status: string;
  web_url?: string;
}

export class GitLab {
  data: Host = { on: false };
  /** when to ask again */ next = 0;
  constructor(private git: Git) {}

  /** Asks again when it is time to. */
  async tick() {
    if (Date.now() < this.next) return;
    const wait = (seconds: number) => (this.next = Date.now() + seconds * 1000),
      server = await serverOf(this.git);
    if (!server || server.host.includes('github.com')) {
      this.data = {};
      wait(server ? 600 : 60);
      return;
    }
    const base: Host = { on: false, host: server.host, plain: server.base.startsWith('http:') };
    let token: string;
    try {
      token = (await readFile(tokenFile(server.host), 'utf8')).trim();
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
      this.data = base;
      wait(10);
      return;
    }
    wait(60);
    try {
      this.data = { ...base, on: true, ...(await this.read(server, token)) };
    } catch (e) {
      const error =
        e instanceof HttpError ? (REASONS[e.code] ?? e.message) : 'The server could not be reached.';
      this.data = { ...base, error };
    }
  }

  private async read(server: Server, token: string): Promise<Pick<Host, 'tests' | 'mrs'>> {
    const ask = async <T>(what: string): Promise<T> => {
      const r = await fetch(`${server.base}/api/v4/projects/${encodeURIComponent(server.path)}/${what}`, {
        headers: { 'PRIVATE-TOKEN': token, 'User-Agent': 'gitty-graph' },
        redirect: 'manual', // never carry the token to another address
        signal: AbortSignal.timeout(10_000),
      });
      if (r.status !== 200) throw new HttpError(r.status);
      return (await r.json()) as T;
    };
    const link = (u?: string) => (typeof u === 'string' && u.startsWith(server.base + '/') ? u : null),
      mrs = await ask<ApiMergeRequest[]>('merge_requests?state=all&per_page=100');
    let runs: ApiPipeline[] = [];
    try {
      runs = await ask('pipelines?per_page=100&order_by=id&sort=desc');
    } catch (e) {
      // pipelines can be switched off for a project
      if (!(e instanceof HttpError && [403, 404].includes(e.code))) throw e;
    }
    const tests: NonNullable<Host['tests']> = {};
    for (const p of runs) tests[p.sha.slice(0, 7)] ??= { status: p.status, url: link(p.web_url) }; // newest run wins
    return {
      tests,
      mrs: mrs.map((m) => ({
        n: m.iid,
        title: m.title,
        state: m.state,
        draft: !!m.draft,
        src: m.source_branch,
        dst: m.target_branch,
        who: m.author?.name || '',
        url: link(m.web_url),
      })),
    };
  }
}
