// The desktop app: one window per repo. The core reads the repo right here, so there is no server and no open port.
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import tls from 'node:tls';
import { app, BrowserWindow, dialog, ipcMain, Menu, protocol, session, shell } from 'electron';
import { answer } from '../core/answer';
import { Git, Refused, RunError } from '../core/git';
import { saveToken, serverOf } from '../core/gitlab';
import { Repo } from '../core/repo';

const HOME = 'https://github.com/mohammadabedi1179/git-graph-ideas';
const FILES: Record<string, string> = {
  '/index.html': 'text/html; charset=utf-8',
  '/app.js': 'text/javascript; charset=utf-8',
  '/start.html': 'text/html; charset=utf-8',
  '/start.js': 'text/javascript; charset=utf-8',
};
/** The page may run only our own script, and load nothing from outside. */
const POLICY =
  "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'";

/** A window, and the repo in it. Without a repo it shows the start screen. */
interface Open {
  win: BrowserWindow;
  repo?: Repo;
  ready?: Promise<void>;
}
const open = new Map<number, Open>();

// ---- repos opened before

const recentFile = () => path.join(app.getPath('userData'), 'recent.json');
let recent: string[] = [];

function readRecent() {
  try {
    const list: unknown = JSON.parse(readFileSync(recentFile(), 'utf8'));
    if (Array.isArray(list)) recent = list.filter((f) => typeof f === 'string' && existsSync(f));
  } catch {
    /* the first start */
  }
}
function remember(folder: string) {
  recent = [folder, ...recent.filter((f) => f !== folder)].slice(0, 10);
  writeFileSync(recentFile(), JSON.stringify(recent));
  setMenu();
}

// ---- windows

function newWindow(): Open {
  const win = new BrowserWindow({
      width: 1440,
      height: 900,
      minWidth: 720,
      minHeight: 600,
      backgroundColor: '#08090d',
      icon: process.platform === 'linux' ? path.join(__dirname, 'icon.png') : undefined,
      webPreferences: { preload: path.join(__dirname, 'preload.js') },
    }),
    id = win.webContents.id,
    mine: Open = { win };
  open.set(id, mine);
  win.on('closed', () => {
    mine.repo?.close();
    open.delete(id);
  });
  return mine;
}

function showStart() {
  void newWindow().win.loadURL('app://page/start.html');
}

/** Opens the repo that holds `folder`, in `into` if that is a start screen. */
async function openRepo(folder: string, into?: Open) {
  let top: string;
  try {
    top = path.normalize(await new Git(folder).one('rev-parse', '--show-toplevel'));
  } catch (e) {
    if (e instanceof RunError && /not a git repository/i.test(e.message))
      throw new Refused(`${path.basename(folder)} is not in a git repo.`);
    if ((e as NodeJS.ErrnoException).code === 'ENOENT')
      throw new Refused(
        existsSync(folder)
          ? 'Git was not found. Install it from https://git-scm.com and try again.'
          : `${folder} was not found.`,
      );
    throw e;
  }
  const already = [...open.values()].find((o) => o.repo?.path === top);
  if (already) {
    if (into && !into.repo) into.win.close();
    if (already.win.isMinimized()) already.win.restore();
    return already.win.focus();
  }
  const mine = into && !into.repo ? into : newWindow(),
    repo = new Repo(top, app.getPath('userData'));
  mine.repo = repo;
  mine.ready = repo.open();
  mine.ready.catch((e) => console.error(e.message)); // the page shows it too
  remember(top);
  await mine.win.loadURL('app://page/index.html');
}

/** Opens a repo and says so if that fails. */
async function tryOpen(folder: string, into?: Open) {
  try {
    await openRepo(folder, into);
  } catch (e) {
    if (!open.size) showStart();
    await dialog.showMessageBox({ type: 'warning', message: e instanceof Error ? e.message : String(e) });
  }
}

async function choose(over?: BrowserWindow): Promise<string | undefined> {
  const options: Electron.OpenDialogOptions = { title: 'Open a repo', properties: ['openDirectory'] },
    picked = await (over ? dialog.showOpenDialog(over, options) : dialog.showOpenDialog(options));
  return picked.filePaths[0];
}

// ---- what the page asks

async function connect(repo: Repo, token: unknown) {
  const server = await serverOf(new Git(repo.path));
  if (!server) throw new Refused('This repo has no remote server to connect to.');
  await saveToken(server, String(token ?? '').trim());
  repo.recheckHost();
  return {};
}

async function reply(from: Open, what: string, args: Record<string, unknown>): Promise<unknown> {
  if (from.repo) {
    await from.ready;
    const known = await answer(from.repo, what, args);
    if (known !== undefined) return known;
    if (what === 'connect') return connect(from.repo, args.token);
  } else if (what === 'recent') return recent;
  else if (what === 'choose') {
    const folder = await choose(from.win);
    if (folder) await openRepo(folder, from);
    return {};
  } else if (what === 'reopen' && recent.includes(String(args.folder))) {
    await openRepo(String(args.folder), from);
    return {};
  }
  throw Error('Unknown question.');
}

// ---- the app itself

function setMenu() {
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      ...(mac ? [{ role: 'appMenu' as const }] : []),
      {
        label: 'File',
        submenu: [
          {
            label: 'Open Repo…',
            accelerator: 'CmdOrCtrl+O',
            click: async () => {
              const over = BrowserWindow.getFocusedWindow() ?? undefined,
                folder = await choose(over);
              if (folder) await tryOpen(folder, over && open.get(over.webContents.id));
            },
          },
          {
            label: 'Open Recent',
            enabled: recent.length > 0,
            submenu: recent.map((folder) => ({
              label: folder.replace(/&/g, '&&'),
              click: () => void tryOpen(folder),
            })),
          },
          { type: 'separator' },
          { role: mac ? 'close' : 'quit' },
        ],
      },
      { role: 'editMenu' },
      {
        label: 'View',
        submenu: [
          { role: 'reload' },
          { role: 'togglefullscreen' },
          { type: 'separator' },
          { role: 'resetZoom' },
          { role: 'zoomIn' },
          { role: 'zoomOut' },
          { type: 'separator' },
          { role: 'toggleDevTools' },
        ],
      },
      { role: 'windowMenu' },
      {
        role: 'help',
        submenu: [{ label: 'Git Graph Ideas on GitHub', click: () => void shell.openExternal(HOME) }],
      },
    ]),
  );
}

/** An app started from an icon does not get the PATH a terminal has, so git or claude may be missing from it. */
function usePathOfTerminal(): Promise<void> {
  const sh = process.env.SHELL;
  if (process.platform === 'win32' || !sh || process.stdout.isTTY) return Promise.resolve();
  return new Promise((done) => {
    const child = execFile(sh, ['-ilc', 'env'], { timeout: 3000 }, (_, out) => {
      const found = out.match(/^PATH=(.+)$/m);
      if (found) process.env.PATH = found[1];
      done();
    });
    child.stdin?.end();
  });
}

/** Folders given on the command line. */
const asked = () =>
  process.argv
    .slice(app.isPackaged ? 1 : 2)
    .filter((a) => !a.startsWith('-'))
    .map((a) => path.resolve(a));

async function openAsked(folders: string[]) {
  for (const folder of folders) await tryOpen(folder);
}

async function start() {
  await app.whenReady();
  // Trust the certificates this computer trusts, for GitLab servers inside a company.
  tls.setDefaultCACertificates?.([...tls.getCACertificates('default'), ...tls.getCACertificates('system')]);
  readRecent();
  setMenu();
  await usePathOfTerminal();

  protocol.handle('app', async (request) => {
    const file = new URL(request.url).pathname;
    if (!Object.hasOwn(FILES, file)) return new Response('Not found', { status: 404 });
    return new Response(new Uint8Array(await readFile(path.join(__dirname, file))), {
      headers: { 'Content-Type': FILES[file], 'Content-Security-Policy': POLICY },
    });
  });
  session.defaultSession.setPermissionRequestHandler((_, __, decide) => decide(false));
  ipcMain.handle('ask', async (event, what: string, args: Record<string, unknown>) => {
    const from = open.get(event.sender.id);
    try {
      if (!from || !event.senderFrame?.url.startsWith('app://page/')) throw Error('Not allowed.');
      return { answer: await reply(from, what, args) };
    } catch (e) {
      return { error: e instanceof Error ? e.message : String(e) };
    }
  });

  const folders = asked();
  if (folders.length) await openAsked(folders);
  else if (recent.length) await tryOpen(recent[0]);
  else showStart();
  app.on('activate', () => {
    if (!open.size) showStart();
  });
}

// Links open in the browser, and the window never leaves our own page.
app.on('web-contents-created', (_, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  contents.on('will-navigate', (event) => {
    if (!event.url.startsWith('app://page/')) event.preventDefault();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
// Starting it a second time opens another window in the app that already runs.
if (app.requestSingleInstanceLock({ folders: asked() })) {
  app.on('second-instance', (_, __, ___, data) => {
    const { folders } = data as { folders: string[] };
    if (folders.length) void openAsked(folders);
    else showStart();
  });
  start().catch((e) => {
    dialog.showErrorBox('Git Graph Ideas could not start', e.message);
    app.quit();
  });
} else app.quit();
