// The VS Code extension: opens the page in a tab, next to the code. The core reads the repo right here,
// so there is no server and no open port.
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import * as vscode from 'vscode';
import { changes, reads } from '../core/answer';
import { Git, Refused } from '../core/git';
import { saveToken, serverOf } from '../core/gitlab';
import { Repo } from '../core/repo';

const VIEW = 'gitGraphIdeas';
/** Files as they were in the past, for VS Code's own compare view. */
const PAST = 'git-graph-ideas';

/** The parts we use of VS Code's built-in git extension. */
interface GitExtension {
  getAPI(version: 1): {
    git: { path: string };
    repositories: { rootUri: vscode.Uri }[];
    getRepository(uri: vscode.Uri): { rootUri: vscode.Uri } | null;
  };
}
async function builtInGit() {
  const extension = vscode.extensions.getExtension<GitExtension>('vscode.git');
  try {
    return (await extension?.activate())?.getAPI(1);
  } catch {
    return undefined; // git is turned off in the settings
  }
}

interface Open {
  repo: Repo;
  panel: vscode.WebviewPanel;
}
const open = new Map<string, Open>();
let output: vscode.LogOutputChannel;

export function activate(context: vscode.ExtensionContext) {
  output = vscode.window.createOutputChannel('Git Graph Ideas', { log: true });
  const show = async (folder: string, panel?: vscode.WebviewPanel) => {
    const already = open.get(folder);
    if (already) {
      panel?.dispose();
      return already.panel.reveal();
    }
    await openPanel(context, folder, panel);
  };
  const command = (name: string, run: (at?: vscode.SourceControl) => Promise<unknown>) =>
    vscode.commands.registerCommand(`${VIEW}.${name}`, async (at?: vscode.SourceControl) => {
      try {
        await run(at);
      } catch (e) {
        void vscode.window.showErrorMessage(e instanceof Error ? e.message : String(e));
      }
    });
  context.subscriptions.push(
    output,
    command('open', async (at) => {
      const folder = await chooseRepo(at?.rootUri);
      if (folder) await show(folder);
    }),
    command('connectGitLab', async (at) => {
      const folder = await chooseRepo(at?.rootUri);
      if (folder) await connect(folder);
    }),
    vscode.window.registerWebviewPanelSerializer(VIEW, {
      async deserializeWebviewPanel(panel, state?: { repo?: string }) {
        if (state?.repo) await show(state.repo, panel);
        else panel.dispose();
      },
    }),
    vscode.workspace.registerTextDocumentContentProvider(PAST, {
      provideTextDocumentContent: async (uri) => {
        const { repo, at, file } = JSON.parse(uri.query);
        return (await open.get(repo)?.repo.fileAt(at, file)) ?? '';
      },
    }),
  );
}

export function deactivate() {
  for (const { repo } of open.values()) repo.close();
}

/** The repo to show: the one that was clicked, the only one, or the one you pick. */
async function chooseRepo(clicked?: vscode.Uri): Promise<string | undefined> {
  if (clicked) return clicked.fsPath;
  const git = await builtInGit(),
    folders = (git?.repositories ?? []).map((r) => r.rootUri.fsPath);
  if (!folders.length) {
    // The built-in git may still be looking, or be turned off.
    for (const { uri } of vscode.workspace.workspaceFolders ?? []) {
      try {
        const top = await new Git(uri.fsPath, undefined, git?.git.path).one('rev-parse', '--show-toplevel');
        folders.push(path.normalize(top));
      } catch {
        output.info(`${uri.fsPath} is not in a git repo`);
      }
    }
  }
  const all = [...new Set(folders)];
  if (!all.length) throw new Refused('Open a folder with a git repo first.');
  if (all.length === 1) return all[0];
  const picked = await vscode.window.showQuickPick(
    all.map((f) => ({ label: path.basename(f), description: path.dirname(f), folder: f })),
    { placeHolder: 'Which repo do you want to see?' },
  );
  return picked?.folder;
}

async function openPanel(context: vscode.ExtensionContext, folder: string, restored?: vscode.WebviewPanel) {
  const files = vscode.Uri.joinPath(context.extensionUri, 'dist'),
    title = path.basename(folder),
    panel =
      restored ??
      vscode.window.createWebviewPanel(VIEW, title, vscode.ViewColumn.Active, {
        retainContextWhenHidden: true, // so the picture is where you left it when you come back from a file
      });
  const git = await builtInGit(),
    repo = new Repo(
      folder,
      context.globalStorageUri.fsPath,
      (text) => output.warn(`${title}: ${text}`),
      git?.git.path,
    );
  open.set(folder, { repo, panel });
  panel.onDidDispose(() => {
    repo.close();
    open.delete(folder);
  });
  panel.iconPath = vscode.Uri.joinPath(files, 'icon.png');
  const ready = repo.open();
  ready.catch((e) => output.error(`${title}: ${e.message}`)); // the page shows it too

  const answer = async (what: string, args: Record<string, unknown>) => {
    await ready;
    if (Object.hasOwn(reads, what)) return reads[what as keyof typeof reads](repo, args);
    if (Object.hasOwn(changes, what)) return changes[what as keyof typeof changes](repo, args);
    if (what === 'connect') await connect(folder);
    else if (what === 'open') await openChange(repo, String(args.c), String(args.f));
    else throw Error('Unknown question.');
    return {};
  };
  panel.webview.onDidReceiveMessage(async ({ id, what, args }) => {
    try {
      await panel.webview.postMessage({ id, answer: await answer(what, args) });
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      if (open.get(folder)?.repo === repo) await panel.webview.postMessage({ id, error });
    }
  });
  panel.webview.options = { enableScripts: true, localResourceRoots: [files] };
  panel.webview.html = await pageFor(panel.webview, files, folder);
}

/** The same index.html the browser gets, allowed to run only our own script and to load nothing from outside. */
async function pageFor(webview: vscode.Webview, files: vscode.Uri, folder: string) {
  const html = await readFile(vscode.Uri.joinPath(files, 'index.html').fsPath, 'utf8'),
    script = webview.asWebviewUri(vscode.Uri.joinPath(files, 'app.js')),
    nonce = randomBytes(16).toString('hex'),
    policy = `default-src 'none'; style-src 'unsafe-inline'; img-src data:; script-src 'nonce-${nonce}'`,
    escaped = folder.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  // Replacements are functions, because $ has a meaning in replacement text and can be in a path.
  return html
    .replace('<html ', () => `<html data-repo="${escaped}" `)
    .replace('<head>', () => `<head><meta http-equiv="Content-Security-Policy" content="${policy}">`)
    .replace('<script src="app.js">', () => `<script nonce="${nonce}" src="${script}">`);
}

/** Shows one file of a change in VS Code's own compare view. */
async function openChange(repo: Repo, where: string, file: string) {
  const name = path.posix.basename(file),
    now = vscode.Uri.file(path.join(repo.path, file)),
    past = (at: string) =>
      vscode.Uri.from({
        scheme: PAST,
        path: '/' + file,
        query: JSON.stringify({ repo: repo.path, at, file }),
      });
  let sides: [before: vscode.Uri, after: vscode.Uri, title: string];
  if (where === 'work') {
    // only files git just listed, as for the page's own view
    const change = (await repo.state()).dirty.find(([, p]) => p === file);
    if (!change) throw new Refused('That change was not found.');
    if (file.endsWith('/')) return vscode.commands.executeCommand('revealInExplorer', now);
    if (change[0] === '??') return vscode.window.showTextDocument(now, { preview: true });
    const after = change[0].includes('D') ? past('') : now;
    sides = [past('HEAD'), after, `${name} (not committed)`];
  } else {
    const [a, b] = where.split('..');
    sides = b ? [past(a), past(b), `${name} (${a} to ${b})`] : [past(`${a}^`), past(a), `${name} (${a})`];
  }
  return vscode.commands.executeCommand('vscode.diff', ...sides, { preview: true });
}

async function connect(folder: string) {
  const server = await serverOf(new Git(folder, undefined, (await builtInGit())?.git.path));
  if (!server) throw new Refused('This repo has no remote server to connect to.');
  const token = await vscode.window.showInputBox({
    title: `Connect ${server.host}`,
    prompt:
      'A read-only access token, with only the read_api permission. It is saved in a file only you can read.',
    password: true,
    ignoreFocusOut: true,
  });
  if (!token) return;
  await saveToken(server, token.trim());
  open.get(folder)?.repo.recheckHost();
  void vscode.window.showInformationMessage(`Saved. The page connects to ${server.host} in a few seconds.`);
}
