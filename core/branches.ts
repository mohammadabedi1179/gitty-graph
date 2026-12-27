// The branch buttons. Never forces: git's own checks stay on, and ours come first.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { type Git, queue, Refused, RunError } from './git';
import { KEEP } from './facts';

export class Branches {
  /** branches deleted since the app started: last commit, and the remote branch it followed */
  private deleted = new Map<string, { hash: string; follows: string }>();
  private inLine = queue();
  private env: NodeJS.ProcessEnv;
  constructor(
    private git: Git,
    private main: string,
  ) {
    this.env = { ...git.env, GIT_EDITOR: 'true' };
    delete this.env.GIT_OPTIONAL_LOCKS;
  }

  private async change(...args: string[]) {
    try {
      // No abort signal: closing the app must never stop git halfway through a change.
      await this.git.run(args, { env: this.env, timeout: 300_000, signal: undefined });
    } catch (e) {
      if (e instanceof RunError) throw new Refused((e.stderr || e.stdout || e.message).trim().slice(0, 700));
      throw e;
    }
  }

  /** `tip` and `on` are what the page showed; if they no longer hold, nothing happens. */
  act(what: string, name: string, tip: string, on: string): Promise<string> {
    return this.inLine(async () => {
      const heads = await this.git.heads(),
        current = await this.git.one('rev-parse', '--abbrev-ref', 'HEAD');
      if (what === 'restore') return this.restore(name, heads);
      const hash = heads.get(name);
      if (!hash) throw new Refused('That branch is not on this computer.');
      if (!tip || !hash.startsWith(tip) || current !== on)
        throw new Refused('Something changed since the page was drawn. Wait a moment and try again.');
      if (what === 'switch') {
        await this.change('switch', '--no-guess', name);
        return `You are on ${name} now.`;
      }
      if (what === 'merge') return this.merge(name, current);
      if (what === 'delete') return this.delete(name, hash);
      throw new Refused('Unknown action.');
    });
  }

  private async restore(name: string, heads: Map<string, string>) {
    const was = this.deleted.get(name);
    if (!was) throw new Refused('That branch was not deleted here since the app started.');
    if (heads.has(name)) throw new Refused('A branch with that name exists again.');
    await this.change('branch', '--no-track', name, was.hash);
    this.deleted.delete(name);
    if (was.follows) {
      try {
        await this.change('branch', '--set-upstream-to', was.follows, name);
      } catch (e) {
        if (!(e instanceof Refused)) throw e; // the remote copy is gone; the branch itself is back
      }
    }
    return `${name} is back.`;
  }

  private async merge(name: string, current: string) {
    if (current === 'HEAD') throw new Refused('You are not on a branch.');
    if (await this.git.one('status', '--porcelain', '-uno'))
      throw new Refused(
        'You have uncommitted changes. Commit or stash them first, so a merge cannot mix with them.',
      );
    const dir = await this.git.one('rev-parse', '--absolute-git-dir'),
      has = (file: string) => existsSync(path.join(dir, file));
    if (['MERGE_HEAD', 'rebase-merge', 'rebase-apply', 'CHERRY_PICK_HEAD', 'REVERT_HEAD'].some(has))
      throw new Refused('Another merge or rebase is still in progress.');
    const before = await this.git.one('rev-parse', 'HEAD');
    try {
      await this.change('merge', '--no-edit', name);
    } catch (e) {
      if (!has('MERGE_HEAD')) throw e;
      await this.change('merge', '--abort');
      throw new Refused('The merge ran into conflicts, so it was undone. Nothing changed.');
    }
    return (await this.git.one('rev-parse', 'HEAD')) !== before
      ? `Merged ${name} into ${current}.`
      : `${current} already had everything from ${name}.`;
  }

  private async delete(name: string, hash: string) {
    if ([...KEEP, this.main].includes(name) || (await this.git.busy()).has(name))
      throw new Refused('That branch is in use or is a main branch, so it stays.');
    if (!(await this.git.mergedInto(this.main)).has(name))
      throw new Refused(`It has commits that are not in ${this.main}, so it stays.`);
    const follows = await this.git.one('for-each-ref', `refs/heads/${name}`, '--format=%(upstream:short)');
    // -D is safe here: every commit was just confirmed to be in the main line, which is stricter than -d.
    await this.change('branch', '-D', '--', name);
    this.deleted.set(name, { hash, follows });
    return `Deleted ${name}. Its last commit was ${hash.slice(0, 7)}.`;
  }
}
