// Starts the page and draws each frame.
import { camera, cameraGoal, dpr, height, middle, resize, unit, width } from './camera';
import { drawLabels } from './draw/labels';
import { forms } from './forms/index';
import { gl, gpu, initGL, render, uploadLit } from './gpu';
import { idCount, load, podMode } from './history';
import { ask } from './host';
import { listen } from './input';
import { startLive } from './live';
import { buildMesh } from './mesh';
import { prepare, setForm } from './scene';
import { messageOf, buttonOf, $, reducedMotion } from './util';
import { syncBar, view } from './view';
import type { RepoData } from './types';

let lastFrame = 0;

function frame(t: number) {
  const dt = Math.min(0.05, (t - lastFrame) / 1000);
  lastFrame = t;
  if (!reducedMotion) view.t += dt;
  if (view.play) {
    view.now = Math.min(1, view.now + dt / (view.rate || 24));
    if (view.now >= 1) view.play = false;
    syncBar();
  }
  const e = 1 - Math.exp(-dt * 4.2);
  camera.z *= Math.pow(cameraGoal.z / camera.z, e);
  camera.x += (cameraGoal.x - camera.x) * e;
  camera.y += (cameraGoal.y - camera.y) * e;
  const q = 1 - Math.exp(-dt * 9);
  view.any += (view.anyGoal - view.any) * q;
  view.paper += (view.paperGoal - view.paper) * q;
  if (view.set) {
    for (let i = 0; i < gpu.val.length; i++) {
      gpu.val[i] += (gpu.goal[i] - gpu.val[i]) * q;
      gpu.lit[i] = gpu.val[i];
    }
    uploadLit();
  }
  const c = middle(),
    k = unit() * camera.z;
  render({
    cx: camera.x - (c[0] - width / 2) / k,
    cy: camera.y - (c[1] - height / 2) / k,
    scale: k * dpr,
    t: view.t,
    now: view.now >= 1 ? 1.01 : view.now,
    any: view.any,
    paper: view.paper,
    zoom: camera.z,
    dpr,
  });
  drawLabels();
  requestAnimationFrame(frame);
}

/** The open repo, or an example file with `?repo=`. */
async function readHistory(): Promise<RepoData> {
  const example = new URLSearchParams(location.search).get('repo')?.replace(/[^\w-]/g, '');
  if (!example) return (await ask('history', {})) as RepoData;
  const r = await fetch(`${example}.json`, { cache: 'no-cache' });
  if (!r.ok) throw Error('That example was not found.');
  return r.json();
}

async function start() {
  try {
    if (!gl) throw Error('This page needs WebGL 2, which this browser has turned off.');
    load(await readHistory());
    resize();
    initGL(buildMesh(), idCount());
    prepare();
    if (podMode) {
      $('forms').hidden = false;
      $('forms').innerHTML = [['coil', 'Coil'], ...Object.entries(forms).map(([k, f]) => [k, f.name])]
        .map(([k, name]) => `<button type="button" data-f="${k}">${name}</button>`)
        .join('');
      $('forms').onclick = (e) => {
        const b = buttonOf(e);
        if (b) {
          history.replaceState(null, '', '#' + b.dataset.f);
          setForm(b.dataset.f!);
        }
      };
      addEventListener('hashchange', () => setForm(location.hash.slice(1)));
      setForm(location.hash.slice(1));
    }
    if (podMode) startLive();
    listen();
    syncBar();
    $('msg').hidden = true;
    startFrames();
  } catch (e) {
    $('msg').textContent = messageOf(e);
    console.error(e);
  }
}

function startFrames() {
  requestAnimationFrame((t) => {
    lastFrame = t;
    frame(t);
  });
}

start();
