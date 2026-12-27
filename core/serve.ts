// Shows one local repo in the browser.
// Looking never writes to the repo. Only the branch buttons change it (see branches.ts), each after you confirm.
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { Writable } from 'node:stream';
import tls from 'node:tls';
import { fileURLToPath } from 'node:url';
import { changes, reads, statusOf, Unreadable } from './answer';
import { Git, Refused } from './git';
import { saveToken, serverOf } from './gitlab';
import { Repo } from './repo';

const USAGE = 'Usage: node serve.js [--gitlab-token] /path/to/repo [port]';
const HERE = path.dirname(fileURLToPath(import.meta.url));
/** The only files the page may load. Notes, summaries and everything else stay out of reach. */
const FILES: Record<string, [file: string, type: string]> = {
  '/': ['index.html', 'text/html'],
  '/index.html': ['index.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/flask.json': ['flask.json', 'application/json'],
};

function server(repo: Repo, port: number) {
  const names = [`localhost:${port}`, `127.0.0.1:${port}`];
  const send = (res: http.ServerResponse, code: number, type: string, body: string | Buffer) => {
    res.writeHead(code, {
      'Content-Type': `${type}; charset=utf-8`,
      'Content-Length': Buffer.byteLength(body),
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(body);
  };
  const reply = (res: http.ServerResponse, body: unknown, code = 200) =>
    send(res, code, 'application/json', JSON.stringify(body));

  /** The question in a path like /api/state, if it is one of ours. */
  const pick = <T extends object>(from: T, url: URL): T[keyof T] | undefined => {
    const what = url.pathname === '/history.json' ? 'history' : url.pathname.replace(/^\/api\//, '');
    return Object.hasOwn(from, what) ? from[what as keyof T] : undefined;
  };

  async function get(res: http.ServerResponse, url: URL) {
    const read = pick(reads, url);
    if (read) return reply(res, await read(repo, Object.fromEntries(url.searchParams)));
    const file = Object.hasOwn(FILES, url.pathname) && FILES[url.pathname];
    if (!file) return send(res, 404, 'text/plain', 'Not found');
    send(res, 200, file[1], await readFile(path.join(HERE, file[0])));
  }

  async function post(req: http.IncomingMessage, res: http.ServerResponse, url: URL) {
    const size = Number(req.headers['content-length'] ?? 0);
    if (!(size > 0 && size < 20_000)) return reply(res, { error: 'That is too long.' }, 413);
    const change = pick(changes, url);
    if (!change) return send(res, 404, 'text/plain', 'Not found');
    const parts: Buffer[] = [];
    for await (const part of req) parts.push(part);
    let args: unknown;
    try {
      args = JSON.parse(Buffer.concat(parts).toString());
    } catch {
      args = null;
    }
    if (typeof args !== 'object' || !args) throw new Unreadable('That request could not be read.');
    reply(res, await change(repo, args as Record<string, unknown>));
  }

  return http.createServer(async (req, res) => {
    const host = req.headers.host ?? '';
    // Refusing other host names stops websites from reaching this server through your browser.
    const known = names.includes(host),
      // Only this page may ask for changes: same host, same origin, JSON.
      ours = req.headers.origin === `http://${host}` && req.headers['content-type'] === 'application/json';
    if (!known || (req.method !== 'GET' && !(req.method === 'POST' && ours)))
      return send(res, 403, 'text/plain', 'Not allowed');
    try {
      const url = new URL(req.url ?? '/', `http://${host}`);
      await (req.method === 'GET' ? get(res, url) : post(req, res, url));
    } catch (e) {
      if (res.headersSent || res.destroyed) return;
      reply(res, { error: e instanceof Error ? e.message : String(e) }, statusOf(e));
    }
  });
}

/** Asks for a line of text without showing it. */
async function askHidden(question: string) {
  process.stdout.write(question);
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() }),
    rl = readline.createInterface({ input: process.stdin, output: silent, terminal: process.stdin.isTTY });
  const answer = await rl.question('');
  rl.close();
  console.log();
  return answer.trim();
}

async function connect(git: Git) {
  const at = await serverOf(git);
  if (!at) throw new Refused('This repo has no remote server to connect to.');
  const file = await saveToken(
    at,
    await askHidden(`Read-only token for ${at.base} (hidden while you type): `),
  );
  console.log(`Saved in ${file}, readable only by you. The page connects within a minute.`);
}

async function start() {
  const args = process.argv.slice(2).filter((a) => a !== '--gitlab-token'),
    [where, port = '5698'] = args;
  if (!where || !/^\d+$/.test(port)) throw new Refused(USAGE);
  const folder = path.resolve(where.replace(/^~(?=$|[\\/])/, os.homedir()));
  if (args.length < process.argv.length - 2) return connect(new Git(folder));
  // Trust the certificates this computer trusts, for GitLab servers inside a company.
  tls.setDefaultCACertificates?.([...tls.getCACertificates('default'), ...tls.getCACertificates('system')]);
  const repo = new Repo(folder, HERE);
  await repo.open();
  const app = server(repo, +port);
  app.on('error', (e: NodeJS.ErrnoException) => {
    console.error(
      e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Try another: ${USAGE}` : e.message,
    );
    process.exit(1);
  });
  app.listen(+port, '127.0.0.1', () => console.log(`${repo.history.repo} on http://localhost:${port}`));
}

start().catch((e) => {
  const missing = e?.code === 'ENOENT' && e?.syscall?.startsWith('spawn');
  console.error(
    missing ? 'Git was not found. Install it from https://git-scm.com and try again.' : e.message,
  );
  process.exit(1);
});
