// One open repo: everything the page can ask for, whoever is asking (a browser, VS Code or a desktop app).
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { lstat, mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Comparison, Facts, Live, RawHistory } from '../src/types';
import { Branches } from './branches';
import { dig, forecast } from './facts';
import { Git, queue, Refused, RunError } from './git';
import { GitLab } from './gitlab';
import { buildHistory, byCount, mainBranch } from './history';
import { hasClaude, summarize } from './summary';

const HASH = /^[0-9a-f]{7,40}$/;
type Kind = 'notes' | 'summaries';

export class Repo {
  history!: RawHistory;
  more: Facts | Record<string, never> = {};
  private health: Partial<Live['health']> = {};
  private version = 0;
  private seen = '';
  private cached: { at: number; state: Promise<Live> } | null = null;
  private stopper = new AbortController();
  private timer: NodeJS.Timeout | undefined;
  private inLine = queue();
  private digging = false;
  private git: Git;
  private branches!: Branches;
  private host: GitLab;

  /** `store` is the folder that keeps notes and summaries. */
  constructor(
    readonly path: string,
    private store: string,
    private log: (text: string) => void = console.error,
    exe = 'git',
  ) {
    this.git = new Git(path, this.stopper.signal, exe);
    this.host = new GitLab(this.git);
  }

  /** Reads the repo once, then keeps up with it until `close`. */
  async open() {
    const main = await mainBranch(this.git); // the line the picture is drawn along
    this.branches = new Branches(this.git, main);
    await this.refresh(main);
    const watch = async () => {
      try {
        await this.host.tick();
        await this.refresh(main);
        void this.digDeeper(main);
      } catch (e) {
        this.complain('refresh', e);
      }
      if (!this.stopper.signal.aborted) this.timer = setTimeout(watch, 3000);
    };
    void watch();
  }
  /** Asks GitLab again right away, for example after a new token was saved. */
  recheckHost() {
    this.host.next = 0;
    this.cached = null;
  }
  close() {
    this.stopper.abort();
    clearTimeout(this.timer);
  }
  private complain(what: string, e: unknown) {
    if (!this.stopper.signal.aborted) this.log(`${what} failed: ${e instanceof Error ? e.message : e}`);
  }

  /** Changes whenever a branch moves or HEAD does. */
  private async signature() {
    const file = path.join(await this.git.one('rev-parse', '--absolute-git-dir'), 'logs', 'HEAD'),
      size = existsSync(file) ? (await stat(file)).size : 0;
    const refs = await this.git.run(['for-each-ref', '--format=%(objectname) %(refname)']);
    return refs + (await this.git.one('rev-parse', 'HEAD')) + size;
  }
  private async refresh(main: string) {
    const now = await this.signature();
    if (now === this.seen) return;
    const history = await buildHistory(this.git, main);
    let health: Partial<Live['health']> = {};
    try {
      health = await forecast(this.git, main, history);
    } catch (e) {
      this.complain('forecast', e);
    }
    Object.assign(this, { history, health, seen: now, version: this.version + 1, cached: null });
  }
  /** Runs beside the watching, because it can take a while in a big repo. */
  private async digDeeper(main: string) {
    if (this.digging || this.more.version === this.version || this.dugFor === this.version) return;
    this.digging = true;
    const version = this.version;
    try {
      this.more = await dig(this.git, main, version);
      this.dugFor = version;
      this.cached = null;
    } catch (e) {
      this.complain('digging', e);
    } finally {
      this.digging = false;
    }
  }
  private dugFor = 0;

  /** The repo right now. Answers are shared for two seconds, so many open pages cost no more than one. */
  state(): Promise<Live> {
    if (!this.cached || Date.now() - this.cached.at > 2000) {
      const mine = { at: Date.now(), state: this.readState() };
      this.cached = mine;
      mine.state.catch(() => {
        if (this.cached === mine) this.cached = null;
      });
    }
    return this.cached.state;
  }
  private async readState(): Promise<Live> {
    const { git, history, health, version, more } = this,
      short = (l: string[]) => l.map((h) => h.slice(0, 7));
    const [status, stashes, remotes, heads, head, branch, summaries, notes] = await Promise.all([
      git.run(['status', '--porcelain=v1', '-z', '--no-renames']),
      git.lines('stash', 'list', '--format=%P%x1f%gs'),
      git.one('remote'),
      git.heads(),
      git.one('rev-parse', 'HEAD'),
      git.one('rev-parse', '--abbrev-ref', 'HEAD'),
      this.load('summaries'),
      this.load('notes'),
    ]);
    const rows = status.split('\0').filter(Boolean).slice(0, 2000);
    return {
      repo: history.repo,
      version,
      branch,
      head: head.slice(0, 7),
      dirty: rows.map((r) => [r.slice(0, 2), r.slice(3)]),
      unpushed: remotes ? short(await git.lines('rev-list', '--branches', '--not', '--remotes')) : [],
      remote: !!remotes,
      stashes: stashes.map((l) => {
        const [parents, message] = l.split('\x1f');
        return [parents.slice(0, 7), message];
      }),
      health: { ...health, safe: (health.safe ?? []).filter((n) => heads.has(n)) },
      heads: Object.fromEntries([...heads].map(([n, h]) => [n, h.slice(0, 7)])),
      path: this.path,
      host: this.host.data,
      claude: hasClaude(),
      summaries,
      notes,
      more: more.version ?? 0,
    };
  }

  /** How two commits differ, or null when they are not commits. */
  async compare(a: string, b: string): Promise<Comparison | null> {
    if (!HASH.test(a) || !HASH.test(b)) return null;
    const counts = await this.git.one('rev-list', '--left-right', '--count', `${a}...${b}`),
      [left, right] = counts.split('\t').map(Number),
      flags = ['--ignore-space-at-eol', '--no-renames', '--no-ext-diff', '--no-textconv'],
      count = (x: string) => (x === '-' ? null : +x);
    const rows = (await this.git.run(['diff', '-z', '--numstat', ...flags, a, b]))
      .split('\0')
      .filter(Boolean);
    return {
      left,
      right,
      files: rows.map((r) => {
        const [plus, minus, ...rest] = r.split('\t');
        return [rest.join('\t'), count(plus), count(minus)];
      }),
    };
  }

  /** What changed in one file: in a commit, between two (`a..b`), or not committed yet (`work`). */
  async diff(where: string, file: string): Promise<{ diff: string; cut: boolean } | null> {
    const text = where === 'work' ? await this.workDiff(file) : await this.commitDiff(where, file),
      limit = 400_000;
    return text === null ? null : { diff: text.slice(0, limit), cut: text.length > limit };
  }
  private readonly diffFlags = ['--no-ext-diff', '--no-textconv', '--no-renames', '--no-color'];
  private async commitDiff(where: string, file: string) {
    const only = ['--', `:(top,literal)${file}`],
      ends = where.split('..');
    if (!ends.every((h) => HASH.test(h)) || ends.length > 2) return null;
    return ends.length === 2
      ? this.git.run(['diff', ...this.diffFlags, '--ignore-space-at-eol', ...ends, ...only])
      : this.git.run(['show', '--format=', ...this.diffFlags, where, ...only]);
  }
  private async workDiff(file: string) {
    // only files git just listed, so the page cannot ask for anything else on this computer
    const change = (await this.state()).dirty.find(([, p]) => p === file);
    if (!change) return null;
    if (change[0] !== '??')
      return this.git.run(['diff', ...this.diffFlags, 'HEAD', '--', `:(top,literal)${file}`]);
    const full = path.join(await this.git.one('rev-parse', '--show-toplevel'), file),
      kind = await lstat(full);
    if (kind.isDirectory()) {
      const names = (await readdir(full)).sort().slice(0, 300);
      return 'New folder, not tracked by git yet.\n' + names.map((n) => '+' + n).join('\n');
    }
    if (kind.isSymbolicLink()) return 'New symbolic link.';
    return this.git.run(['diff', ...this.diffFlags, '--no-index', '--', '/dev/null', full], { ok: [0, 1] });
  }

  /** A file as it was at a commit, at the one before it (`abc1234^`) or at `HEAD`. Empty if it was not there. */
  async fileAt(where: string, file: string): Promise<string> {
    if (!/^([0-9a-f]{7,40}\^?|HEAD)$/.test(where)) return '';
    try {
      return await this.git.run(['show', '--no-textconv', `${where}:${file}`]);
    } catch (e) {
      if (e instanceof RunError) return '';
      throw e;
    }
  }

  async act(what: string, name: string, tip: string, on: string): Promise<string> {
    try {
      return await this.branches.act(what, name, tip, on);
    } finally {
      this.cached = null;
    }
  }

  async note(commit: string, text: string): Promise<Record<string, string>> {
    return this.keep('notes', commit, text.slice(0, 2000));
  }
  async summary(name: string, tip: string): Promise<string> {
    const { homes, home, c, ch, paths } = this.history,
      at = homes.indexOf(name),
      mine = [...home.keys()].filter((i) => home[i] === at);
    if (!mine.some((i) => c[i][0] === tip))
      throw new Refused('That branch changed. Wait a moment and try again.');
    const last = mine.slice(-150).map((i) => c[i][0]),
      messages = (await this.git.run(['show', '-s', '--format=%B%x00', ...last])).split('\0'),
      changed = new Map<string, number>();
    for (const i of mine)
      for (const [p, plus, minus] of ch[i] ?? [])
        changed.set(paths[p], (changed.get(paths[p]) ?? 0) + plus + minus);
    const texts = messages.map((t) => t.trim().slice(0, 600)).filter(Boolean),
      text = await summarize(name, texts, byCount(changed).slice(0, 25));
    await this.keep('summaries', `${name}@${tip}`, text);
    return text;
  }

  private file(kind: Kind) {
    const id = createHash('sha1').update(this.path).digest('hex').slice(0, 8);
    return path.join(this.store, kind, `${this.history.repo.replace(/[^\p{L}\p{N}_.-]/gu, '_')}-${id}.json`);
  }
  private async load(kind: Kind): Promise<Record<string, string>> {
    try {
      return JSON.parse(await readFile(this.file(kind), 'utf8'));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return {};
      throw e;
    }
  }
  private keep(kind: Kind, key: string, text: string): Promise<Record<string, string>> {
    return this.inLine(async () => {
      const all = await this.load(kind),
        file = this.file(kind);
      if (text.trim()) all[key] = text.trim();
      else delete all[key];
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file + '.tmp', JSON.stringify(all, null, 1));
      await rename(file + '.tmp', file);
      this.cached = null;
      return all;
    });
  }
}
