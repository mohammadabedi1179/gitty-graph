// Starts the desktop app with a small made-up repo and its own settings, and uses it like a person would.
// node desktop/test.mjs <program> [arguments...]
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = 9333,
  [program, ...extra] = process.argv.slice(2),
  home = realpathSync(mkdtempSync(path.join(os.tmpdir(), 'gitty-graph-test-'))),
  repo = path.join(home, 'my repo'),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const git = (...args) =>
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', ...args], { cwd: repo })
    .toString()
    .trim();
const commit = (file, text) => {
  writeFileSync(path.join(repo, file), text);
  git('add', '.');
  git('commit', '-qm', `Change ${file} to ${text}`);
};
mkdirSync(repo);
git('init', '-q', '-b', 'main');
commit('a.txt', 'one');
commit('a.txt', 'two');
git('switch', '-qc', 'idea');
commit('b.txt', 'three');
git('switch', '-q', 'main');
git('merge', '-q', '--no-ff', 'idea', '-m', "Merge branch 'idea'");
writeFileSync(path.join(repo, 'a.txt'), 'not committed');
git('remote', 'add', 'origin', 'http://127.0.0.1:9/group/project.git'); // nothing answers there

let failed = 0;
const check = (name, ok, note = '') => {
  if (!ok) failed++;
  console.log(ok ? 'PASS' : 'FAIL', name, note);
};
async function until(what, seconds = 20) {
  for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(200)) {
    try {
      const found = await what();
      if (found) return found;
    } catch {
      /* not there yet */
    }
  }
}
const start = (...args) =>
  spawn(
    program,
    [...extra, `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(home, 'settings')}`, ...args],
    {
      stdio: 'inherit',
      env: { ...process.env, XDG_CONFIG_HOME: path.join(home, 'config') }, // so your own tokens stay untouched
    },
  );
const pages = async () => (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
/** Runs code in the window that shows `file`. */
async function connect(file) {
  const target = await until(
    async () => (await pages()).find((t) => t.url.startsWith(`app://page/${file}`)),
    40,
  );
  if (!target) throw Error(`${file} did not open`);
  const socket = new WebSocket(target.webSocketDebuggerUrl),
    waiting = new Map(),
    errors = [];
  await new Promise((r) => (socket.onopen = r));
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) waiting.get(m.id)(m.result ?? {});
    else if (m.method === 'Runtime.exceptionThrown')
      errors.push(m.params.exceptionDetails.exception?.description);
  };
  let n = 0;
  const send = (method, params = {}) =>
    new Promise((r) => {
      waiting.set(++n, r);
      socket.send(JSON.stringify({ id: n, method, params }));
    });
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const run = async (expression) =>
    (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.value;
  const picture = async (name) => {
    if (!process.env.PICTURES) return;
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(path.join(process.env.PICTURES, name), Buffer.from(data, 'base64'));
  };
  return { run, errors, picture, send };
}
const quit = async (child) => {
  const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(),
    socket = new WebSocket(webSocketDebuggerUrl),
    gone = new Promise((r) => child.once('exit', r));
  await new Promise((r) => (socket.onopen = r));
  socket.send('{"id":1,"method":"Browser.close"}');
  await Promise.race([gone, sleep(8000)]);
  if (child.exitCode === null) child.kill();
};

let app = start();
try {
  const first = await connect('start.html');
  check(
    'start screen',
    await until(() => first.run("document.querySelector('h1').textContent === 'Gitty Graph'")),
  );
  check('nothing opened before', await first.run("document.getElementById('before').hidden"));
  check(
    'no Node.js in the page',
    (await first.run('typeof require + typeof process')) === 'undefinedundefined',
  );
  await first.picture('start.png');
  // starting it again with a folder hands that folder to the running app
  const second = start(repo);
  const page = await connect('index.html');
  check(
    'opens a repo',
    await until(() => page.run("document.getElementById('name').textContent === 'my repo'")),
  );
  check('second start ends', await until(() => second.exitCode !== null));
  check(
    'live state',
    await until(() => page.run("/1 change/.test(document.getElementById('now').textContent)")),
  );
  check('has WebGL', await page.run("!!document.getElementById('gl').getContext('webgl2')"));
  await page.run("document.getElementById('now').click()");
  await page.run("document.querySelector('#card [data-work]').click()");
  check('shows changes', await until(() => page.run("document.querySelectorAll('#dbody .a').length > 0")));
  await page.run("document.getElementById('dclose').click()");
  const hash = git('rev-parse', '--short=7', 'HEAD');
  check(
    'saves a note',
    (await page.run(
      `gittyGraph.ask('note', { c: '${hash}', text: 'hello' }).then((r) => r.answer?.notes['${hash}'])`,
    )) === 'hello',
  );
  const card = (pattern) =>
    until(() => page.run(`${pattern}.test(document.getElementById('card').innerText)`), 8);
  const save = (token) =>
    page.run(
      `document.getElementById('token').value = '${token}'; document.querySelector('[data-connect]').click()`,
    );
  await page.run(
    "[...document.querySelectorAll('#moments button')].find((b) => /GitLab/.test(b.textContent)).click()",
  );
  await save('no');
  check('refuses a bad token', await card(/Nothing was saved/));
  await save('made-up-token-123');
  check('saves a token', await card(/Saved\. Merge requests/));
  const kept = statSync(path.join(home, 'config', 'gitty-graph', '127.0.0.1_9.token'));
  check('only you can read the token', (kept.mode & 0o077) === 0);
  check(
    'says no politely',
    /Unknown question/.test(await page.run("gittyGraph.ask('nonsense', {}).then((r) => r.error)")),
  );
  await page.run(
    "(() => { const t = document.getElementById('time'); t.value = 1; t.dispatchEvent(new Event('input')); })()",
  );
  await sleep(1500);
  await page.picture('repo.png');
  check('no errors on the page', !page.errors.length, page.errors.join('\n'));
  await quit(app);
  app = start();
  const again = await connect('index.html');
  check(
    'opens the last repo again',
    await until(() => again.run("document.getElementById('name').textContent === 'my repo'")),
  );
  check(
    'the note is still there',
    await until(() =>
      again.run(`gittyGraph.ask('state', {}).then((r) => r.answer.notes['${hash}'] === 'hello')`),
    ),
  );
} catch (e) {
  check('finished', false, e.message);
} finally {
  await quit(app).catch(() => app.kill());
  rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
process.exit(failed ? 1 : 0);
