// Built from src/ by 'npm run build'. Change the files there, not this one.
"use strict";
(() => {
  // src/color.ts
  var palette = ["#35d6cb", "#ffa53a", "#ff5488", "#8f78ff", "#b9e04c", "#4c90ff"];
  var otherColor = "#c9ad93";
  var hexColor = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  function wheel(i, n) {
    const step = n > 6 ? [5, 7, 3, 11].find((k) => {
      let a2 = n, b2 = k;
      while (b2) [a2, b2] = [b2, a2 % b2];
      return a2 === 1;
    }) || 1 : 1, h = (i * step % n / n * 330 + 55) * Math.PI / 180, L = 0.79, c = 0.15, a = c * Math.cos(h), b = c * Math.sin(h);
    const l = (L + 0.3963 * a + 0.2158 * b) ** 3, m = (L - 0.1056 * a - 0.0639 * b) ** 3, s = (L - 0.0895 * a - 1.2915 * b) ** 3;
    return [
      4.0767 * l - 3.3077 * m + 0.2309 * s,
      -1.2685 * l + 2.6098 * m - 0.3413 * s,
      -42e-4 * l - 0.7034 * m + 1.7076 * s
    ].map((v) => {
      v = Math.max(0, Math.min(1, v));
      return v <= 31e-4 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
    });
  }
  var tint = (c) => podMode ? c.rgb : colorOf(c.a);
  function colAt(list, u) {
    const k = Math.max(0, Math.min(1, u)) * (list.length - 1), i = Math.floor(k), a = commits[list[i]].rgb, b = commits[list[Math.min(list.length - 1, i + 1)]].rgb;
    return a === b ? a : a.map((v, j) => v + (b[j] - v) * (k - i));
  }
  var colorOf = (a) => {
    const i = people.slot[a];
    return i < 0 ? hexColor(otherColor) : hexColor(palette[i]);
  };
  var mixColor = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  var dimColor = (a, k) => a.map((v) => v * k);

  // src/util.ts
  var hash = (n) => {
    const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
    return x - Math.floor(x);
  };
  var smoothstep = (a, b, v) => {
    const u = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  var clamp01 = (v) => Math.max(0, Math.min(1, v));
  var fileSize = (n) => n > 1e9 ? (n / 1e9).toFixed(1) + " GB" : n > 1e6 ? Math.round(n / 1e6) + " MB" : Math.max(1, Math.round(n / 1e3)) + " KB";
  var percent = (a, b) => a && a / b < 0.01 ? "under 1%" : Math.round(a / b * 100) + "%";
  var plusMinus = (a, d) => `<span class="pm"><i>+${number(a)}</i> <u>\u2212${number(d)}</u></span>`;
  var sizeText = (c) => c.lines ? `${plusMinus(c.add, c.del)}, ` : "";
  var fileName = (p) => p.slice(p.lastIndexOf("/") + 1);
  var folderOf = (p) => p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "";
  var generatedFile = /(\.(lock|tsbuildinfo|png|jpe?g|pdf|svg|zip|ico|map|sum|csv)|lock\.(json|yaml)|\.min\.\w+)$/i;
  function $(id) {
    return document.getElementById(id);
  }
  var buttonOf = (e) => e.target.closest("button");
  var last = (list) => list[list.length - 1];
  var press = (group, isOn) => document.querySelectorAll(`${group} button`).forEach((b, i) => b.setAttribute("aria-pressed", String(isOn(b, i))));
  var messageOf = (e) => e instanceof Error ? e.message : String(e);
  var reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  var escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => entities[c]);
  var number = (n) => n.toLocaleString("en-US");
  var plural = (n, w) => `${number(n)} ${n === 1 ? w : w.endsWith("ch") ? w + "es" : w + "s"}`;
  var month = (t) => new Date(t * 1e3).toLocaleDateString("en-US", { year: "numeric", month: "long" });
  var day = (t) => new Date(t * 1e3).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
  var span = (s) => {
    const d = s / 86400;
    return d < 1 ? "less than a day" : d < 60 ? plural(Math.round(d), "day") : d < 700 ? plural(Math.round(d / 30.4), "month") : (d / 365).toFixed(1).replace(".0", "") + " years";
  };

  // src/history.ts
  var turns = 3.6;
  var innerRadius = 0.15;
  var ringGap = (1 - innerRadius) / turns;
  var podMode = false;
  var branches = [];
  var pods = [];
  var homeOf = [];
  var magnitude = (c) => c.lines === void 0 ? 0.35 : Math.min(1, Math.log10(1 + c.lines) / 3.6);
  var room = 1;
  var soft = (n) => n <= 150 ? n : 150 * Math.pow(n / 150, 0.3);
  var bulk = (n) => soft(n) * room;
  var threadsPer = (threads, least = 1) => Math.max(least, Math.round(threads * Math.min(1, 700 / commits.length)));
  var repo;
  var commits;
  var lines;
  var people;
  var nest;
  var hits;
  var firstTime;
  var lastTime;
  var isBot = (n) => /\[bot\]|dependabot|pre-commit/i.test(n);
  function load(d) {
    repo = d;
    const canon = /* @__PURE__ */ new Map(), ids = d.authors.map((a) => {
      const k = a.normalize("NFC");
      if (!canon.has(k)) canon.set(k, canon.size);
      return canon.get(k);
    }), names = [...canon.keys()];
    commits = d.c.map(([h, t, a, s, par, , , b]) => ({ h, t, a: ids[a], s, par, b }));
    lines = d.b;
    if ((d.ch || []).length)
      commits.forEach((c, i) => {
        c.f = d.ch[i];
        c.add = c.f.reduce((s, x) => s + x[1], 0);
        c.del = c.f.reduce((s, x) => s + x[2], 0);
        c.lines = c.add + c.del;
      });
    firstTime = Math.min(...commits.map((c) => c.t));
    lastTime = d.now;
    const count = names.map(() => 0);
    commits.forEach((c) => count[c.a]++);
    const top = names.map((_, i) => i).filter((i) => !isBot(names[i])).sort((a, b) => count[b] - count[a]).slice(0, 6);
    people = { names, count, top, slot: names.map((_, i) => top.indexOf(i)) };
    podMode = !!d.homes?.length;
    if (podMode) return loadPods(d);
    const ts = commits.map((c) => c.t).sort((a, b) => a - b);
    repo.S = (t) => {
      let lo = 0, hi = ts.length;
      while (lo < hi) {
        const m = lo + hi >> 1;
        ts[m] <= t ? lo = m + 1 : hi = m;
      }
      return 0.4 * (t - firstTime) / (lastTime - firstTime || 1) + 0.6 * lo / ts.length;
    };
    repo.T = (s) => {
      let lo = firstTime, hi = lastTime;
      for (let i = 0; i < 32; i++) {
        const m = (lo + hi) / 2;
        repo.S(m) < s ? lo = m : hi = m;
      }
      return hi;
    };
    nest = lines.map(() => []);
    lines.forEach((b, k) => k && nest[b.p].push(k));
    hits = lines.map(() => []);
    d.x.forEach(([a, b, f, n]) => {
      hits[a].push([b, f, n]);
      hits[b].push([a, f, n]);
    });
    hits.forEach((h) => h.sort((a, b) => b[2] - a[2]));
    const at = (k, t) => {
      const s = repo.S(t);
      if (k <= 0) return s;
      const b = lines[k], u = b.r1 > b.r0 ? Math.max(0, Math.min(1, (s - b.r0) / (b.r1 - b.r0))) : 0.5;
      return b.s0 + (b.s1 - b.s0) * u;
    };
    repo.at = at;
    const grow = (k) => {
      const b = lines[k];
      if (k) {
        b.r0 = repo.S(b.t0);
        b.r1 = repo.S(b.t1);
        b.s1 = at(b.p, b.t1);
        b.s0 = at(b.p, b.t0);
        const n = b.c.length, min = 26e-4 * (0.7 + 0.55 * Math.log2(1 + n)) * (0.8 + 0.5 * hash(k)), lo = b.p ? lines[b.p].s0 : 0, hi = b.p ? lines[b.p].s1 : 1;
        if (b.s1 - b.s0 < min) {
          b.s0 = b.s1 - min;
          if (b.s0 < lo) {
            b.s0 = lo;
            b.s1 = Math.min(hi, lo + min);
          }
          b.tight = true;
        }
        b.depth = b.p ? lines[b.p].depth + 1 : 1;
        b.dir = b.p ? lines[b.p].dir : b.m.length > 1 ? -1 : 1;
        const len = (b.s1 - b.s0) * turns * 2 * Math.PI * 0.6, room2 = ringGap * (b.dir > 0 ? 0.6 : 0.33) * Math.pow(0.5, b.depth - 1);
        b.h = b.dir * room2 * (1 - Math.exp(-len * (1.25 + 0.9 * hash(k + 9)) / room2)) * (0.72 + 0.28 * hash(k + 3));
        b.skew = 0.72 + 0.5 * hash(k + 5);
      } else {
        b.s0 = 0;
        b.s1 = 1;
        b.h = 0;
        b.depth = 0;
        b.dir = 1;
        b.r0 = 0;
        b.r1 = 1;
      }
      const tally = {};
      b.c.forEach((c) => tally[commits[c].a] = (tally[commits[c].a] || 0) + 1);
      b.lead = +Object.entries(tally).sort((x, y) => y[1] - x[1])[0][0];
      b.c.forEach((c, i) => {
        commits[c].at = !k ? repo.S(commits[c].t) : b.tight ? b.s0 + (b.s1 - b.s0) * (i + 1) / (b.c.length + 1) : at(k, commits[c].t);
      });
      nest[k].forEach(grow);
    };
    grow(0);
  }
  function loadPods(d) {
    pods = [];
    homeOf = [];
    turns = Math.max(1.25, Math.min(3.6, 1.72 + Math.log10(commits.length / 180) * 1.25));
    innerRadius = 0.2;
    ringGap = (1 - innerRadius) / turns;
    commits.forEach((c, i) => c.g = d.home[i]);
    branches = d.homes.map((n, i) => {
      const base = wheel(i, d.homes.length);
      return { n, i, c: [], ids: [], rgb: base, base, from: -1, kids: [] };
    });
    commits.forEach((c, i) => branches[c.g].c.push(i));
    commits.forEach((c) => c.rgb = branches[c.g].rgb);
    room = Math.min(1, 900 / branches.reduce((sum, g) => sum + soft(g.c.length), 0));
    nest = lines.map(() => []);
    lines.forEach((b, k) => k && nest[b.p].push(k));
    hits = lines.map(() => []);
    d.x.forEach(([a, b, f, n]) => {
      hits[a].push([b, f, n]);
      hits[b].push([a, f, n]);
    });
    const PAD = 2.6, seq = commits.map((_, i) => i).sort((a, b) => commits[a].t - commits[b].t || a - b);
    let pos = 0.4, cur = null;
    for (const i of seq) {
      const c = commits[i];
      if (c.b === 0) {
        if (!cur || cur.g !== c.g) {
          pos += PAD;
          cur = { g: c.g, c: [], s0: 0, s1: 0, w: 0, id: 0 };
          pods.push(cur);
        }
        cur.c.push(i);
        pos += 1;
      } else pos += 0.5;
      c.pos = pos;
    }
    const total = pos + PAD * 0.7;
    commits.forEach((c) => c.at = c.pos / total);
    repo.S = (t) => {
      let v = 0;
      for (const i of seq) {
        if (commits[i].t > t) break;
        v = commits[i].at;
      }
      return v;
    };
    repo.T = (s) => {
      let v = firstTime;
      for (const i of seq) {
        const c = commits[i];
        if (c.at <= s) v = c.t;
        else if (!c.b) break;
      }
      return v;
    };
    repo.at = (k, t) => {
      const s = repo.S(t), b = lines[k];
      return k <= 0 ? s : Math.max(b.s0, Math.min(b.s1, s));
    };
    pods.forEach((q, j) => {
      const a = commits[q.c[0]].at, z = commits[q.c[q.c.length - 1]].at, p = pods[j - 1], n = pods[j + 1];
      q.s0 = p ? (commits[p.c[p.c.length - 1]].at + a) / 2 : 0;
      q.s1 = n ? (z + commits[n.c[0]].at) / 2 : 1;
      q.id = lines.length + j;
      q.w = Math.min(
        0.1,
        0.016 + 0.0125 * Math.sqrt(bulk(q.c.length)),
        (q.s1 - q.s0) * turns * 2.2,
        ringGap * 0.3
      );
      q.c.forEach((c) => commits[c].id = q.id);
      homeOf[q.id] = q.g;
    });
    lines[0].s0 = 0;
    lines[0].s1 = 1;
    lines[0].h = 0;
    lines[0].depth = 0;
    lines[0].dir = 1;
    const grow = (k) => {
      const used = [];
      const list = nest[k].map((j) => {
        const b = lines[j];
        const fork = b.f === null ? null : commits[b.f];
        b.s0 = !fork ? Math.max(lines[k].s0, commits[b.c[0]].at - 0.01) : fork.b === k || k === 0 ? fork.at : lines[k].s0;
        const last2 = commits[b.c[b.c.length - 1]].at, min = Math.min(0.3, 0.02 + 6e-3 * b.c.length);
        b.s1 = b.o ? Math.max(last2 + 8e-3, Math.min(b.s0 + min, 1.08)) : commits[b.m[b.m.length - 1]].at;
        if (k) b.s1 = Math.min(b.s1, lines[k].s1);
        b.s1 = Math.max(b.s1, b.s0 + 0.01);
        return j;
      }).sort((x, y) => lines[y].s1 - lines[y].s0 - (lines[x].s1 - lines[x].s0));
      for (const j of list) {
        const b = lines[j];
        let r = 0;
        while (used.some((u) => u.r === r && u.a < b.s1 && u.z > b.s0)) r++;
        used.push({ r, a: b.s0, z: b.s1 });
        b.depth = lines[k].depth + 1;
        b.dir = k ? lines[k].dir : r % 3 === 1 ? -1 : 1;
        const lane = k ? 1 : [1, 1, 0.66, 0.36, 0.62, 0.2][r] || 0.5, room2 = ringGap * (b.dir > 0 ? 0.6 : 0.4) * (k ? 0.32 : 1), len = (b.s1 - b.s0) * turns * 2 * Math.PI * 0.7;
        b.h = b.dir * Math.min(room2 * lane, len * 1.1);
        b.skew = 0.8 + 0.35 * hash(j);
        const n = {};
        b.c.forEach((c) => n[commits[c].g] = (n[commits[c].g] || 0) + 1);
        homeOf[j] = +Object.entries(n).sort((x, y) => y[1] - x[1])[0][0];
        b.c.forEach((c, i) => {
          commits[c].at = b.s0 + (b.s1 - b.s0) * (i + 1) / (b.c.length + (b.o ? 0.35 : 1));
          commits[c].id = j;
        });
        grow(j);
      }
    };
    grow(0);
    homeOf.forEach((g, id) => branches[g].ids.push(id));
    let extra = lines.length + pods.length;
    branches.forEach((g) => {
      if (g.ids.length) return;
      g.inner = true;
      homeOf[extra] = g.i;
      g.ids.push(extra);
      g.c.forEach((c) => commits[c].id = extra);
      extra++;
    });
    branches.forEach((g) => {
      const f = commits[g.c[0]], p = f.par[0];
      g.from = p === void 0 ? -1 : commits[p].g;
      g.kids = [];
    });
    branches.forEach((g) => g.from >= 0 && g.from !== g.i && branches[g.from].kids.push(g.i));
  }
  var longHistory = () => lastTime - firstTime > 3 * 365 * 86400;
  var lineAt = (k, t) => repo.at(k, t);
  var birthOf = (g) => commits[g.c[0]].at;
  var byHash = /* @__PURE__ */ new Map();
  var trail = null;
  var fileCommits = (f) => (trail && trail.f === f ? trail : trail = {
    f,
    c: commits.map((_, i) => i).filter((i) => commits[i].f && commits[i].f.some((x) => x[0] === f)).sort((a, b) => commits[a].at - commits[b].at)
  }).c;
  var isFolded = (id) => !!repo.folded && id > 0 && id < lines.length && lines[id].n !== branches[homeOf[id]].n;
  var madeOn = (commit) => {
    const { id, g } = commits[commit];
    return isFolded(id) ? lines[id].n : branches[g].n;
  };
  var branchNamed = (n) => branches.findIndex((g) => g.n === n);
  var indexHashes = () => byHash = new Map(commits.map((c, i) => [c.h, i]));
  var idCount = () => podMode ? homeOf.length : lines.length;
  var idsOfBranch = (g) => branches[g].ids;
  function forgetTrail() {
    trail = null;
  }

  // src/geometry.ts
  var stretch = 1.2;
  function coil(s) {
    const r = Math.sqrt(innerRadius * innerRadius + Math.max(0, s) * (1 - innerRadius * innerRadius)), a = (r - innerRadius) / (1 - innerRadius) * turns * 2 * Math.PI + 2.2;
    return [r, a];
  }
  function place(s, off) {
    const [r, a] = coil(s);
    return [Math.cos(a) * (r + off) * stretch, Math.sin(a) * (r + off)];
  }
  function sway(x, y, off, t, out) {
    const k = 0.013 * smoothstep(4e-3, 0.16, Math.abs(off)), e = 0.05 * Math.max(0, Math.abs(off) - 0.3);
    out[0] = x + k * Math.sin(y * 5 + t * 0.55 + x * 2) + e * Math.sin(y * 8 - t * 1.25 + x * 5);
    out[1] = y + k * Math.cos(x * 4 + t * 0.47 - y * 3) + e * 0.4 * Math.cos(x * 6 + t * 0.9);
    return out;
  }
  var bump = (b, u) => b.o ? Math.pow(Math.sin(Math.PI / 2 * Math.min(1, u)), 0.8) * (1 + 0.1 * u) : Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(u, b.skew))), 0.85);
  function offset(k, s) {
    if (k <= 0) return 0;
    const b = lines[k], u = Math.max(0, Math.min(1, (s - b.s0) / (b.s1 - b.s0 || 1)));
    return offset(b.p, s) + b.h * bump(b, u);
  }

  // src/shaders.ts
  var swayGlsl = `vec2 sway(vec2 p,float o,float t){float k=.013*smoothstep(.004,.16,abs(o)),e=.05*max(0.,abs(o)-.3);return p+k*vec2(sin(p.y*5.+t*.55+p.x*2.),cos(p.x*4.+t*.47-p.y*3.))+e*vec2(sin(p.y*8.-t*1.25+p.x*5.),.4*cos(p.x*6.+t*.9));}`;
  var headGlsl = "#version 300 es\nprecision highp float;precision highp int;";
  var viewGlsl = "uniform vec2 uRes,uCam;uniform float uScale,uT,uNow,uAny;uniform sampler2D uLit;vec4 clip(vec2 p){return vec4((p-uCam)*uScale/uRes*2.,0.,1.)*vec4(1.,-1.,1.,1.);}float lit(float b){int i=int(b+.5);return texelFetch(uLit,ivec2(i%64,i/64),0).r;}";

  // src/gpu.ts
  var canvas = $("gl");
  var gl = canvas.getContext("webgl2", {
    antialias: false,
    alpha: false,
    powerPreference: "high-performance"
  });
  function program(vs, fs) {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs]
    ]) {
      const h = gl.createShader(t);
      gl.shaderSource(h, headGlsl + s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h) ?? "Shader error");
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) ?? "Shader error");
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const n = gl.getActiveUniform(p, i).name;
      u[n] = gl.getUniformLocation(p, n);
    }
    return { p, u };
  }
  var gpu = {};
  function initGL(mesh, nB) {
    const half = !!gl.getExtension("EXT_color_buffer_float");
    gpu.half = half;
    gpu.line = program(
      `layout(location=0)in vec2 aP;layout(location=1)in vec2 aN;layout(location=2)in vec4 aS;layout(location=3)in float aB;layout(location=4)in vec4 aC;${viewGlsl}${swayGlsl}uniform float uW;
    out float side,born,u,on;out vec4 col;flat out float id;
    void main(){vec2 p=sway(aP,aS.w,uT);on=lit(aB);float w=uW*(1.+on*uAny*.7);gl_Position=clip(p+aN*aS.x*(w+1.)/uScale);side=aS.x*(w+1.);born=aS.y;u=aS.z;col=aC;id=aB;}`,
      `uniform float uNow,uT,uAny,uW,uGain;in float side,born,u,on;in vec4 col;flat in float id;out vec4 o;
    void main(){if(born>uNow)discard;float w=uW*(1.+on*uAny*.7),a=1.-smoothstep(max(0.,w-.6),w+.8,abs(side));
      float fresh=exp(-(uNow-born)*45.)*step(uNow,.9995)*2.2;float speed=id<.5?.05:.16,len=id<.5?26.:1.;
      float pulse=pow(max(0.,sin((u*len-uT*speed+fract(id*.618))*6.283)),24.)*(id<.5?.35:.3+on*uAny*1.4);
      float state=mix(1.,mix(.085,1.75,on),uAny);
      o=vec4(col.rgb*a*col.a*(1.+fresh+pulse)*state*uGain,a*state);}`
    );
    gpu.dot = program(
      `layout(location=0)in vec2 aP;layout(location=1)in vec2 aS;layout(location=2)in float aB;layout(location=3)in vec3 aC;layout(location=4)in float aM;${viewGlsl}${swayGlsl}uniform float uSize;out vec3 col;out float k;
    void main(){vec2 p=sway(aP,aS.y,uT);float age=uNow-aS.x;gl_Position=age<0.?vec4(9.,9.,9.,1.):clip(p);float on=lit(aB),fresh=exp(-max(age,0.)*110.)*step(uNow,.9995);
      gl_PointSize=uSize*aM*(1.+fresh*3.+on*uAny*.7)*(aB<.5?.75:1.);col=mix(aC,vec3(1.,.96,.9),.45);k=mix(1.,mix(.06,1.5,on),uAny)*(1.+fresh*2.);}`,
      `uniform float uGain;in vec3 col;in float k;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.0,d);a=a*a*.9+smoothstep(.5,.3,d)*.8;o=vec4(col*a*k*uGain,a);}`
    );
    const quad = "out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0.,1.);}";
    gpu.down = program(
      quad,
      `uniform sampler2D uA;uniform vec2 uPx;in vec2 v;out vec4 o;void main(){vec4 s=texture(uA,v)*4.;for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;s+=texture(uA,v+d*uPx);s+=texture(uA,v+d*uPx*2.);}o=s/12.;}`
    );
    gpu.up = program(
      quad,
      `uniform sampler2D uA;uniform vec2 uPx;in vec2 v;out vec4 o;void main(){vec4 s=texture(uA,v)*4.;s+=2.*(texture(uA,v+vec2(uPx.x,0.))+texture(uA,v-vec2(uPx.x,0.))+texture(uA,v+vec2(0.,uPx.y))+texture(uA,v-vec2(0.,uPx.y)));s+=texture(uA,v+uPx)+texture(uA,v-uPx)+texture(uA,v+uPx*vec2(1.,-1.))+texture(uA,v+uPx*vec2(-1.,1.));o=s/16.;}`
    );
    gpu.print = program(
      quad,
      `uniform sampler2D uA,uG;uniform float uPaper,uT;uniform vec2 uRes;in vec2 v;out vec4 o;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec3 c=texture(uA,v).rgb,g=texture(uG,v).rgb;vec2 q=v-.5;float vig=dot(q,q);
      vec3 L=c*.95+g*.34;vec3 bg=mix(vec3(.040,.042,.060),vec3(.020,.021,.030),smoothstep(0.,.45,vig));float pk=max(L.r,max(L.g,L.b))+1e-4,tm=1.-exp(-pk*.95);vec3 hue=L/pk;hue=mix(hue,vec3(1.,.97,.92),smoothstep(2.2,9.,pk)*.6);vec3 night=bg+hue*tm;
      float m=max(L.r,max(L.g,L.b))+1e-4;vec3 pig=pow(c/max(max(c.r,max(c.g,c.b)),1e-4),vec3(1.25));float den=1.-exp(-(max(c.r,max(c.g,c.b))*1.25));
      vec3 paper=vec3(.945,.918,.866)-vig*.07;vec3 inked=paper*mix(vec3(1.),pig*.72,den);inked*=mix(vec3(1.),g/m*.5+.5,min(.25,m*.12));
      vec3 r=mix(night,inked,uPaper);r+=(h(gl_FragCoord.xy)-.5)*mix(.016,.028,uPaper);o=vec4(r,1.);}`
    );
    gpu.empty = gl.createVertexArray();
    gpu.rows = Math.ceil(nB / 64);
    gpu.lit = new Uint8Array(64 * gpu.rows);
    gpu.litT = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, gpu.litT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    uploadLit();
    uploadMesh(mesh);
  }
  function uploadMesh(mesh) {
    (gpu.bufs ?? []).forEach((b) => gl.deleteBuffer(b));
    if (gpu.va) {
      gl.deleteVertexArray(gpu.va);
      gl.deleteVertexArray(gpu.pa);
    }
    gpu.bufs = [];
    const vb = (d) => {
      const b = gl.createBuffer();
      gpu.bufs.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
    };
    const attr = (i, n, st, of, t = gl.FLOAT, norm = false) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, t, norm, st, of);
    };
    gpu.va = gl.createVertexArray();
    gl.bindVertexArray(gpu.va);
    vb(mesh.buf);
    attr(0, 2, 40, 0);
    attr(1, 2, 40, 8);
    attr(2, 4, 40, 16);
    attr(3, 1, 40, 32);
    attr(4, 4, 40, 36, gl.UNSIGNED_BYTE, true);
    const ib = gl.createBuffer();
    gpu.bufs.push(ib);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
    gpu.count = mesh.index.length;
    gpu.pa = gl.createVertexArray();
    gl.bindVertexArray(gpu.pa);
    vb(mesh.points);
    attr(0, 2, 36, 0);
    attr(1, 2, 36, 8);
    attr(2, 1, 36, 16);
    attr(3, 3, 36, 20);
    attr(4, 1, 36, 32);
    gpu.points = mesh.points.length / 9;
    gl.bindVertexArray(null);
  }
  function resizeLit(n) {
    gpu.rows = Math.ceil(n / 64);
    gpu.lit = new Uint8Array(64 * gpu.rows);
    uploadLit();
  }
  function uploadLit() {
    gl.bindTexture(gl.TEXTURE_2D, gpu.litT);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 64, gpu.rows, 0, gl.RED, gl.UNSIGNED_BYTE, gpu.lit);
  }
  function targets(w, h) {
    (gpu.fb || []).forEach((f) => {
      gl.deleteTexture(f.t);
      gl.deleteFramebuffer(f.f);
    });
    const fb = gpu.fb = [];
    for (let i = 0; i < 7; i++) {
      const W = Math.max(1, w >> i), H = Math.max(1, h >> i), t = gl.createTexture(), f = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gpu.half ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
      ])
        gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      fb.push({ t, f, W, H });
    }
  }
  function render(v) {
    const w = canvas.width, h = canvas.height;
    if (!gpu.fb || gpu.fb[0].W !== w || gpu.fb[0].H !== h) targets(w, h);
    const fb = gpu.fb;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb[0].f);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    const set = (q) => {
      gl.useProgram(q.p);
      gl.uniform2f(q.u.uRes, w, h);
      gl.uniform2f(q.u.uCam, v.cx, v.cy);
      gl.uniform1f(q.u.uScale, v.scale);
      gl.uniform1f(q.u.uT, v.t);
      gl.uniform1f(q.u.uNow, v.now);
      gl.uniform1f(q.u.uAny, v.any);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, gpu.litT);
      gl.uniform1i(q.u.uLit, 0);
    };
    const grow = Math.pow(v.zoom, 0.42);
    set(gpu.line);
    gl.uniform1f(gpu.line.u.uW, Math.min(2.6, 0.42 * grow) * v.dpr);
    gl.uniform1f(gpu.line.u.uGain, Math.min(0.85, 0.36 * Math.pow(v.zoom, 0.3)));
    gl.bindVertexArray(gpu.va);
    gl.drawElements(gl.TRIANGLES, gpu.count, gl.UNSIGNED_INT, 0);
    set(gpu.dot);
    gl.uniform1f(
      gpu.dot.u.uSize,
      Math.min(
        26,
        (podMode ? 8 * Math.min(1, Math.sqrt(700 / commits.length)) : 3.1) * Math.pow(v.zoom, 0.62)
      ) * v.dpr
    );
    gl.uniform1f(gpu.dot.u.uGain, Math.min(1.1, 0.5 * Math.pow(v.zoom, 0.3)));
    gl.bindVertexArray(gpu.pa);
    gl.drawArrays(gl.POINTS, 0, gpu.points);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(gpu.empty);
    const pass = (q, src, dst) => {
      gl.useProgram(q.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f);
      gl.viewport(0, 0, dst.W, dst.H);
      gl.bindTexture(gl.TEXTURE_2D, src.t);
      gl.uniform1i(q.u.uA, 0);
      gl.uniform2f(q.u.uPx, 1 / src.W, 1 / src.H);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    for (let i = 0; i < 6; i++) pass(gpu.down, fb[i], fb[i + 1]);
    gl.enable(gl.BLEND);
    for (let i = 6; i > 1; i--) pass(gpu.up, fb[i], fb[i - 1]);
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.useProgram(gpu.print.p);
    gl.uniform1i(gpu.print.u.uA, 0);
    gl.uniform1i(gpu.print.u.uG, 1);
    gl.uniform1f(gpu.print.u.uPaper, v.paper);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, fb[1].t);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fb[0].t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // src/host.ts
  var vscode = typeof acquireVsCodeApi === "function" ? acquireVsCodeApi() : null;
  var inVsCode = vscode !== null;
  var desktop = window.gittyGraph;
  var inDesktop = desktop !== void 0;
  var waiting = /* @__PURE__ */ new Map();
  var asked = 0;
  if (vscode) {
    vscode.setState({ repo: document.documentElement.dataset.repo });
    addEventListener("message", ({ data }) => {
      const mine = waiting.get(data?.id);
      if (!mine) return;
      waiting.delete(data.id);
      data.error === void 0 ? mine.resolve(data.answer) : mine.reject(Error(data.error));
    });
  }
  var CHANGES = ["note", "summary", "branch"];
  async function ask(what, args) {
    if (vscode)
      return new Promise((resolve, reject) => {
        waiting.set(++asked, { resolve, reject });
        vscode.postMessage({ id: asked, what, args });
      });
    if (desktop) {
      const reply = await desktop.ask(what, args);
      if ("error" in reply) throw Error(reply.error);
      return reply.answer;
    }
    const url = what === "history" ? "history.json" : `/api/${what}`, r = CHANGES.includes(what) ? await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(args)
    }) : await fetch(`${url}?${new URLSearchParams(args)}`, { cache: "no-cache" }), answer = await r.json();
    if (!r.ok) throw Error(answer.error);
    return answer;
  }
  function onTheme(use) {
    if (!vscode) return;
    const body = document.body, isLight = () => /\bvscode-(light|high-contrast-light)\b/.test(body.className);
    let was = isLight();
    if (was) use(true);
    new MutationObserver(() => {
      if (isLight() !== was) use(was = !was);
    }).observe(body, { attributes: true, attributeFilter: ["class"] });
  }

  // src/cards/activity.ts
  var dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  var heatSlots = [];
  function activity() {
    const days = /* @__PURE__ */ new Map(), hours = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => []));
    commits.forEach((c, i) => {
      const d = new Date(c.t * 1e3), k = dayKey(d);
      days.has(k) ? days.get(k).push(i) : days.set(k, [i]);
      hours[d.getDay()][d.getHours()].push(i);
    });
    const ks = [...days.keys()].sort(), nx = (k, n) => {
      const [y, m, d] = k.split("-").map(Number);
      return dayKey(new Date(y, m - 1, d + n));
    };
    let best = [0, ""], run = 0;
    ks.forEach((k, i) => {
      run = i && nx(ks[i - 1], 1) === k ? run + 1 : 1;
      if (run > best[0]) best = [run, k];
    });
    const today = dayKey(/* @__PURE__ */ new Date()), latest = last(ks);
    return {
      days,
      hours,
      ks,
      nx,
      best,
      now: latest === today || nx(latest, 1) === today ? run : 0,
      top: ks.reduce((a, b) => days.get(b).length > days.get(a).length ? b : a)
    };
  }
  function weekStart() {
    try {
      const l = new Intl.Locale(navigator.language);
      return (l.getWeekInfo?.() || l.weekInfo).firstDay % 7;
    } catch {
      return 1;
    }
  }
  var niceDay = (k) => {
    const [y, m, d] = k.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric"
    });
  };
  var hourName = (h) => `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`;
  var weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function showActivity() {
    clearSelection();
    const a = activity(), ws = weekStart(), order = [0, 1, 2, 3, 4, 5, 6].map((i) => (i + ws) % 7);
    heatSlots = [];
    const cell = (list, max, label, x, y, s2) => {
      if (!list.length)
        return `<rect x="${x}" y="${y}" width="${s2 - 2}" height="${s2 - 2}" rx="2" class="none"/>`;
      heatSlots.push({ list, label });
      return `<rect x="${x}" y="${y}" width="${s2 - 2}" height="${s2 - 2}" rx="2" class="on" style="fill-opacity:${(0.28 + 0.72 * Math.sqrt(list.length / max)).toFixed(2)}" tabindex="0" role="button" data-slot="${heatSlots.length - 1}" aria-label="${label}, ${plural(list.length, "commit")}"/>`;
    };
    let k = a.ks[0];
    {
      const [y, m, d] = k.split("-").map(Number);
      k = a.nx(k, -((new Date(y, m - 1, d).getDay() - ws + 7) % 7));
    }
    const all = [];
    while (k <= last(a.ks)) {
      all.push(k);
      k = a.nx(k, 1);
    }
    const shown = all.slice(-Math.min(all.length, 52 * 7 + (all.length % 7 || 7))), weeks = Math.ceil(shown.length / 7), s = Math.min(12, 236 / weeks), dm = a.days.get(a.top).length;
    const cal = shown.map(
      (d, i) => cell(a.days.get(d) || [], dm, niceDay(d), 26 + Math.floor(i / 7) * s, 14 + i % 7 * s, s)
    ).join(""), months = shown.map((d, i) => [d, i]).filter(([d]) => d.endsWith("-01")).map(([d, i]) => `<text x="${26 + Math.floor(i / 7) * s}" y="9">${niceDay(d).split(" ")[1]}</text>`).join("");
    const hm = Math.max(...a.hours.flat().map((l) => l.length)), q = 9.8, hrs = order.map(
      (w, r) => a.hours[w].map((l, h) => cell(l, hm, `${weekdays[w]} ${hourName(h)}`, 26 + h * q, 14 + r * q, q)).join("")
    ).join(""), names = (z) => order.map((w, r) => r % 2 ? "" : `<text x="0" y="${14 + r * z + z * 0.75}">${weekdays[w]}</text>`).join("");
    showCard(`<h2 style="font-size:27px">When the work happened</h2><p>${a.best[0] > 1 ? `The longest streak was <strong>${plural(a.best[0], "day")}</strong>, ending ${niceDay(a.best[1])}.` : "No two days in a row yet."}${a.now > 1 ? ` You are on day ${a.now} of one now.` : ""} The busiest day was ${niceDay(a.top)}, with ${plural(a.days.get(a.top).length, "commit")}.</p>
   <div id="heat"><p>By day</p><svg viewBox="0 0 264 ${16 + 7 * s}" role="group" aria-label="Commits by day">${months}${names(s)}${cal}</svg><p>By hour, in your time zone</p><svg viewBox="0 0 264 ${16 + 7 * q}" role="group" aria-label="Commits by weekday and hour">${[0, 6, 12, 18].map((h) => `<text x="${26 + h * q}" y="9">${hourName(h)}</text>`).join("")}${names(q)}${hrs}</svg><p id="slot" aria-live="polite">Stronger squares had more commits. Click one to light them up.</p></div><ol id="slotlist"></ol>`);
  }
  function slotInfo(e) {
    const r = e.target.closest("[data-slot]");
    if (!r || !$("slot")) return;
    const s = heatSlots[+r.dataset.slot];
    $("slot").textContent = `${s.label}: ${plural(s.list.length, "commit")}`;
    if (e.type === "click" || e instanceof KeyboardEvent && e.type === "keydown" && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      view.marks = { list: s.list, rgb: [1, 0.8, 0.42] };
      $("slotlist").innerHTML = s.list.slice(0, 30).map((i) => commitRow(i)).join("");
      relight();
    }
  }

  // src/cards/file.ts
  function followFile(f) {
    clearInfo();
    view.pick = view.moment = view.hover = -1;
    finish();
    view.file = f;
    flyTo(0, 0, 1);
    const cs = fileCommits(f), p = repo.paths[f], who = /* @__PURE__ */ new Map(), near = /* @__PURE__ */ new Map();
    let a = 0, d = 0;
    for (const i of cs) {
      const c = commits[i], x = c.f.find((x2) => x2[0] === f);
      a += x[1];
      d += x[2];
      who.set(c.a, (who.get(c.a) || 0) + 1);
      if (c.f.length < 40) {
        for (const y of c.f) if (y[0] !== f) near.set(y[0], (near.get(y[0]) || 0) + 1);
      }
    }
    const gs = new Set(cs.map((i) => commits[i].g)), pals = [...near].filter((x) => x[1] > 1 && !generatedFile.test(repo.paths[x[0]])).sort((x, y) => y[1] - x[1]).slice(0, 3);
    showCard(`<h2 style="font-size:24px">${escapeHtml(fileName(p))}</h2><p>${escapeHtml(folderOf(p))}</p><p><strong>${plural(cs.length, "commit")}</strong> on ${plural(gs.size, "branch")} ${plusMinus(a, d)}<br>${[
      ...who
    ].sort((x, y) => y[1] - x[1]).slice(0, 3).map(([w, n]) => `${escapeHtml(people.names[w])} (${n})`).join(", ")}</p>
   ${pals.length ? `<p>Usually changes together with:</p><ol style="margin-top:0">${pals.map(([q, n]) => fileRow(repo.paths[q], `data-file="${q}"`, `<span class="pm">${n} times</span>`)).join("")}</ol>` : ""}
   <p>Its path, newest first:</p><ol style="margin-top:0">${[...cs].reverse().slice(0, 30).map((i) => {
      const x = commits[i].f.find((x2) => x2[0] === f);
      return `<li><button type="button" data-c="${i}">${escapeHtml(commits[i].s)}<span>${plusMinus(x[1], x[2])}, ${escapeHtml(madeOn(i))}, ${day(commits[i].t)}</span></button></li>`;
    }).join("")}</ol>`);
  }
  function findFile(v) {
    let best = -1, score = 0;
    const n = repo.paths.map(() => 0);
    commits.forEach((c) => c.f && c.f.forEach((x) => n[x[0]]++));
    repo.paths.forEach((p, i) => {
      const q = p.toLowerCase(), b = fileName(q), s = q === v ? 1e7 : b === v ? 1e6 : b.startsWith(v) ? 1e5 : b.includes(v) ? 1e4 : q.includes(v) ? 1e3 : 0;
      if (s && s + n[i] > score) {
        score = s + n[i];
        best = i;
      }
    });
    return best;
  }

  // src/visit.ts
  var news = null;
  var lastVisit = null;
  var seenKey = () => "seen:" + repo.repo;
  var refMap = () => Object.fromEntries(repo.refs.map(([n, c]) => [n, commits[c].h]));
  var clashes = () => Object.fromEntries(
    (needLive().health.pairs || []).filter((p) => p.a === repo.main).map((p) => [p.b, p.files.length])
  );
  function saveVisit() {
    try {
      localStorage.setItem(seenKey(), JSON.stringify(lastVisit));
    } catch {
    }
  }
  function loadSeen() {
    try {
      lastVisit = JSON.parse(localStorage.getItem(seenKey()) ?? "null");
    } catch {
      lastVisit = null;
    }
    if (!lastVisit?.commits) return markSeen(true);
    findNew();
  }
  function findNew() {
    const before = lastVisit;
    if (!before) return;
    const s = new Set(before.commits), r = refMap(), c = clashes(), list = commits.map((_, i) => i).filter((i) => !s.has(commits[i].h));
    news = {
      list,
      born: Object.keys(r).filter((n) => !before.refs[n]),
      gone: Object.keys(before.refs).filter((n) => !r[n]),
      moved: Object.keys(r).filter((n) => before.refs[n] && before.refs[n] !== r[n]),
      clash: Object.keys(c).filter((n) => c[n] > (before.clash[n] || 0))
    };
  }
  function sinceText() {
    if (!news) return "";
    const n = news, p = [
      n.list.length && plural(n.list.length, "new commit"),
      n.born.length && plural(n.born.length, "new branch"),
      n.gone.length && `${plural(n.gone.length, "branch")} deleted`,
      n.clash.length && `new conflicts with ${n.clash.map(escapeHtml).join(", ")}`
    ].filter(Boolean);
    return p.length ? p.join(", ") + "." : "";
  }
  function rememberWatched(fresh) {
    if (!lastVisit) return;
    lastVisit.commits.push(...fresh.map((c) => c.h));
    lastVisit.refs = refMap();
    saveVisit();
  }
  function markSeen(quiet) {
    lastVisit = { t: Date.now(), commits: commits.map((c) => c.h), refs: refMap(), clash: clashes() };
    saveVisit();
    findNew();
    showNow();
    if (quiet !== true) showWhole();
  }
  function showSince() {
    if (!news || !lastVisit) return;
    const n = news;
    clearSelection();
    view.marks = { list: n.list, rgb: [1, 0.8, 0.42] };
    const names = (t, l) => l.length ? `<p>${t} ${l.map(branchLink).join(", ")}.</p>` : "";
    showCard(
      `<h2 style="font-size:27px">Since you last looked</h2><p>On ${new Date(lastVisit.t).toLocaleDateString("en-US", { month: "long", day: "numeric" })}.</p>${names("New branches:", n.born)}${names("Moved on:", n.moved)}${n.gone.length ? `<p>Deleted: ${n.gone.map(escapeHtml).join(", ")}.</p>` : ""}${n.clash.length ? `<p>New conflicts with ${escapeHtml(repo.main)}: ${n.clash.map(branchLink).join(", ")}.</p>` : ""}<ol>${[
        ...n.list
      ].reverse().slice(0, 40).map((i) => commitRow(i)).join("")}</ol><p><button class="act" type="button" data-seen>Mark all as seen</button></p>`
    );
  }

  // src/cards/work.ts
  function workSummary() {
    const state = needLive();
    const n = (k) => state.dirty.filter(k).length, un = n((x) => x[0] === "??"), del = n((x) => x[0] !== "??" && x[0].includes("D")), ed = state.dirty.length - un - del, st = n((x) => x[0] !== "??" && x[0][0] !== " ");
    return {
      un,
      del,
      ed,
      st,
      text: [ed && `${number(ed)} edited`, del && `${number(del)} deleted`, un && `${number(un)} new`].filter(Boolean).join(", ")
    };
  }
  function showWork() {
    const state = needLive();
    clearInfo();
    view.pick = view.moment = view.hover = -1;
    finish();
    const w = workSummary(), h = byHash.get(state.head);
    if (h !== void 0) {
      view.pick = commits[h].g;
      flyTo(commits[h].x, commits[h].y, 2.4);
    }
    const part = (t, k) => {
      const l = state.dirty.filter(k);
      return l.length ? `<p>${t} (${number(l.length)})</p><ol style="margin-top:0">${l.slice(0, 25).map((x) => fileRow(x[1].replace(/\/$/, ""), `data-work="${escapeHtml(x[1])}"`, "")).join("")}</ol>${l.length > 25 ? `<p>And ${number(l.length - 25)} more.</p>` : ""}` : "";
    };
    showCard(`<h2>${state.dirty.length ? "Not committed yet" : "Nothing waiting"}</h2><p>You are on ${branchLink(state.branch)}.${state.dirty.length ? ` ${plural(state.dirty.length, "change")}: ${w.text}. ${w.st ? `${number(w.st)} staged for the next commit.` : "Nothing is staged."}` : " Every change is committed."}</p>
   <p>${state.unpushed.length ? `${plural(state.unpushed.length, "commit")} not pushed.` : state.remote ? "All commits are pushed." : "This repo has no remote to push to."}${state.stashes.length ? ` ${plural(state.stashes.length, "stash")} set aside: ${state.stashes.slice(0, 4).map((s) => escapeHtml(s[1])).join("; ")}.` : ""}</p>
   ${part("Staged", (x) => x[0] !== "??" && x[0][0] !== " ")}${part("Edited", (x) => x[0] !== "??" && x[0][0] === " " && x[0][1] !== "D")}${part("Deleted", (x) => x[0] === " D")}${part("New, not tracked", (x) => x[0] === "??")}`);
  }
  function showNow() {
    const el = $("now");
    el.hidden = !live;
    if (!live) return;
    const w = workSummary();
    const n = $("since"), t = news && sinceText();
    n.hidden = !t;
    if (t) n.innerHTML = `<b>Since you last looked</b><small>${t}</small>`;
    el.innerHTML = `<b>On ${escapeHtml(live.branch)}</b><small>${live.dirty.length ? `${plural(live.dirty.length, "change")} not committed: ${w.text}.` : "Everything is committed."} ${live.unpushed.length ? `${plural(live.unpushed.length, "commit")} not pushed.` : live.remote ? "All commits pushed." : "No remote."}${live.stashes.length ? ` ${plural(live.stashes.length, "stash")}.` : ""}</small>`;
  }

  // src/cards/actions.ts
  var isLocal = (n) => live && live.heads && Object.hasOwn(live.heads, n);
  function branchButtons(n) {
    if (!isLocal(n)) return "";
    const { branch: at, health } = needLive(), b = (d, t) => `<button class="act" type="button" data-do="${d}" data-name="${escapeHtml(n)}">${t}</button>`, o = [];
    if (n !== at) {
      o.push(b("switch", "Switch to it"));
      if (at !== "HEAD" && !(at === repo.main && health.safe?.includes(n)))
        o.push(b("merge", `Merge into ${escapeHtml(at)}`));
    }
    if (health.safe?.includes(n)) o.push(b("delete", "Delete"));
    return o.length ? `<p>${o.join("")}</p>` : "";
  }
  var deleteButton = (n) => isLocal(n) ? `<button class="act" type="button" data-do="delete" data-name="${escapeHtml(n)}" style="width:auto;margin:2px 0 0">Delete</button>` : "";
  function confirmAction(d, n) {
    const state = needLive();
    const at = state.branch, w = workSummary(), tracked = state.dirty.length - w.un, p = state.health.pairs?.find((p2) => p2.a === at && p2.b === n || p2.b === at && p2.a === n);
    let stop = "";
    const T = {
      switch: [
        `Switch to ${n}?`,
        `The files in your folder will change to match ${n}.${tracked ? ` You have ${plural(tracked, "uncommitted change")}. Git carries them along, or stops if any would be overwritten.` : ""}`,
        "Switch"
      ],
      merge: [
        `Merge ${n} into ${at}?`,
        `This adds the commits from ${n} to ${at} on this computer. Nothing is pushed.`,
        "Merge"
      ],
      delete: [
        `Delete ${n}?`,
        `Only the name on this computer goes. All its commits are in ${repo.main}, and any copy on the server stays. You can undo this until the app restarts.`,
        "Delete"
      ]
    }[d];
    if (d === "merge" && tracked)
      stop = `You have ${plural(tracked, "uncommitted change")} to tracked files. Commit or stash them first, so the merge cannot mix with them.`;
    else if (d === "merge" && p?.files.length)
      stop = `They conflict in ${plural(p.files.length, "file")}. Do this merge in your editor, where you can solve them.`;
    $("atitle").textContent = T[0];
    $("atext").textContent = stop || T[1];
    $("ayes").hidden = !!stop;
    $("ayes").disabled = false;
    $("ayes").textContent = T[2];
    $("ano").textContent = stop ? "Close" : "Cancel";
    $("ayes").onclick = () => runAction(d, n);
    $("ask").showModal();
    $("ano").focus();
  }
  async function runAction(d, n) {
    const state = needLive();
    $("ayes").disabled = true;
    $("atext").textContent = "Working\u2026";
    try {
      const j = await ask("branch", {
        do: d,
        name: n,
        tip: state.heads[n] || "",
        on: state.branch
      });
      $("ask").close();
      showWhole();
      toast(j.done, d === "delete" ? n : null);
      await poll();
    } catch (e) {
      $("ayes").hidden = true;
      $("ano").textContent = "Close";
      $("atext").textContent = `Git did not do it. ${messageOf(e)}`;
      if (!$("ask").open) $("ask").showModal();
    }
  }
  var toastT;
  function toast(t, undo) {
    const el = $("toast");
    el.textContent = t + " ";
    if (undo) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "act";
      b.style.margin = "0 0 0 10px";
      b.textContent = "Undo";
      b.onclick = () => {
        el.hidden = true;
        runAction("restore", undo);
      };
      el.append(b);
    }
    el.hidden = false;
    clearTimeout(toastT);
    toastT = setTimeout(() => el.hidden = true, undo ? 3e4 : 6e3);
  }

  // src/cards/summary.ts
  var summaryKey = (q) => `${q.n}@${commits[last(q.c)].h}`;
  function summaryNote(q) {
    if (!live) return "";
    const t = live.summaries?.[summaryKey(q)];
    return t ? `<p style="color:var(--ink)">${escapeHtml(t)}</p><p style="font-size:13px">Written by Claude from the commit messages.</p>` : live.claude ? `<p><button class="act" type="button" data-sum="${q.i}">Summarize with Claude</button><small style="display:block">Sends this branch's commit messages and file names to Claude, not the code.</small></p>` : "";
  }
  async function askSummary(b) {
    const state = needLive();
    const q = branches[+b.dataset.sum], k = summaryKey(q);
    b.disabled = true;
    b.textContent = "Reading the commits\u2026";
    try {
      const j = await ask("summary", { name: q.n, tip: commits[last(q.c)].h });
      state.summaries = { ...state.summaries, [k]: j.text };
      if (view.pick === q.i && view.commit < 0 && !view.link) pickBranch(q.i, false);
    } catch (e) {
      b.disabled = false;
      b.textContent = "Try the summary again";
      const s = b.parentElement.querySelector("small");
      if (s) s.textContent = messageOf(e);
    }
  }

  // src/forms/shared.ts
  var TAU = Math.PI * 2;
  var bezier = (a, b, c, d, u) => {
    const v = 1 - u;
    const along = (i) => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i];
    return [along(0), along(1)];
  };
  var mainId = (g) => g.ids[0];
  var spots = [];
  var bodies = [];
  var marksAt = [];
  function setBody(g, pts, w) {
    bodies[mainId(g)] ??= [];
    const p = pts.map((q) => [q[0], q[1], q[2] || 0, birthOf(g)]);
    p.w = w;
    p.box = [
      Math.min(...p.map((q) => q[0])) - w,
      Math.min(...p.map((q) => q[1])) - w,
      Math.max(...p.map((q) => q[0])) + w,
      Math.max(...p.map((q) => q[1])) + w
    ];
    bodies[mainId(g)] = p;
  }
  var placeCommit = (c, x, y, off) => {
    commits[c].x = x;
    commits[c].y = y;
    commits[c].off = off;
  };
  function settle(R, { bx = 1.2, by = 0.95, tx = () => 0, ty = () => 0, pull = 0.02, gap = 0.03 } = {}) {
    const P = branches.map((g, i) => [
      tx(g) + (hash(i + 1) - 0.5) * 0.3,
      ty(g) + (hash(i + 50) - 0.5) * 0.5
    ]);
    for (let it = 0; it < 1400; it++) {
      const k = it < 900 ? 1 : 0.4;
      branches.forEach((g, i) => {
        P[i][0] += (tx(g) - P[i][0]) * pull * k;
        P[i][1] += (ty(g) - P[i][1]) * pull * k;
        if (g.from >= 0 && g.from !== i) {
          const p = P[g.from], dx = P[i][0] - p[0], dy = P[i][1] - p[1], d = Math.hypot(dx, dy) || 1e-3, f = (d - (R[i] + R[g.from]) * 1.12 - gap) * 0.045 * k / d;
          P[i][0] -= dx * f;
          P[i][1] -= dy * f;
          p[0] += dx * f;
          p[1] += dy * f;
        }
      });
      for (let a = 0; a < branches.length; a++)
        for (let b = a + 1; b < branches.length; b++) {
          const dx = P[b][0] - P[a][0], dy = P[b][1] - P[a][1], d = Math.hypot(dx, dy) || 1e-3, m = R[a] + R[b] + gap;
          if (d < m) {
            const f = (m - d) * 0.5 / d, wa = R[b] / (R[a] + R[b]);
            P[a][0] -= dx * f * wa;
            P[a][1] -= dy * f * wa;
            P[b][0] += dx * f * (1 - wa);
            P[b][1] += dy * f * (1 - wa);
          }
        }
      branches.forEach((_, i) => {
        P[i][0] = Math.max(-bx + R[i], Math.min(bx - R[i], P[i][0]));
        P[i][1] = Math.max(-by + R[i], Math.min(by - R[i], P[i][1]));
      });
    }
    return P;
  }
  var ageOf = (g) => branches.length > 1 ? g.i / (branches.length - 1) : 0.5;

  // src/forms/aurora.ts
  var aurora = {
    name: "Aurora",
    read: "Time runs left to right. Each curtain of light is a stretch of work on a branch, and curtains that hang apart were worked on in parallel.",
    build(strand) {
      const X = (s) => -1.27 + 2.54 * s, wave = (s) => 0.3 + 0.13 * Math.sin(s * 8.2 + 0.6) + 0.05 * Math.sin(s * 19), Y = (s, o) => wave(s) + (o > 0 ? -o * 1.9 : -o * 2.2);
      const veil = (g, id, s0, s1, off, H, glow, list) => {
        const len = s1 - s0, n = Math.max(16, Math.round(len * 1500)), hi = mixColor(g.rgb, [1, 1, 1], 0.25);
        for (let j = 0; j <= n; j++) {
          const u = j / n, col = colAt(list, (u - 0.1) / 0.8), hi2 = mixColor(col, [1, 1, 1], 0.25), s = s0 + len * u, edge = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, 0.04 + u * 0.92)))), 0.4), nz = 0.5 + 0.28 * Math.sin(s * 190 + g.i) + 0.22 * Math.sin(s * 77 + g.i * 2), h = H * edge * (0.45 + 0.55 * nz) * (0.8 + 0.35 * hash(j + g.i * 99)), x = X(s) + 0.012 * Math.sin(s * 60), y = Y(s, off(s)), lean = 0.05 + 0.05 * Math.sin(s * 14), pts = [], cols = [];
          for (let q = 0; q <= 9; q++) {
            const v = q / 9;
            pts.push([x + lean * h * v * 2, y - h * v, clamp01(s + v * 0.01), 0.05 + 0.7 * v]);
            cols.push(
              dimColor(mixColor(hi2, col, Math.min(1, v * 2.5)), Math.pow(1 - v, 1.35) * (0.55 + 0.6 * nz))
            );
          }
          strand(id, pts, cols, glow);
        }
        for (let k = 0; k < 6; k++) {
          const pts = [];
          for (let q = 0; q <= Math.max(12, len * 260); q++) {
            const s = s0 + len * q / Math.max(12, Math.floor(len * 260));
            if (s > s1 + 1e-6) break;
            pts.push([
              X(s) + 0.012 * Math.sin(s * 60),
              Y(s, off(s)) + (k - 2.5) * 32e-4 * (1 + 0.6 * Math.sin(s * 50 + k)),
              clamp01(s),
              0.05
            ]);
          }
          strand(id, pts, [hi], 0.8);
        }
      };
      for (const q of pods) {
        const g = branches[q.g];
        veil(g, q.id, q.s0, q.s1, () => 0, 0.3 + 0.055 * Math.sqrt(bulk(q.c.length)), 0.52, q.c);
        q.c.forEach(
          (c) => placeCommit(c, X(commits[c].at) + 0.012 * Math.sin(commits[c].at * 60), Y(commits[c].at, 0), 0.05)
        );
      }
      for (let k = 1; k < lines.length; k++) {
        const b = lines[k], g = branches[homeOf[k]];
        veil(
          g,
          k,
          b.s0,
          b.s1,
          (s) => offset(k, s),
          0.12 + 0.035 * Math.sqrt(bulk(b.c.length)),
          b.o === 2 ? 0.36 : 0.6,
          b.c
        );
        b.c.forEach((c) => {
          const s = commits[c].at;
          placeCommit(c, X(s) + 0.012 * Math.sin(s * 60), Y(s, offset(k, s)), 0.05);
        });
      }
      branches.forEach((g, i) => {
        if (g.inner) {
          const c = commits[g.c[0]];
          setBody(
            g,
            [
              [c.x, c.y, 0.05],
              [c.x + 1e-3, c.y, 0.05]
            ],
            0.03
          );
          spots[i] = [c.x, c.y + 0.05, 0.05];
          return;
        }
        const own = g.ids.map(
          (id) => id >= lines.length ? {
            a: pods[id - lines.length].s0,
            z: pods[id - lines.length].s1,
            n: pods[id - lines.length].c.length,
            o: () => 0,
            id
          } : {
            a: lines[id].s0,
            z: lines[id].s1,
            n: lines[id].c.length,
            o: (s2) => offset(id, s2),
            id
          }
        ).sort((x, y) => y.n - x.n);
        own.forEach((w2) => {
          const p = [];
          for (let q = 0; q <= 12; q++) {
            const s2 = w2.a + (w2.z - w2.a) * q / 12;
            p.push([X(s2), Y(s2, w2.o(s2)) - 0.05, 0.05, s2]);
          }
          p.w = 0.07;
          p.box = [
            Math.min(...p.map((v) => v[0])) - 0.07,
            Math.min(...p.map((v) => v[1])) - 0.07,
            Math.max(...p.map((v) => v[0])) + 0.07,
            Math.max(...p.map((v) => v[1])) + 0.07
          ];
          bodies[w2.id] = p;
        });
        const w = own[0], s = (w.a + w.z) / 2;
        spots[i] = [X(s), Y(s, w.o(s)) + 0.055, 0.05];
      });
      for (const [s, t] of yearMarks) marksAt.push([X(s), 0.93, t, s]);
    }
  };

  // src/forms/flower.ts
  var flower = {
    name: "Flower",
    read: "Petals open clockwise in the order the branches began, longer for more work. Threads across the heart tie each branch to its parent.",
    build(strand) {
      const wt = branches.map((g) => 0.75 + Math.sqrt(bulk(g.c.length)) * 0.62), sum = wt.reduce((a, b) => a + b, 0), X = 1.13, r0 = 0.2;
      let acc = 0;
      const A = wt.map((w) => {
        const a = (acc + w / 2) / sum * TAU - Math.PI / 2;
        acc += w;
        return a;
      });
      branches.forEach((g, i) => {
        const n = g.c.length, a = A[i], half = wt[i] / sum * Math.PI, L = 0.24 + 0.075 * Math.sqrt(bulk(n)), b = birthOf(g), end = commits[g.c[n - 1]].at, curl = 0.16 * (hash(i + 4) - 0.3);
        const at = (u, lane) => {
          const r = r0 + L * u, wid = Math.min(half * 1.5, 0.62) * (0.42 + 0.58 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.72))) * Math.pow(Math.max(0, 1 - Math.pow(u, 3.2)), 0.62), q = a + lane * wid + curl * u * u;
          return [Math.cos(q) * r * X, Math.sin(q) * r];
        };
        const th = Math.round(20 + 7 * Math.sqrt(bulk(n)));
        for (let j = 0; j < th; j++) {
          const lane = (j / (th - 1) - 0.5) * 2, pts = [], cols = [];
          for (let q = 0; q <= 52; q++) {
            const u = q / 52, p = at(u, lane + 0.05 * Math.sin(u * 8 + j));
            pts.push([p[0], p[1], clamp01(b + (end - b + 0.012) * u), 0.03 + 0.15 * u]);
            cols.push(
              dimColor(
                mixColor(colAt(g.c, u), [1, 0.95, 0.85], 0.22 * (1 - u)),
                0.55 + 0.45 * Math.max(Math.abs(lane), u)
              )
            );
          }
          strand(mainId(g), pts, cols, 0.5);
        }
        for (let ring = 1; ring <= Math.min(5, 1 + n / 8 | 0); ring++) {
          const pts = [], u = ring / (Math.min(5, 1 + n / 8 | 0) + 1);
          for (let q = 0; q <= 20; q++) {
            const l = q / 10 - 1, p = at(u * (1 - 0.12 * l * l), l * 0.96);
            pts.push([p[0], p[1], clamp01(b + (end - b) * u), 0.03 + 0.15 * u]);
          }
          strand(mainId(g), pts, [g.rgb], 0.4);
        }
        g.c.forEach((c, k) => {
          const u = (k + 0.7) / (n + 0.6) * 0.9, p = at(u, n > 6 ? (k % 3 - 1) * 0.34 : 0);
          placeCommit(c, p[0], p[1], 0.03 + 0.15 * u);
        });
        if (g.from >= 0 && g.from !== i) {
          const f = A[g.from], s = [Math.cos(f) * r0 * X, Math.sin(f) * r0], e = [Math.cos(a) * r0 * X, Math.sin(a) * r0];
          for (let j = 0; j < 7; j++) {
            const k = 0.12 + j * 0.055, pts = [], cols = [];
            for (let q = 0; q <= 26; q++) {
              const u = q / 26, z = bezier(s, [s[0] * k, s[1] * k], [e[0] * k, e[1] * k], e, u);
              pts.push([z[0], z[1], clamp01(b - 0.03 + u * 0.03), 0.01]);
              cols.push(mixColor(branches[g.from].rgb, g.rgb, u));
            }
            strand(mainId(g), pts, cols, 0.75);
          }
        }
        const mid = [];
        for (let q = 0; q <= 10; q++) {
          const p = at(q / 10, 0);
          mid.push([...p, 0.03 + 0.015 * q]);
        }
        setBody(g, mid, Math.min(half, 0.5) * (r0 + L * 0.5) * 0.75);
        const lp = [Math.cos(a + curl) * (r0 + L + 0.05) * X, Math.sin(a + curl) * (r0 + L + 0.05)];
        spots[i] = [lp[0], lp[1], 0.18];
      });
    }
  };

  // src/forms/jellyfish.ts
  var jellyfish = {
    name: "Jellyfish",
    read: "Each creature is a branch and each tentacle is a commit. They rise from oldest to newest, tethered to the branch they came from.",
    build(strand) {
      const R = branches.map((g) => 0.085 + 0.025 * Math.sqrt(bulk(g.c.length))), P = settle(R, {
        tx: (g) => -0.85 + 1.7 * ageOf(g) + (g.i % 2 ? 0.12 : -0.12),
        ty: (g) => 0.42 - 0.95 * ageOf(g) + (g.i % 3 - 1) * 0.22,
        gap: 0.04,
        by: 0.86,
        pull: 0.03
      });
      branches.forEach((g, i) => {
        const n = g.c.length, [x, y0] = P[i], r = 0.034 + 0.0165 * Math.sqrt(bulk(n)), y = y0 - R[i] * 0.25, b = birthOf(g), tilt = (hash(i + 6) - 0.5) * 0.5, ct = Math.cos(tilt), sn = Math.sin(tilt), rot = (px, py) => [x + px * ct - py * sn, y + px * sn + py * ct];
        const th = Math.round(26 + 6 * Math.sqrt(bulk(n)));
        for (let j = 0; j < th; j++) {
          const l = Math.cos(j / th * Math.PI * 2 + 0.1), pts = [], cols = [];
          for (let q = 0; q <= 22; q++) {
            const v = q / 22 * Math.PI * 0.6, k = Math.sin(v) * (v > 1.55 ? 1 - 0.35 * (v - 1.55) : 1);
            pts.push([
              ...rot(l * r * k, -r * 0.95 * Math.cos(v) * (1 + 0.04 * Math.sin(j * 3))),
              clamp01(b + q / 22 * 0.014),
              0.36
            ]);
            cols.push(dimColor(mixColor(g.rgb, [1, 1, 1], 0.15), 0.45 + 0.55 * q / 22));
          }
          strand(mainId(g), pts, cols, 0.55);
        }
        for (let j = 0; j < 4; j++) {
          const pts = [];
          for (let q = 0; q <= 40; q++) {
            const a = q / 40 * TAU, w = 1 - 0.05 * j;
            pts.push([
              ...rot(
                Math.cos(a) * r * w * 0.97,
                r * (0.12 + 0.02 * j) + Math.sin(a) * r * 0.17 + 4e-3 * Math.sin(a * 14)
              ),
              clamp01(b + 0.014),
              0.36
            ]);
          }
          strand(mainId(g), pts, [g.rgb], 0.7);
        }
        for (let j = 0; j < 5 + Math.sqrt(bulk(n)); j++) {
          const pts = [], cols = [], l = (hash(j + i * 5) - 0.5) * 0.7, L = r * (1.3 + hash(j) * 1.1);
          for (let q = 0; q <= 26; q++) {
            const u = q / 26;
            pts.push([
              ...rot(l * r * (1 - u * 0.4) + Math.sin(u * 9 + j * 2) * r * 0.1 * (0.3 + u), r * 0.1 + L * u),
              clamp01(b + u * 0.03),
              0.36 + u * 0.5
            ]);
            cols.push(dimColor(g.rgb, 1 - u * 0.8));
          }
          strand(mainId(g), pts, cols, 0.8);
        }
        g.c.forEach((c, k) => {
          const l = n === 1 ? 0 : (k / (n - 1) - 0.5) * 1.86, L = 0.1 + 0.032 * Math.sqrt(bulk(n)) + 0.17 * magnitude(commits[c]) - 0.05, ph = hash(c) * 6;
          let tip = [];
          for (let j = 0; j < threadsPer(2); j++) {
            const pts = [], cols = [];
            for (let q = 0; q <= 30; q++) {
              const u = q / 30;
              pts.push([
                ...rot(
                  l * r * (1 - 0.18 * u) + (6e-3 + 0.012 * u) * Math.sin(u * 7 + ph + j * 0.5),
                  r * 0.12 + L * u
                ),
                clamp01(commits[c].at + u * 0.02),
                0.36 + u * 0.8
              ]);
              cols.push(dimColor(commits[c].rgb, 1 - u * 0.45));
            }
            tip = pts[30];
            strand(commits[c].id, pts, cols, 0.6);
          }
          placeCommit(c, tip[0], tip[1], 1.16);
        });
        if (g.from >= 0 && g.from !== i) {
          const p = P[g.from], py = p[1] - R[g.from] * 0.25, e = rot(0, -r), dx = e[0] - p[0];
          for (let j = 0; j < 3; j++) {
            const pts = [], cols = [];
            for (let q = 0; q <= 36; q++) {
              const u = q / 36, z = bezier(
                [p[0], py],
                [p[0] + dx * 0.1 + (j - 1) * 0.03, py - 0.16],
                [e[0] - dx * 0.1 + (j - 1) * 0.03, e[1] - 0.16],
                e,
                u
              );
              pts.push([z[0], z[1], clamp01(b - 0.03 + u * 0.03), 0.36]);
              cols.push(dimColor(mixColor(branches[g.from].rgb, g.rgb, u), 0.7));
            }
            strand(mainId(g), pts, cols, 0.42);
          }
        }
        setBody(
          g,
          [
            [x, y - r * 0.3, 0.36],
            [...rot(0, r * 1.4), 0.5]
          ],
          r
        );
        spots[i] = [...rot(0, -r - 0.035), 0.36];
      });
    }
  };

  // src/forms/neurons.ts
  var neurons = {
    name: "Neurons",
    read: "Each cell is a branch, sized by its work. Every dendrite is a commit, and signals run from each branch to the ones it led to.",
    build(strand) {
      const R = branches.map((g) => 0.088 + 0.021 * Math.sqrt(bulk(g.c.length))), P = settle(R, {
        tx: (g) => -0.95 + 1.9 * ageOf(g),
        ty: (g) => Math.sin(ageOf(g) * TAU) * 0.5,
        gap: 0.045
      });
      branches.forEach((g, i) => {
        const n = g.c.length, [x, y] = P[i], rs = 0.018 + 82e-4 * Math.sqrt(bulk(n)), b = birthOf(g), kids = g.kids.map((k) => Math.atan2(P[k][1] - y, P[k][0] - x));
        for (let j = 0; j < 22 + bulk(n) * 0.5; j++) {
          const rr = rs * (0.35 + 0.65 * Math.sqrt(hash(j + i * 9))), ph = hash(j * 3 + i) * TAU, pts = [];
          for (let q = 0; q <= 36; q++) {
            const a = q / 36 * TAU, w = rr * (1 + 0.16 * Math.sin(3 * a + ph) + 0.08 * Math.sin(5 * a - ph * 2));
            pts.push([x + Math.cos(a) * w, y + Math.sin(a) * w, clamp01(b + q / 36 * 0.012), 0.12]);
          }
          strand(mainId(g), pts, [mixColor(g.rgb, [1, 1, 1], 0.18)], 0.5);
        }
        if (g.from >= 0 && g.from !== i) {
          const p = P[g.from], d = Math.hypot(x - p[0], y - p[1]), nx = -(y - p[1]) / d, ny = (x - p[0]) / d, bend = (hash(i + 3) - 0.5) * 0.5 * d;
          for (let j = 0; j < 8; j++) {
            const f = j / 7 - 0.5, pts = [], cols = [];
            for (let q = 0; q <= 44; q++) {
              const u = q / 44, z = bezier(
                p,
                [p[0] + (x - p[0]) * 0.3 + nx * bend, p[1] + (y - p[1]) * 0.3 + ny * bend],
                [p[0] + (x - p[0]) * 0.7 + nx * bend, p[1] + (y - p[1]) * 0.7 + ny * bend],
                [x, y],
                u
              ), o = f * 0.02 * (1 - Math.sin(Math.PI * u) * 0.72) + 4e-3 * Math.sin(u * 11 + j * 2.1) * Math.sin(Math.PI * u);
              pts.push([z[0] + nx * o, z[1] + ny * o, clamp01(b - 0.03 + u * 0.03), 0.12]);
              cols.push(mixColor(branches[g.from].rgb, g.rgb, u));
            }
            strand(mainId(g), pts, cols, 0.7);
          }
        }
        g.c.forEach((c, k) => {
          let a = k * 2.39996 + hash(i) * 6;
          if (n < 4) a = k / n * TAU + hash(i) * 6;
          for (const t of kids) {
            const d = Math.atan2(Math.sin(a - t), Math.cos(a - t));
            if (Math.abs(d) < 0.16) a += 0.2 * Math.sign(d || 1);
          }
          const len = (R[i] - rs) * (0.42 + 0.58 * magnitude(commits[c])), cu = (hash(c + 7) - 0.5) * 1.1, tip = [];
          for (let j = 0; j < threadsPer(4, 2); j++) {
            const pts = [], fork = (j - 1.5) * 0.3;
            for (let q = 0; q <= 18; q++) {
              const u = q / 18, aa = a + cu * u * u * 0.6 + (u > 0.55 ? fork * (u - 0.55) * (u - 0.55) * 4 : 0), r = rs * 0.7 + (len + rs * 0.3) * u * (j === 1 ? 1 : 0.93 + 0.05 * j), wob = 35e-4 * Math.sin(u * 13 + c + j) * u + (j - 1.5) * 22e-4 * (1 - u);
              pts.push([
                x + Math.cos(aa) * r - Math.sin(aa) * wob,
                y + Math.sin(aa) * r + Math.cos(aa) * wob,
                clamp01(commits[c].at + u * 0.012),
                0.12 + u * 0.05
              ]);
            }
            if (j === 1) tip.push(...pts[18]);
            strand(commits[c].id, pts, [commits[c].rgb], 0.62);
          }
          placeCommit(c, tip[0], tip[1], 0.17);
        });
        setBody(
          g,
          [
            [x, y, 0.12],
            [x + 1e-3, y, 0.12]
          ],
          R[i] * 0.8
        );
        spots[i] = [x, y + R[i] + 0.03, 0.12];
      });
    }
  };

  // src/forms/vine.ts
  var vine = {
    name: "Vine",
    read: "Each scroll is a branch, curling off the one it grew from. Every leaf is a commit, oldest at the outside.",
    build(strand) {
      const R = branches.map((g) => 0.062 + 0.031 * Math.sqrt(bulk(g.c.length))), P = settle(R, {
        tx: (g) => -1 + 2 * ageOf(g),
        ty: (g) => Math.sin(ageOf(g) * TAU * 1.3) * 0.45,
        gap: 0.05
      }), depth = (g) => g.from < 0 || g.from === g.i ? 0 : 1 + depth(branches[g.from]);
      branches.forEach((g, i) => {
        const n = g.c.length, r = R[i] * 0.8, [x, y] = P[i], spin = depth(g) % 2 ? 1 : -1, root = g.from < 0 || g.from === i, b = birthOf(g), end = commits[g.c[n - 1]].at, turns2 = 0.95 + 0.16 * Math.sqrt(bulk(n));
        const pp = root ? [x - r * 1.25, y + r * 2.1] : P[g.from], a0 = Math.atan2(pp[1] - y, pp[0] - x) + spin * 1.15, at = (u) => {
          const q = r * Math.pow(1 - u * 0.93, 0.92), a = a0 + spin * u * turns2 * TAU;
          return [x + Math.cos(a) * q, y + Math.sin(a) * q];
        };
        const e = at(0), e2 = at(4e-3), l = Math.hypot(e2[0] - e[0], e2[1] - e[1]), tan = [(e2[0] - e[0]) / l, (e2[1] - e[1]) / l], pr = root ? 0 : R[i === g.from ? 0 : g.from] * 0.8, dir = Math.atan2(y - pp[1], x - pp[0]), ps = root ? 1 : depth(branches[g.from]) % 2 ? 1 : -1, sa = dir - ps * 1.1, s = root ? pp : [pp[0] + Math.cos(sa) * pr, pp[1] + Math.sin(sa) * pr], st = root ? [-0.25, -0.97] : [-Math.sin(sa) * ps, Math.cos(sa) * ps], D0 = Math.hypot(e[0] - s[0], e[1] - s[1]) * 0.45;
        const th = Math.round(7 + 3.2 * Math.sqrt(bulk(n))), from = root ? g.rgb : branches[g.from].rgb, wide = 6e-3 + 32e-4 * Math.sqrt(bulk(n));
        for (let j = 0; j < th; j++) {
          const f = (j / (th - 1) - 0.5) * 2, pts = [], cols = [], K = 26, M2 = Math.round(60 + bulk(n) * 3);
          const base = (u) => u < 0 ? bezier(
            s,
            [s[0] + st[0] * D0, s[1] + st[1] * D0],
            [e[0] - tan[0] * D0, e[1] - tan[1] * D0],
            e,
            1 + u
          ) : at(u);
          for (let q = -K; q <= M2; q++) {
            const u = q < 0 ? q / K : q / M2, h = 4e-3, A = base(Math.max(-1, u - h)), Z = base(Math.min(1, u + h)), p = base(u), dx = Z[0] - A[0], dy = Z[1] - A[1], L = Math.hypot(dx, dy) || 1, o = wide * f * (u < 0 ? 0.45 + 0.55 * (1 + u) : 1 - u * 0.75) * (0.8 + 0.35 * Math.sin(u * 7 + j * 1.7));
            pts.push([
              p[0] - dy / L * o,
              p[1] + dx / L * o,
              clamp01(u < 0 ? b - 0.02 * -u : b + (end - b + 0.012) * u),
              0.05
            ]);
            cols.push(u < 0 ? mixColor(from, colAt(g.c, 0), 1 + u) : colAt(g.c, u));
          }
          strand(mainId(g), pts, cols, 0.62);
        }
        g.c.forEach((c, k) => {
          const u = (k + 0.6) / (n + 0.4) * 0.9, p = at(u), q = at(u + 0.01), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, side = k % 2 ? 1 : -1, len = (0.05 + 0.085 * magnitude(commits[c])) * (1 - u * 0.6) * (n < 3 ? 1.2 : 1), nx = -dy / L * side, ny = dx / L * side, fx = dx / L * 0.8 + nx, fy = dy / L * 0.8 + ny, fl = Math.hypot(fx, fy), ax = fx / fl, ay = fy / fl;
          const leaf = threadsPer(7, 2);
          for (let j = 0; j < leaf; j++) {
            const lane = (j / (leaf - 1) - 0.5) * 2, pts = [];
            for (let i2 = 0; i2 <= 12; i2++) {
              const v = i2 / 12, w = len * 0.3 * lane * Math.sin(Math.PI * Math.pow(v, 0.75));
              pts.push([
                p[0] + ax * len * v - ay * w,
                p[1] + ay * len * v + ax * w,
                clamp01(commits[c].at + v * 0.012),
                0.05 + v * 0.05
              ]);
            }
            strand(commits[c].id, pts, [mixColor(commits[c].rgb, [1, 1, 1], 0.12)], 0.85);
          }
          placeCommit(c, p[0] + ax * len, p[1] + ay * len, 0.1);
        });
        setBody(
          g,
          [
            [x, y, 0.05],
            [x + 1e-3, y, 0.05]
          ],
          r * 1.02
        );
        spots[i] = [x, y + r + 0.055, 0.05];
      });
    }
  };

  // src/forms/index.ts
  var forms = { vine, neurons, flower, jellyfish, aurora };

  // src/mesh.ts
  function evenLight(V) {
    const most = 1900 * Math.min(1, Math.pow(250 / commits.length, 0.45)), cell = 0.03, wide = 128, light = new Float64Array(wide * wide), patch = (i) => {
      const x = Math.floor(V[i] / cell) + wide / 2, y = Math.floor(V[i + 1] / cell) + wide / 2;
      return x < 0 || y < 0 || x >= wide || y >= wide ? -1 : y * wide + x;
    }, glow = (i) => V[i + 9] >>> 24;
    for (let i = 0; i + 20 < V.length; i += 20) {
      const p = patch(i);
      if (p < 0 || V[i + 26] <= V[i + 6]) continue;
      light[p] += Math.hypot(V[i + 20] - V[i], V[i + 21] - V[i + 1]) * glow(i) / 255 / (cell * cell);
    }
    const at = (x, y) => light[Math.min(wide - 1, y) * wide + Math.min(wide - 1, x)];
    for (let i = 0; i < V.length; i += 10) {
      const x = Math.max(0, Math.min(wide - 1, V[i] / cell + wide / 2 - 0.5)), y = Math.max(0, Math.min(wide - 1, V[i + 1] / cell + wide / 2 - 0.5)), x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, sum = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy;
      if (sum <= most) continue;
      const dim = Math.max(1, Math.round(glow(i) * Math.pow(most / sum, 0.9)));
      V[i + 9] = (V[i + 9] & 16777215 | dim << 24) >>> 0;
    }
  }
  function buildMesh(form) {
    const V = [], I = [], pack = new DataView(new ArrayBuffer(4));
    let n = 0;
    const strand = (k, pts, cols, glow) => {
      const m = pts.length, first = n;
      for (let i = 0; i < m; i++) {
        const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)];
        let dx = b[0] - a[0], dy = b[1] - a[1];
        const l = Math.hypot(dx, dy) || 1;
        dx /= l;
        dy /= l;
        const c = cols.length === m ? cols[i] : cols[0];
        for (let j = 0; j < 3; j++) pack.setUint8(j, Math.min(255, c[j] * 255));
        pack.setUint8(3, Math.min(255, glow * 255));
        const w = pack.getUint32(0, true);
        for (const side of [-1, 1]) V.push(p[0], p[1], -dy, dx, side, p[2], i / (m - 1), p[3], k, w);
        if (i) {
          const q = first + i * 2;
          I.push(q - 2, q - 1, q, q - 1, q + 1, q);
        }
      }
      n += m * 2;
    };
    if (form) form.build(strand);
    else if (podMode)
      for (const q of pods) {
        const len = q.s1 - q.s0, n2 = Math.round(18 + 6 * Math.sqrt(bulk(q.c.length))), m = Math.round(Math.max(30, len * 2200)), j0 = pods.indexOf(q), pr = pods[j0 - 1], nx = pods[j0 + 1];
        for (let j = 0; j < n2; j++) {
          const ph = j / n2 * 6.283, pts = [], cols = [];
          for (let i = 0; i <= m; i++) {
            const u = i / m, s = q.s0 + len * u, env = 0.05 + 0.95 * Math.pow(Math.sin(Math.PI * u), 0.7), o = q.w * env * Math.sin(ph + u * (1.6 + len * 9)) * (0.82 + 0.18 * hash(j + j0 * 50));
            pts.push([...place(s, o), s, Math.abs(o) * 0.6]);
            const mix = (x, o2) => o2 ? x.map((v, z) => v + (branches[o2.g].rgb[z] - v) * 0.5) : x;
            const cu = colAt(q.c, (u - 0.12) / 0.76);
            cols.push(u < 0.03 ? mix(cu, pr) : u > 0.97 ? mix(cu, nx) : cu);
          }
          strand(q.id, pts, cols, 0.42);
        }
      }
    const byS = commits.map((c) => [repo.S(c.t), c.a]).sort((a, b) => a[0] - b[0]), TH = podMode || form ? 0 : 22, N = 2600;
    for (let j = 0; j < TH; j++) {
      const pts = [], cols = [];
      let q = 0, cur = colorOf(byS[0][1]);
      for (let i = 0; i <= N; i++) {
        const s = i / N, w = 35e-4 + 0.0125 * Math.sqrt(s), ph = j / TH * 6.283, o = w * Math.sin(s * turns * 60 * (j % 2 ? 1 : -1) * (0.75 + 0.5 * hash(j)) + ph) * (0.35 + 0.65 * hash(j + 40));
        while (q < byS.length - 1 && byS[q][0] < s) q++;
        const pick = colorOf(
          byS[Math.max(0, Math.min(byS.length - 1, q + Math.round((hash(j * 31 + (i >> 5)) - 0.5) * 70)))][1]
        );
        cur = cur.map((v, x) => v + (pick[x] - v) * 0.06);
        pts.push([...place(s, o), s, 0]);
        cols.push(cur);
      }
      strand(0, pts, cols, 0.42);
    }
    if (!form)
      for (let k = 1; k < lines.length; k++) {
        const b = lines[k], L = b.s1 - b.s0, cnt = Math.round(
          podMode ? threadsPer(6 + Math.sqrt(bulk(b.c.length)) * 3, 4) : Math.min(16, 2 + Math.sqrt(b.c.length) * 1.4)
        ), m = Math.round(Math.max(14, Math.min(260, L * (podMode ? 3e3 : 1500))));
        const own = b.c.map((c) => tint(commits[c]));
        for (let j = 0; j < cnt; j++) {
          const pts = [], f = cnt > 1 ? j / (cnt - 1) - 0.5 : 0, sp = hash(k * 7 + j) - 0.5, cols = [own[Math.floor(j / cnt * own.length)]];
          for (let i = 0; i <= m; i++) {
            const u = i / m, s = b.s0 + L * u, body = bump(b, u), base = offset(b.p, s);
            const o = base + b.h * body * (1 + f * 0.2 + sp * 0.08) + f * 0.014 * Math.sin(Math.PI * Math.min(1, u)) * Math.min(1, Math.abs(b.h) * 14) + 16e-4 * Math.sin(u * 9 + j * 2) * body;
            pts.push([...place(s, o), s, o]);
          }
          strand(
            k,
            pts,
            cols,
            Math.min(1, 0.5 + 0.14 * Math.log2(1 + b.c.length)) * (podMode ? b.o === 2 ? 0.5 : 1 : people.slot[commits[b.c[Math.floor(j / cnt * b.c.length)]].a] < 0 ? 0.5 : 1)
          );
        }
        if (!b.o)
          for (const mm of b.m.slice(0, -1)) {
            const s = lineAt(k, commits[mm].t), pts = [];
            for (let i = 0; i <= 14; i++) {
              const v = i / 14, ss = s - 4e-3 * (1 - v), o = offset(b.p, ss) + (offset(k, ss) - offset(b.p, ss)) * (1 - smoothstep(0, 1, v));
              pts.push([...place(ss, o), ss, o]);
            }
            strand(k, pts, [tint(commits[mm])], 0.6);
          }
      }
    if (podMode) evenLight(V);
    const buf = new ArrayBuffer(V.length * 4), F = new Float32Array(buf), U = new Uint32Array(buf);
    for (let i = 0; i < V.length; i++) i % 10 === 9 ? U[i] = V[i] : F[i] = V[i];
    const P = new Float32Array(commits.length * 9);
    commits.forEach((c, i) => {
      if (!form) {
        const o = offset(c.b, c.at), p = place(c.at, o);
        c.x = p[0];
        c.y = p[1];
        c.off = o;
      }
      const q = tint(c);
      P.set(
        [
          c.x,
          c.y,
          c.at,
          c.off,
          podMode ? c.id : c.b,
          ...q,
          c.lines === void 0 ? 1 : 0.55 + 1.35 * magnitude(c)
        ],
        i * 9
      );
    });
    return { buf, index: new Uint32Array(I), points: P };
  }

  // src/lens.ts
  var areas = [];
  function survivalOf(list) {
    let a = 0, b = 0;
    for (const i of list) {
      const v = facts?.alive?.[commits[i].h];
      if (v) {
        a += v[0];
        b += v[1];
      }
    }
    return b ? [a, b] : null;
  }
  function survivalNote(list) {
    const v = survivalOf(list);
    return v ? `<p>${percent(...v)} of the ${plural(v[1], "code line")} ${list.length > 1 ? "these commits" : "it"} added ${v[1] === 1 ? "is" : "are"} still in ${escapeHtml(repo.main)}.</p>` : "";
  }
  function findAreas() {
    const w = /* @__PURE__ */ new Map(), top = (p) => p.includes("/") ? p.slice(0, p.indexOf("/")) : "Top-level files";
    commits.forEach((c) => {
      const m = /* @__PURE__ */ new Map();
      (c.f || []).forEach(
        (x) => m.set(top(repo.paths[x[0]]), (m.get(top(repo.paths[x[0]])) || 0) + Math.min(400, x[1] + x[2]) + 1)
      );
      c.areas = [...m].sort((a, b) => b[1] - a[1]);
      if (c.areas[0]) w.set(c.areas[0][0], (w.get(c.areas[0][0]) || 0) + 1);
    });
    const names = [...w].sort((a, b) => b[1] - a[1]).map((x) => x[0]), shown = names.slice(0, names.length > 8 ? 7 : 8);
    areas = shown.map((n, i) => ({ n, rgb: wheel(i, shown.length), c: [] }));
    if (names.length > shown.length) areas.push({ n: "Everything else", rgb: [0.62, 0.58, 0.54], c: [] });
    commits.forEach((c) => {
      const i = c.areas[0] ? shown.indexOf(c.areas[0][0]) : -1;
      c.area = !c.areas[0] ? -1 : i >= 0 ? i : areas.length - 1;
    });
    areas.forEach((a, i) => a.c = commits.map((_, k) => k).filter((k) => commits[k].area === i));
  }
  var fadedColor = [0.27, 0.235, 0.21];
  var plainColor = [0.5, 0.48, 0.46];
  function paintLens() {
    if (view.lens === "area") findAreas();
    commits.forEach((c) => {
      const b = branches[c.g].base, v = facts?.alive?.[c.h];
      c.rgb = view.lens === "area" ? c.area < 0 ? plainColor : areas[c.area].rgb : view.lens === "life" ? v ? mixColor(
        fadedColor,
        b.map((q) => Math.min(1, q * 1.12)),
        Math.pow(v[0] / v[1], 0.7)
      ) : fadedColor : b;
    });
    branches.forEach(
      (g) => g.rgb = view.lens === "branch" ? g.base : g.c.reduce((s, i) => s.map((v, j) => v + commits[i].rgb[j] / g.c.length), [0, 0, 0])
    );
  }
  function setLens(l) {
    view.lens = l;
    paintLens();
    uploadMesh(buildMesh(forms[view.form ?? ""]));
    legend();
  }
  function legend() {
    press("#lens", (b) => b.dataset.l === view.lens);
    const css = (c) => `rgb(${c.map((v) => Math.round(v * 255))})`, el = $("people");
    if (view.lens === "area")
      el.innerHTML = areas.map(
        (a, i) => `<button type="button" data-area="${i}" aria-pressed="false"><i style="background:${css(a.rgb)}"></i>${escapeHtml(a.n)}</button>`
      ).join("");
    else if (view.lens === "life") {
      const v = survivalOf(commits.map((_, i) => i)), g = branches[0].base;
      el.innerHTML = `<p class="k"><i style="background:linear-gradient(90deg,${css(fadedColor)},${css(g)})"></i>Bright commits still live in the code. Faded ones were rewritten or removed since, only moved data, or never reached ${escapeHtml(repo.main)}.</p>${v ? `<p class="k" style="color:var(--ink)">${percent(...v)} of the code lines added to ${escapeHtml(repo.main)} are still there.</p>` : '<p class="k">Still counting.</p>'}`;
    } else
      el.innerHTML = branches.map(
        (g) => `<button type="button" data-a="${g.i}" aria-pressed="${view.pick === g.i}"><i style="background:${css(g.base)}"></i>${escapeHtml(g.n)}</button>`
      ).join("") + (repo.folded ? `<p class="k">And ${plural(repo.folded, "smaller branch")}, in the color of the branch they joined.</p>` : "");
    el.setAttribute("aria-label", view.lens === "area" ? "Areas" : "Branches");
  }
  function showArea(i) {
    clearSelection();
    const a = areas[i];
    view.marks = { list: a.c, rgb: a.rgb };
    const g = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map();
    a.c.forEach((k) => {
      g.set(commits[k].g, (g.get(commits[k].g) || 0) + 1);
      commits[k].f.forEach((x) => {
        const p = repo.paths[x[0]];
        if (!generatedFile.test(p) && (p.startsWith(a.n + "/") || !p.includes("/") && a.n === "Top-level files"))
          f.set(x[0], (f.get(x[0]) || 0) + 1);
      });
    });
    showCard(
      `<h2>${escapeHtml(a.n)}</h2><p><strong>${plural(a.c.length, "commit")}</strong> were mostly about this area.</p>${survivalNote(a.c)}<p>Worked on in ${[
        ...g
      ].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, n]) => `${branchLink(branches[k].n)} (${n})`).join(", ")}.</p>${f.size ? `<p>Busiest files:</p><ol style="margin-top:0">${[...f].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([p, n]) => fileRow(repo.paths[p], `data-file="${p}"`, `<span class="pm">${n} times</span>`)).join("")}</ol>` : ""}`
    );
  }

  // src/cards/branch.ts
  function branchNote(q) {
    if (!live) return "";
    const h = live.health, out = [];
    if (h.safe?.includes(q.n)) out.push(`Finished: everything here is already in ${escapeHtml(repo.main)}.`);
    if (q.n === live.branch) out.push("You are on this branch now.");
    const n = q.c.filter((c) => live.unpushed.includes(commits[c].h)).length;
    if (n) out.push(`${plural(n, "commit")} not pushed.`);
    const p = h.pairs?.find((p2) => p2.a === repo.main && p2.b === q.n);
    if (p)
      out.push(
        p.files.length ? `Merging it into ${escapeHtml(repo.main)} today would conflict in <button class="act" type="button" data-pair="${h.pairs.indexOf(p)}" style="margin:0">${plural(p.files.length, "file")}</button>.` : `It would merge into ${escapeHtml(repo.main)} cleanly today.`
      );
    return summaryNote(q) + (out.length ? `<p>${out.join(" ")}</p>` : "") + survivalNote(q.c) + hostNote(q.n) + branchButtons(q.n) + `<p><button class="act" type="button" data-cmp="${q.c.at(-1)}">Compare with another point</button></p>`;
  }
  function pickBranch(g, move = true) {
    if (view.cmp != null) {
      const a = view.cmp, z = last(branches[g].c);
      if (z === a) return;
      view.cmp = null;
      return showCompare(a, z);
    }
    clearInfo();
    view.pick = g;
    view.moment = view.hover = -1;
    finish();
    const q = branches[g];
    if (move) flyToIds(q.ids);
    const names = /* @__PURE__ */ new Map();
    q.c.forEach((c) => names.set(commits[c].a, (names.get(commits[c].a) || 0) + 1));
    const most = [...names].sort((a, b) => b[1] - a[1]), shown = most.length > 6 ? 5 : 6;
    const who = most.slice(0, shown).map(([a, n]) => `${escapeHtml(people.names[a])}${names.size > 1 ? ` (${n})` : ""}`).join(", ").concat(most.length > shown ? ` and ${number(most.length - shown)} more` : "");
    const firstDay = commits[q.c[0]].t, lastDay = commits[q.c[q.c.length - 1]].t, own = q.ids.filter((k) => k < lines.length), ended = own.find((k) => lines[k].o), btn = (i) => `<button class="act" type="button" data-g="${i}" style="margin:0">${escapeHtml(branches[i].n)}</button>`, refs = repo.refs.filter(([n, c]) => n !== q.n && commits[c].g === g).map((r) => escapeHtml(r[0]));
    const stretches = q.ids.length, fate = ended === void 0 ? "" : lines[ended].o === 2 ? "It was dropped and deleted, and only survives in your local git log." : "It was never merged.";
    $("card").innerHTML = `<h2>${escapeHtml(q.n)}</h2><p><strong>${plural(q.c.length, "commit")}</strong> by ${who}.</p>
   <p>${day(firstDay) === day(lastDay) ? `All on ${day(firstDay)}.` : `From ${day(firstDay)} to ${day(lastDay)}${stretches > 1 ? `, in ${stretches} stretches` : ""}.`} ${fate}</p>` + branchNote(q) + (q.from >= 0 && q.from !== g ? `<p>Grew from ${btn(q.from)}.</p>` : "") + (q.kids.length ? `<p>Led to ${q.kids.map(btn).join(", ")}.</p>` : "") + (refs.length ? `<p>Also resting on its commits: ${refs.join(", ")}.</p>` : "") + `<ol>${q.c.slice(-7).reverse().map(
      (c) => `<li><button type="button" data-c="${c}">${escapeHtml(commits[c].s)}<span>${sizeText(commits[c])}${day(commits[c].t)}</span></button></li>`
    ).join("")}</ol><button class="act" type="button" data-back>Back to the whole</button>`;
    $("card").hidden = false;
    $("moments").hidden = true;
    $("card").parentElement.scrollTop = 0;
    syncPressed();
    relight();
  }
  function pickLine(k, move = true) {
    if (podMode && !isFolded(k)) return pickBranch(homeOf[Math.max(k, 0)] ?? commits[lines[0].c[0]].g, move);
    if (podMode) {
      clearInfo();
      view.pick = -1;
      view.line = k;
    } else view.pick = k;
    view.moment = -1;
    view.person = -1;
    view.hover = -1;
    if (k > 0) {
      if (view.now < lines[k].s1) finish();
      if (move) flyToIds([k]);
      lineCard(k);
    } else {
      $("card").hidden = true;
      $("moments").hidden = false;
    }
    syncPressed();
    relight();
  }
  function lineCard(k) {
    const b = lines[k], who = [...new Set(b.c.map((c) => commits[c].a))].sort(
      (x, y) => b.c.filter((c) => commits[c].a === y).length - b.c.filter((c) => commits[c].a === x).length
    ), names = who.slice(0, 2).map((a) => escapeHtml(people.names[a])).join(" and ") + (who.length > 2 ? ` and ${number(who.length - 2)} more` : "");
    const swallowed = b.m.length === 1 && nest[k].length > 20, hs = [...new Map(hits[k].map((h) => [lines[h[0]].n, h])).values()].slice(0, 3);
    $("card").innerHTML = `<h2>${escapeHtml(b.n)}</h2><p><strong>${plural(b.c.length, "commit")}</strong> by ${names}.</p>
   <p>${b.f === null ? "Started from nothing" : `Left ${escapeHtml(lines[b.p].n)}`} on ${day(b.t0)} and ${b.o ? "is still out there." : `came back after ${span(b.t1 - b.t0)}${b.m.length > 1 ? `, merging ${b.m.length} times along the way` : ""}.`}${nest[k].length ? ` ${plural(nest[k].length, "branch")} grew from it.` : ""}</p>` + (swallowed ? `<p>So much grew here that this was probably ${escapeHtml(repo.main)} itself for a while, before a merge folded it back in.</p>` : "") + (hs.length ? `<p>Changed the same files at the same time as ${hs.map((h) => `<button class="act" type="button" data-k="${h[0]}" style="margin:0">${escapeHtml(lines[h[0]].n)}</button>`).join(", ")}.</p>` : "") + `<ol>${b.c.slice(-6).reverse().map(
      (c) => `<li>${escapeHtml(commits[c].s)}<span>${escapeHtml(people.names[commits[c].a])}, ${day(commits[c].t)}</span></li>`
    ).join(
      ""
    )}</ol>${b.p > 0 ? `<button class="act" type="button" data-k="${b.p}">Go to its parent</button>` : ""}<button class="act" type="button" data-back>Back to the whole</button>`;
    $("card").hidden = false;
    $("moments").hidden = true;
  }

  // src/cards/people.ts
  var crew = [];
  function showPeople() {
    clearSelection();
    const m = /* @__PURE__ */ new Map();
    commits.forEach((c, i) => {
      const p = m.get(c.a) || m.set(c.a, { a: c.a, list: [], files: /* @__PURE__ */ new Set() }).get(c.a);
      p.list.push(i);
      (c.f || []).forEach((x) => p.files.add(x[0]));
    });
    crew = [...m.values()].map((p) => ({ ...p, life: survivalOf(p.list) }));
    const mx = (f) => Math.max(1, ...crew.map(f)), parts = [
      (p) => p.list.length,
      (p) => p.files.size,
      ...facts?.alive ? [(p) => p.life?.[0] || 0] : []
    ], tops = parts.map(mx);
    crew.forEach(
      (p) => p.score = Math.round(parts.reduce((s, f, i) => s + f(p) / tops[i], 0) / parts.length * 100)
    );
    crew.sort((a, b) => b.score - a.score);
    showCard(
      `<h2>People</h2><p>The score is the average of ${facts?.alive ? "three" : "two"} things, each compared with the highest: commits${facts?.alive ? ", files touched and code lines still in use" : " and files touched"}. It measures volume, not quality or effort.</p><ol>${crew.slice(0, 30).map(
        (p, i) => `<li><button type="button" class="f" data-person="${i}"><b>${escapeHtml(people.names[p.a])}</b><span class="pm" style="font-size:16px">${p.score}</span><small>${plural(p.list.length, "commit")}, ${plural(p.files.size, "file")}${p.life ? `, ${number(p.life[0])} lines still in use` : ""}</small></button></li>`
      ).join("")}</ol>`
    );
  }
  function showPerson(i) {
    const p = crew[i];
    clearSelection();
    view.marks = { list: p.list, rgb: [1, 0.8, 0.42] };
    const g = /* @__PURE__ */ new Map();
    p.list.forEach((k) => g.set(commits[k].g, (g.get(commits[k].g) || 0) + 1));
    showCard(
      `<h2 style="font-size:27px">${escapeHtml(people.names[p.a])}</h2><p><strong>${plural(p.list.length, "commit")}</strong>, mostly on ${[
        ...g
      ].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, n]) => `${branchLink(branches[k].n)} (${n})`).join(", ")}.</p>${survivalNote(p.list)}<ol>${[...p.list].reverse().slice(0, 30).map((k) => commitRow(k)).join("")}</ol>`
    );
  }

  // src/draw/marks.ts
  function drawMarks(ink, glow, paper, z) {
    const css = (c) => `rgb(${c.map((v) => Math.round(v * (paper ? 165 : 255)))})`;
    if (news && news.list.length && view.now >= 1 && !view.marks) {
      const col = paper ? "#b06a00" : "#ffcf6b";
      pen.strokeStyle = col;
      glow(col, 14);
      pen.lineWidth = 1.6;
      pen.globalAlpha = reducedMotion ? 0.8 : 0.55 + 0.35 * Math.sin(view.t * 2.2);
      for (const i of news.list) {
        const p = spotOf(i);
        pen.beginPath();
        pen.arc(p[0], p[1], 6.5 * z, 0, 7);
        pen.stroke();
      }
      pen.globalAlpha = 1;
    }
    if (view.marks) {
      const col = css(view.marks.rgb);
      pen.fillStyle = col;
      glow(col, 14);
      for (const i of view.marks.list) {
        if (commits[i].at > view.now) continue;
        const p = spotOf(i);
        pen.beginPath();
        pen.arc(p[0], p[1], 3 + magnitude(commits[i]) * 4, 0, 7);
        pen.fill();
      }
    }
    if (view.link) {
      const [a, b] = view.link.map(spotOf), mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * 0.22, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * 0.22;
      pen.strokeStyle = ink;
      glow(ink, 12);
      pen.lineWidth = 1.7;
      pen.setLineDash([7, 7]);
      pen.lineDashOffset = -view.t * 16;
      pen.beginPath();
      pen.moveTo(...a);
      pen.quadraticCurveTo(mx, my, ...b);
      pen.stroke();
      pen.setLineDash([]);
      for (const p of [a, b]) {
        pen.beginPath();
        pen.arc(p[0], p[1], 9, 0, 7);
        pen.stroke();
      }
    }
    if (live && view.now >= 1) {
      pen.shadowBlur = 0;
      for (const h in live.notes) {
        const i = byHash.get(h);
        if (i === void 0) continue;
        const p = spotOf(i), y = p[1] - 6 * z;
        pen.strokeStyle = pen.fillStyle = ink;
        pen.lineWidth = 1.3;
        pen.beginPath();
        pen.moveTo(p[0], p[1]);
        pen.lineTo(p[0], y - 13);
        pen.stroke();
        pen.beginPath();
        pen.moveTo(p[0], y - 14);
        pen.lineTo(p[0] + 11, y - 10);
        pen.lineTo(p[0], y - 6);
        pen.fill();
      }
    }
  }
  function drawTests(paper, z) {
    const t = live?.host?.tests;
    if (!t || view.now < 1) return;
    pen.shadowBlur = 0;
    pen.lineWidth = 2;
    pen.setLineDash([]);
    for (const h in t) {
      const i = byHash.get(h), k = t[h].status;
      if (i === void 0 || k !== "success" && k !== "failed") continue;
      const p = spotOf(i), x = p[0] + 8 * z, y = p[1] + 7 * z, r = 3.2 * Math.min(z, 1.6);
      pen.strokeStyle = k === "success" ? paper ? "#1c7a43" : "#5fd08a" : paper ? "#b3322f" : "#ff6b5e";
      pen.beginPath();
      if (k === "success") {
        pen.moveTo(x - r, y);
        pen.lineTo(x - r * 0.2, y + r * 0.8);
        pen.lineTo(x + r * 1.1, y - r);
      } else {
        pen.moveTo(x - r, y - r);
        pen.lineTo(x + r, y + r);
        pen.moveTo(x + r, y - r);
        pen.lineTo(x - r, y + r);
      }
      pen.stroke();
    }
  }

  // src/draw/overlay.ts
  var budSpot = null;
  var overBud = (x, y) => !!(podMode && budSpot && Math.hypot(budSpot[0] - x, budSpot[1] - y) < 24);
  function drawOverlay() {
    const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue("--ink"), z = Math.pow(camera.z, 0.4), paper = view.paperGoal > 0, glow = (c, b) => {
      pen.shadowColor = c;
      pen.shadowBlur = paper ? 0 : b;
    };
    pen.save();
    pen.lineCap = "round";
    pen.lineJoin = "round";
    budSpot = null;
    if (view.file >= 0) {
      const cs = fileCommits(view.file).filter((i) => commits[i].at <= view.now), P = cs.map(spotOf), col = paper ? "#a8431a" : "#ffd9a0";
      if (P.length > 1) {
        const seg = (i2) => {
          const a = P[Math.max(0, i2 - 1)], b2 = P[i2], c = P[i2 + 1], d = P[Math.min(P.length - 1, i2 + 2)];
          return [
            b2[0] + (c[0] - a[0]) / 6,
            b2[1] + (c[1] - a[1]) / 6,
            c[0] - (d[0] - b2[0]) / 6,
            c[1] - (d[1] - b2[1]) / 6,
            c[0],
            c[1]
          ];
        };
        pen.beginPath();
        pen.moveTo(...P[0]);
        for (let i2 = 0; i2 < P.length - 1; i2++) pen.bezierCurveTo(...seg(i2));
        pen.strokeStyle = col;
        glow(col, 14);
        pen.globalAlpha = 0.75;
        pen.lineWidth = 1.8;
        pen.stroke();
        const u = reducedMotion ? P.length - 1 : view.t * 1.6 % (P.length - 1), i = Math.min(P.length - 2, Math.floor(u)), v = u - i, b = P[i], s = seg(i), pt = [0, 1].map(
          (k) => (1 - v) ** 3 * b[k] + 3 * (1 - v) ** 2 * v * s[k] + 3 * (1 - v) * v * v * s[k + 2] + v ** 3 * s[k + 4]
        );
        pen.globalAlpha = 1;
        pen.fillStyle = paper ? col : "#fff";
        pen.beginPath();
        pen.arc(pt[0], pt[1], 4.5, 0, 7);
        pen.fill();
      }
      pen.globalAlpha = 1;
      pen.fillStyle = col;
      cs.forEach((i, k) => {
        const x = commits[i].f.find((x2) => x2[0] === view.file);
        pen.beginPath();
        pen.arc(P[k][0], P[k][1], 2.5 + Math.log10(1 + x[1] + x[2]) * 1.7, 0, 7);
        pen.fill();
      });
    }
    drawMarks(ink, glow, paper, z);
    drawTests(paper, z);
    if (view.clash && view.clash.length === 2 && view.clashN >= 0) {
      const [a, b] = view.clash.map((g) => spotOf(last(branches[g].c))), n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / n, ny = (b[0] - a[0]) / n, bad = view.clashN > 0, strands = bad ? Math.min(9, 3 + Math.round(Math.sqrt(view.clashN))) : 2;
      for (let j = 0; j < strands; j++) {
        pen.beginPath();
        for (let q = 0; q <= 70; q++) {
          const u = q / 70, e = Math.sin(Math.PI * u), k = bad ? Math.exp(-(((u - 0.5) / 0.16) ** 2)) : 0, o = e * n * 0.14 + Math.sin(u * (bad ? 34 : 9) + j * 1.9 + view.t * (bad ? 1.3 : 0.5)) * (3 + k * 24) * e, l = k * Math.cos(u * 41 + j * 2.3 + view.t) * 20;
          pen.lineTo(
            a[0] + (b[0] - a[0]) * u + nx * o + (b[0] - a[0]) / n * l,
            a[1] + (b[1] - a[1]) * u + ny * o + (b[1] - a[1]) / n * l
          );
        }
        const col = bad ? paper ? "#b3322f" : "#ff6b5e" : paper ? "#1c7a43" : "#7fe0a4";
        pen.strokeStyle = col;
        glow(col, 10);
        pen.globalAlpha = 0.7;
        pen.lineWidth = 1.3;
        pen.stroke();
      }
      pen.globalAlpha = 1;
    }
    if (view.commit >= 0) {
      const p = spotOf(view.commit);
      pen.strokeStyle = ink;
      glow(ink, 8);
      pen.lineWidth = 1.6;
      pen.beginPath();
      pen.arc(p[0], p[1], 11 * z * 0.8 + 3, 0, 7);
      pen.stroke();
    }
    if (live && view.now >= 1) {
      pen.strokeStyle = ink;
      pen.lineWidth = 1.3;
      pen.shadowBlur = 0;
      for (const h2 of live.unpushed) {
        const i = byHash.get(h2);
        if (i === void 0) continue;
        const p = spotOf(i);
        pen.beginPath();
        pen.setLineDash([2.5, 3]);
        pen.arc(p[0], p[1], 7 * z, 0, 7);
        pen.stroke();
      }
      pen.setLineDash([]);
      for (const [h2] of live.stashes) {
        const i = byHash.get(h2);
        if (i === void 0) continue;
        const p = spotOf(i);
        pen.fillStyle = ink;
        pen.beginPath();
        pen.ellipse(p[0] + 11 * z, p[1] - 9 * z, 4.5 * z, 2.6 * z, -0.7, 0, 7);
        pen.fill();
      }
      const h = byHash.get(live.head);
      if (h !== void 0) {
        const c = commits[h], p = spotOf(h), col = `rgb(${branches[c.g].rgb.map((v) => Math.round(v * (paper ? 150 : 255)))})`, quiet = view.file >= 0 || view.clash ? 0.45 : 1;
        const beat = reducedMotion ? 0.4 : view.t * 0.85 % 1;
        pen.strokeStyle = col;
        glow(col, 12);
        for (const o of [0, 0.16]) {
          const u = beat - o;
          if (u < 0 || u > 0.8) continue;
          pen.globalAlpha = quiet * (1 - u / 0.8) * 0.9;
          pen.lineWidth = 2;
          pen.beginPath();
          pen.arc(p[0], p[1], (5 + u * 34) * z, 0, 7);
          pen.stroke();
        }
        if (live.dirty.length) {
          const o = middle(), k = unit() * camera.z, cx = o[0] - camera.x * k, cy = o[1] - camera.y * k, a = Math.atan2(p[1] - cy, p[0] - cx), len = (17 + 7 * Math.log10(1 + live.dirty.length)) * z, fl = reducedMotion ? 0.8 : 0.62 + 0.2 * Math.sin(view.t * 5.3) + 0.18 * Math.sin(view.t * 8.9 + 1), st = workSummary().st / live.dirty.length;
          budSpot = [p[0] + Math.cos(a) * len * 1.1, p[1] + Math.sin(a) * len * 1.1];
          pen.translate(p[0], p[1]);
          pen.rotate(a);
          pen.globalAlpha = quiet * fl;
          pen.lineWidth = 1.3;
          pen.strokeStyle = ink;
          glow(col, 16);
          for (let j = -3; j <= 3; j++) {
            const w = j / 3 * len * 0.42;
            pen.setLineDash(j / 6 + 0.5 < st ? [] : [3, 3.5]);
            pen.beginPath();
            pen.moveTo(4, 0);
            pen.bezierCurveTo(len * 0.4, w * 1.5, len * 1.1, w * 1.3, len * 1.6, 0);
            pen.stroke();
          }
          pen.setLineDash([]);
        }
      }
    }
    pen.restore();
  }

  // src/input.ts
  function moreCardClick(b) {
    const s = b.dataset;
    if (s.do) confirmAction(s.do, s.name);
    else if (s.sum) askSummary(b);
    else if (s.person) showPerson(+s.person);
    else if ("connect" in s) void connectHost(b);
    else return false;
    return true;
  }
  function startMore() {
    const c = $("card");
    for (const t of ["click", "keydown", "pointerover", "focusin"]) c.addEventListener(t, slotInfo);
    $("ano").onclick = () => $("ask").close();
  }
  function listen() {
    let drag = { x: 0, y: 0, moved: true, gap: 0 };
    const pts = /* @__PURE__ */ new Map();
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        const f = Math.exp(-e.deltaY * 16e-4), z = Math.max(0.5, Math.min(60, cameraGoal.z * f)), c = middle(), b = unit(), ux = (e.clientX - c[0]) / b, uy = (e.clientY - c[1]) / b;
        cameraGoal.x += ux / cameraGoal.z - ux / z;
        cameraGoal.y += uy / cameraGoal.z - uy / z;
        cameraGoal.z = z;
      },
      { passive: false }
    );
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      drag = { x: e.clientX, y: e.clientY, moved: false, gap: 0 };
    };
    canvas.onpointermove = (e) => {
      if (pts.has(e.pointerId)) {
        const o = pts.get(e.pointerId), k = unit() * cameraGoal.z;
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) drag.moved = true;
        if (pts.size === 2) {
          const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (drag.gap) cameraGoal.z = Math.max(0.5, Math.min(60, cameraGoal.z * g / drag.gap));
          drag.gap = g;
          drag.moved = true;
        } else if (drag.moved) {
          cameraGoal.x -= (e.clientX - o[0]) / k;
          cameraGoal.y -= (e.clientY - o[1]) / k;
          canvas.style.cursor = "grabbing";
        }
        return;
      }
      if (e.pointerType === "touch") return;
      view.hoverC = podMode ? nearestCommit(e.clientX, e.clientY) : -1;
      const h = nearestId(e.clientX, e.clientY);
      if (h !== view.hover) {
        view.hover = h;
        relight();
      }
      canvas.style.cursor = h > 0 || view.hoverC >= 0 || overBud(e.clientX, e.clientY) ? "pointer" : "grab";
    };
    const up = (e) => {
      pts.delete(e.pointerId);
      if (!drag.moved && e.type === "pointerup") {
        const hc = podMode ? nearestCommit(e.clientX, e.clientY) : -1;
        if (podMode && overBud(e.clientX, e.clientY)) showWork();
        else if (hc >= 0) showCommit(hc);
        else {
          const h = nearestId(e.clientX, e.clientY);
          h > 0 ? pickLine(h, camera.z < 2.5) : view.pick >= 0 || view.set ? showWhole() : 0;
        }
      }
      canvas.style.cursor = "grab";
    };
    canvas.onpointerup = canvas.onpointercancel = up;
    canvas.onpointerleave = () => {
      view.hoverC = -1;
      if (view.hover > 0) {
        view.hover = -1;
        relight();
      }
    };
    $("play").onclick = () => {
      if (!view.play && view.now >= 1) {
        view.now = 0;
        view.rate = 24;
        showWhole();
      }
      view.play = !view.play;
      syncBar();
    };
    $("time").oninput = () => {
      view.play = false;
      view.now = +$("time").value;
      syncBar();
    };
    const usePaper = (on) => {
      view.paperGoal = on ? 1 : 0;
      document.documentElement.toggleAttribute("data-paper", on);
      $("paper").textContent = on ? "Night" : "Paper";
    };
    $("paper").onclick = () => usePaper(!view.paperGoal);
    onTheme(usePaper);
    $("people").onclick = (e) => {
      const b = buttonOf(e);
      if (!b) return;
      if (b.dataset.area) return showArea(+b.dataset.area);
      const a = +b.dataset.a;
      if (podMode) return view.pick === a ? showWhole() : pickBranch(a);
      const on = view.person === a;
      showWhole();
      if (!on) {
        view.person = a;
        syncPressed();
        relight();
      }
    };
    $("moments").onclick = (e) => {
      const b = buttonOf(e);
      if (!b) return;
      const i = +b.dataset.i, m = stories[i];
      if (view.moment === i) return showWhole();
      finish();
      if (m.go) return m.go();
      if (m.k) return pickLine(m.k);
      showWhole();
      view.moment = i;
      syncPressed();
      relight();
      if (m.zoom && m.b) flyToIds(m.b);
    };
    $("card").onclick = (e) => {
      const b = buttonOf(e);
      if (!b || cardClick(b)) return;
      "back" in b.dataset ? showWhole() : b.dataset.g ? pickBranch(+b.dataset.g) : pickLine(+b.dataset.k);
    };
    const search = $("q");
    const complain = (text) => {
      search.setCustomValidity(text);
      search.reportValidity();
    };
    search.oninput = () => search.setCustomValidity("");
    search.onkeydown = (e) => {
      if (e.key !== "Enter") return;
      const v = search.value.trim().toLowerCase();
      if (!v) return;
      if (podMode) {
        const g = [
          branches.findIndex((q) => q.n.toLowerCase() === v),
          branches.findIndex((q) => q.n.toLowerCase().includes(v))
        ].find((i) => i >= 0), exact = g !== void 0 && branches[g].n.toLowerCase() === v, file = exact ? -1 : findFile(v), small = lines.findIndex(
          (b, k2) => isFolded(k2) && (b.pr === "#" + v.replace("#", "") || b.n.toLowerCase().includes(v))
        );
        if (file >= 0 && (g === void 0 || /[./]/.test(v))) followFile(file);
        else if (g !== void 0) pickBranch(g);
        else if (small > 0) {
          finish();
          pickLine(small);
        } else {
          complain("No branch or file matches that.");
        }
        return;
      }
      const f = (t) => lines.findIndex((b, k2) => k2 && t(b)), k = [
        f((b) => b.pr === v || b.pr === "#" + v),
        f((b) => b.n.toLowerCase() === v),
        f((b) => b.n.toLowerCase().includes(v))
      ].find((i) => i > 0);
      if (k) {
        finish();
        pickLine(k);
      } else {
        complain("No branch matches that.");
      }
    };
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !/TEXTAREA|INPUT/.test(e.target.tagName) && !$("diff").open && !$("ask").open)
        showWhole();
    });
    addEventListener("resize", resize);
  }

  // src/live.ts
  var facts = null;
  var lastPoll = 0;
  var live = null;
  function needLive() {
    if (!live) throw Error("The live state has not loaded yet.");
    return live;
  }
  var liveVersion = 0;
  var polling = false;
  async function poll() {
    if (document.hidden || polling) return;
    polling = true;
    try {
      const gap = Date.now() - lastPoll;
      lastPoll = Date.now();
      const s = await ask("state", {});
      if (s.repo !== repo.repo) return;
      const first = !live, sig = (s2) => JSON.stringify([s2?.health, s2?.host]), h = sig(live);
      live = s;
      if (liveVersion && s.version !== liveVersion) {
        liveVersion = s.version;
        await adoptNew(gap < 9e3);
      }
      liveVersion = s.version;
      if (first) loadSeen();
      if (s.more && s.more !== facts?.version) {
        const more = await ask("more", {});
        facts = "version" in more ? more : null;
        if (view.lens === "life") setLens("life");
        listStories();
      }
      showNow();
      if (first || h !== sig(s)) listStories();
    } catch {
    } finally {
      polling = false;
    }
  }
  async function adoptNew(watched) {
    const old = new Set(commits.map((c) => c.h)), history2 = await ask("history", {});
    load(history2);
    if (!podMode) return location.reload();
    indexHashes();
    forgetTrail();
    const form = view.form;
    podSetup();
    setForm(form, false);
    const fresh = commits.filter((c) => !old.has(c.h));
    if (watched && lastVisit) rememberWatched(fresh);
    findNew();
    if (fresh.length && !reducedMotion) {
      view.now = Math.max(0, Math.min(...fresh.map((c) => c.at)) - 0.02);
      view.rate = 60;
      view.play = true;
      syncBar();
    }
  }
  function startLive() {
    indexHashes();
    $("names").innerHTML = [
      ...branches.map((g) => g.n),
      ...(repo.paths || []).filter((p) => !generatedFile.test(p)).slice(0, 3e3)
    ].map((n) => `<option value="${escapeHtml(n)}">`).join("");
    startMore();
    $("now").onclick = showWork;
    $("since").onclick = showSince;
    $("lens").hidden = false;
    $("lens").onclick = (e) => {
      const b = buttonOf(e);
      if (b) setLens(b.dataset.l);
    };
    legend();
    $("dclose").onclick = () => $("diff").close();
    $("diff").onclick = (e) => {
      if (e.target === $("diff")) $("diff").close();
    };
    if (!new URLSearchParams(location.search).get("repo")) {
      poll();
      setInterval(poll, 4e3);
      document.addEventListener("visibilitychange", poll);
    }
  }

  // src/cards/gitlab.ts
  var testStates = {
    success: ["Tests passed", "good"],
    failed: ["Tests failed", "bad"],
    running: ["Tests are running", ""],
    pending: ["Tests are waiting", ""],
    canceled: ["Tests were canceled", ""],
    skipped: ["Tests were skipped", ""]
  };
  var requestStates = {
    opened: "Open",
    merged: "Merged",
    closed: "Closed",
    locked: "Locked"
  };
  var outLink = (url, t) => url ? `<a class="act" style="margin:0" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${t}</a>` : t;
  function testNote(h) {
    const t = live?.host?.tests?.[h];
    return t ? `<p>${outLink(t.url, `${t.status === "success" ? "\u2713 " : t.status === "failed" ? "\u2715 " : ""}${escapeHtml(testStates[t.status]?.[0] || "Tests: " + t.status)}`)}</p>` : "";
  }
  var requestRow = (m) => `<li>${outLink(m.url, `!${+m.n} ${escapeHtml(m.title)}`)}<span>${m.draft && m.state === "opened" ? "Draft" : escapeHtml(requestStates[m.state] || m.state)}, ${escapeHtml(m.src)} into ${escapeHtml(m.dst)}${m.who ? `, by ${escapeHtml(m.who)}` : ""}</span></li>`;
  function showHost() {
    const state = needLive();
    clearSelection();
    const h = state.host;
    if (!h.on)
      return showCard(
        `<h2 style="font-size:27px">Connect GitLab</h2>${h.error ? `<p><strong>${escapeHtml(h.error)}</strong></p>` : ""}<p>Merge requests and test results state on ${escapeHtml(h.host)}. To show them here:</p><p>1. In GitLab, open your profile settings and make an access token with only the <strong>read_api</strong> permission.</p>${inVsCode ? '<p>2. <button class="act" type="button" data-connect style="margin:0">Paste the token</button> in the box VS Code opens.</p>' : inDesktop ? '<p>2. <label for="token">Paste the token here:</label><input id="token" type="password" autocomplete="off"><button class="act" type="button" data-connect>Save token</button></p>' : `<p>2. In a terminal, in this app's folder, run this and paste the token there:</p><p><code>node serve.js --gitlab-token ${escapeHtml(state.path)}</code></p>`}<p>It is saved in a file only you can read, and sent only to ${escapeHtml(h.host)}.${h.plain ? " That address has no encryption, so use this on a network you trust." : ""}</p>`
      );
    const t = Object.entries(h.tests ?? {}), bad = t.filter((x) => x[1].status === "failed").map((x) => byHash.get(x[0])).filter((i) => i !== void 0), open = (h.mrs ?? []).filter((m) => m.state === "opened"), rest = (h.mrs ?? []).filter((m) => m.state !== "opened");
    view.marks = { list: t.map((x) => byHash.get(x[0])).filter((i) => i !== void 0), rgb: [0.8, 0.8, 0.8] };
    showCard(
      `<h2 style="font-size:27px">Merge requests</h2><p>${open.length ? `${number(open.length)} open.` : "None are open."} ${t.length ? `Tests ran on ${plural(t.length, "commit")}.` : "No test runs were found in GitLab."}</p><ol>${open.map(requestRow).join("")}${rest.slice(0, 30).map(requestRow).join("")}</ol>${bad.length ? `<p>Tests failed on:</p><ol>${bad.map((i) => commitRow(i)).join("")}</ol>` : ""}`
    );
  }
  async function connectHost(b) {
    const box = document.querySelector("#token");
    try {
      await ask("connect", box ? { token: box.value } : {});
      if (box) b.parentElement.textContent = "Saved. Merge requests show up in a few seconds.";
    } catch (e) {
      b.textContent = messageOf(e);
    }
  }
  function hostNote(n) {
    const l = (live?.host?.mrs || []).filter((m) => m.src === n);
    return l.length ? `<ol>${l.map(requestRow).join("")}</ol>` : "";
  }

  // src/cards/heavy.ts
  function showHeavy() {
    if (!facts?.heavy) return;
    const { heavy, total, gone } = facts;
    const l = [...new Set(heavy.map((h) => byHash.get(h.c)).filter((i) => i !== void 0))];
    clearSelection();
    view.marks = { list: l, rgb: [1, 0.62, 0.4] };
    showCard(
      `<h2 style="font-size:27px">The heaviest files</h2><p>All versions of all files take ${fileSize(total)}.${gone > 1e6 ? ` ${fileSize(gone)} of that is old versions or deleted files that ${escapeHtml(repo.main)} no longer uses.` : ""}</p><ol>${heavy.slice(0, 20).map((h) => {
        const i = byHash.get(h.c);
        return fileRow(
          h.path,
          i === void 0 ? "disabled" : `data-c="${i}"`,
          `<span class="pm">${fileSize(h.size)}</span>`,
          `${folderOf(h.path)}${h.here ? "" : " (no longer used)"}`
        );
      }).join("")}</ol><p>Click one to see the commit that added it.</p>`
    );
  }

  // src/cards/merge.ts
  function showClash(p) {
    const pairs = needLive().health.pairs ?? [];
    clearInfo();
    view.pick = view.moment = view.hover = -1;
    finish();
    const gs = [branchNamed(p.a), branchNamed(p.b)].filter((g) => g >= 0);
    view.clash = gs;
    view.clashN = p.files.length;
    flyTo(0, 0, 1);
    const rest = pairs.filter((q) => q !== p);
    showCard(`<h2 style="font-size:24px">If ${escapeHtml(p.b)} met ${escapeHtml(p.a)}</h2><p>${p.files.length ? `Merging them today would conflict in <strong>${plural(p.files.length, "file")}</strong>.` : "They would merge cleanly today."}</p>
   <ol>${p.files.slice(0, 40).map((f) => {
      const i = repo.paths.indexOf(f);
      return i >= 0 ? fileRow(f, `data-file="${i}"`, "") : `<li>${escapeHtml(f)}</li>`;
    }).join("")}</ol>
   ${rest.length ? `<p>Other pairs:</p><ol style="margin-top:0">${rest.sort((x, y) => y.files.length - x.files.length).map(
      (q) => `<li><button type="button" data-pair="${pairs.indexOf(q)}">${escapeHtml(q.b)} and ${escapeHtml(q.a)}<span>${q.files.length ? plural(q.files.length, "conflict") : "Clean"}</span></button></li>`
    ).join("")}</ol>` : ""}`);
  }
  function showSafe() {
    const state = needLive();
    clearInfo();
    view.pick = view.moment = view.hover = -1;
    finish();
    const s = state.health.safe;
    view.clash = s.map(branchNamed).filter((g) => g >= 0);
    view.clashN = -1;
    flyTo(0, 0, 1);
    showCard(
      `<h2 style="font-size:26px">Finished branches</h2><p>Everything on these is already in ${branchLink(repo.main)}. Deleting the names on this computer would lose no commits.</p><ol>${s.map((n) => {
        const g = branchNamed(n);
        return g >= 0 ? `<li><button type="button" data-g="${g}">${escapeHtml(n)}<span>${plural(branches[g].c.length, "commit")}</span></button>${deleteButton(n)}</li>` : `<li>${escapeHtml(n)}<span>No commits of its own</span>${deleteButton(n)}</li>`;
      }).join("")}</ol>`
    );
  }

  // src/cards/notes.ts
  var noteBox = (h) => `<p><label for="note">Your note</label><textarea id="note" maxlength="2000" placeholder="Only saved on this computer">${escapeHtml(needLive().notes[h] || "")}</textarea><button class="act" type="button" data-note="${h}">Save note</button></p>`;
  async function saveNote(h) {
    const state = needLive();
    const b = document.querySelector("[data-note]"), text = $("note").value;
    b.textContent = "Saving\u2026";
    try {
      state.notes = (await ask("note", { c: h, text })).notes;
      b.textContent = text.trim() ? "Saved" : "Removed";
      listStories();
      setTimeout(() => b.textContent = "Save note", 1800);
    } catch (e) {
      b.textContent = "Not saved. Try again";
    }
  }
  function showNotes() {
    const state = needLive();
    const l = Object.keys(state.notes).filter((h) => byHash.has(h)).map((h) => byHash.get(h));
    clearSelection();
    view.marks = { list: l, rgb: [1, 0.86, 0.6] };
    showCard(
      `<h2>Your notes</h2><ol>${l.sort((a, b) => commits[b].at - commits[a].at).map((i) => commitRow(i, escapeHtml(state.notes[commits[i].h]))).join("")}</ol>`
    );
  }

  // src/stories.ts
  function moreStories() {
    const m = [], h = live?.host;
    if (h?.host) {
      const o = (h.mrs || []).filter((x) => x.state === "opened").length, f = Object.values(h.tests || {}).filter((x) => x.status === "failed").length;
      m.push(
        h.on ? {
          t: "Merge requests",
          d: `${number(o)} open. ${f ? `Tests failed on ${plural(f, "commit")}.` : "No failed tests."}`,
          go: showHost
        } : { t: "Connect GitLab", d: h.error || "Show merge requests and test results.", go: showHost }
      );
    }
    const a = activity();
    m.push(
      {
        t: "When the work happened",
        d: `${a.best[0] > 1 ? `Longest streak: ${plural(a.best[0], "day")}. ` : ""}Busiest day: ${plural(a.days.get(a.top).length, "commit")}.`,
        go: showActivity
      },
      {
        t: "People",
        d: `${plural(new Set(commits.map((c) => c.a)).size, "person")}, scored by volume of work.`.replace(
          "persons",
          "people"
        ),
        go: showPeople
      }
    );
    return m;
  }
  function infoStories() {
    const m = [];
    if (live?.health?.pairs) {
      const bad = live.health.pairs.filter((p) => p.files.length).sort((a, b) => +(b.a === repo.main) - +(a.a === repo.main) || b.files.length - a.files.length);
      if (bad.length)
        m.push({
          t: "Merge forecast",
          d: `${bad[0].b} would clash with ${bad[0].a} in ${plural(bad[0].files.length, "file")}.`,
          go: () => showClash(bad[0])
        });
      if (live.health.safe.length)
        m.push({
          t: "Safe to delete",
          d: `${plural(live.health.safe.length, "branch")} already merged into ${repo.main}.`,
          go: showSafe
        });
    }
    if (live && Object.keys(live.notes).length)
      m.unshift({
        t: "Your notes",
        d: `${plural(Object.keys(live.notes).length, "note")} pinned to commits.`,
        go: showNotes
      });
    if (facts?.heavy?.length)
      m.push({
        t: "The heaviest files",
        d: `History holds ${fileSize(facts.total)}, led by ${fileName(facts.heavy[0].path)}.`,
        go: showHeavy
      });
    if (repo.paths?.length) {
      const n = repo.paths.map(() => 0);
      commits.forEach((c) => c.f && c.f.forEach((x) => n[x[0]]++));
      let b = -1;
      n.forEach((v, i) => {
        if (!generatedFile.test(repo.paths[i]) && (b < 0 || v > n[b])) b = i;
      });
      if (b >= 0 && n[b] > 2)
        m.push({
          t: "The busiest file",
          d: `${fileName(repo.paths[b])} changed in ${number(n[b])} commits. Follow its path.`,
          go: () => followFile(b)
        });
    }
    if (live) m.push(...moreStories());
    return m;
  }
  function listStories() {
    stories = podMode ? branchStories() : lineStories();
    $("moments").innerHTML = stories.map(
      (m, i) => `<button type="button" data-i="${i}" aria-pressed="${i === view.moment}"><b>${escapeHtml(m.t)}</b><small>${escapeHtml(m.d)}</small></button>`
    ).join("");
  }
  var stories = [];
  function branchStories() {
    const m = [], ids = (gs2) => [...new Set(gs2)].flatMap(idsOfBranch), days = {};
    commits.forEach((c) => (days[day(c.t)] ??= []).push(c));
    const [d0, cs] = Object.entries(days).sort(
      (a, b) => new Set(b[1].map((c) => c.g)).size - new Set(a[1].map((c) => c.g)).size || b[1].length - a[1].length
    )[0], gs = new Set(cs.map((c) => c.g));
    if (gs.size > 2)
      m.push({
        t: `${gs.size} branches in one day`,
        d: `${plural(cs.length, "commit")} on ${d0}.`,
        b: [...new Set(cs.map((c) => c.id))],
        zoom: 1
      });
    const by = (o) => lines.map((_, k) => k).filter((k) => lines[k].o === o), name = (ks) => {
      const names = [...new Set(ks.map((k) => isFolded(k) ? lines[k].n : branches[homeOf[k]].n))];
      return names.length > 3 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more` : names.join(" and ");
    }, lost = by(2), open = by(1);
    if (lost.length)
      m.push({
        t: "Tried and dropped",
        d: `${name(lost)}. Deleted, but still in your local git log.`,
        b: lost,
        zoom: 1
      });
    if (open.length)
      m.push({
        t: "Never merged",
        d: `${name(open)}, last touched ${day(commits[lines[open[0]].c[lines[open[0]].c.length - 1]].t)}.`,
        b: open,
        zoom: 1
      });
    const spine = lines[0].c;
    let gap = 0, gi = 0;
    for (let i = 1; i < spine.length; i++) {
      const v = commits[spine[i]].t - commits[spine[i - 1]].t;
      if (v > gap) {
        gap = v;
        gi = i;
      }
    }
    if (gap > 14 * 86400)
      m.push({
        t: "The long silence",
        d: `${span(gap)} without a commit here, from ${day(commits[spine[gi - 1]].t)}.`,
        b: [commits[spine[gi]].id]
      });
    const base = repo.refs.find((r) => /^(main|master)$/.test(r[0]));
    if (base && last(lines[0].c) !== base[1]) {
      const seen = /* @__PURE__ */ new Set(), st = [base[1]];
      while (st.length) {
        const c = st.pop();
        if (seen.has(c)) continue;
        seen.add(c);
        st.push(...commits[c].par);
      }
      const tip = /* @__PURE__ */ new Set(), s2 = [last(lines[0].c)];
      while (s2.length) {
        const c = s2.pop();
        if (tip.has(c)) continue;
        tip.add(c);
        s2.push(...commits[c].par);
      }
      const n = [...tip].filter((c) => !seen.has(c)).length;
      if (n > 5)
        m.push({
          t: `Where ${base[0]} stopped`,
          d: `Local ${base[0]} is ${number(n)} commits behind ${repo.main}.`,
          b: idsOfBranch(commits[base[1]].g)
        });
    }
    m.unshift(...infoStories());
    const big = [...people.names.keys()].filter((a) => !isBot(people.names[a])).sort((a, b) => people.count[b] - people.count[a])[1];
    if (big !== void 0)
      m.push({
        t: `${people.names[big]}\u2019s part`,
        d: `${number(people.count[big])} of ${number(commits.length)} commits, on the lit branches.`,
        b: ids(commits.filter((c) => c.a === big).map((c) => c.g))
      });
    return m;
  }
  function lineStories() {
    const by = {};
    commits.forEach((c) => {
      const y = new Date(c.t * 1e3).getUTCFullYear();
      (by[y] ??= {})[c.a] = (by[y][c.a] || 0) + 1;
    });
    const lead = [];
    for (const [y, o] of Object.entries(by)) {
      const most = Object.entries(o).filter(([a]) => !isBot(people.names[+a])).sort((a, b) => b[1] - a[1])[0];
      if (most) lead.push([+y, +most[0]]);
    }
    const during = (a, b, who) => lines.map((_, k) => k).filter(
      (k) => k && lines[k].t1 >= a && lines[k].t1 < b && (who === void 0 || lines[k].c.some((c) => commits[c].a === who))
    ), ys = (y) => Date.UTC(y, 0, 1) / 1e3, m = [];
    const eras = [];
    for (const [y, a] of lead) {
      const l = eras[eras.length - 1];
      if (l && l.a === a) l.y1 = y;
      else eras.push({ a, y0: y, y1: y });
    }
    eras.sort((p, q) => q.y1 - q.y0 - (p.y1 - p.y0)).slice(0, 3).sort((p, q) => p.y0 - q.y0).forEach(
      (e, i) => m.push({
        t: i ? `${people.names[e.a]} takes over` : `${people.names[e.a]} begins`,
        d: e.y0 === e.y1 ? `Led the work in ${e.y0}.` : `Led the work from ${e.y0} to ${e.y1 === new Date(lastTime * 1e3).getUTCFullYear() ? "today" : e.y1}.`,
        b: during(ys(e.y0), ys(e.y1 + 1), e.a)
      })
    );
    const one = lines.map((_, k) => k).filter((k) => k && lines[k].m.length === 1), big = [...one].sort((a, b) => nest[b].length - nest[a].length)[0];
    if (big && nest[big].length > 20)
      m.push({
        t: "Main loses its way",
        d: `For ${span(lines[big].t1 - lines[big].t0)}, ${number(nest[big].length)} branches grew on a side path instead.`,
        k: big
      });
    const old = one.filter((k) => k !== big).sort((a, b) => lines[b].t1 - lines[b].t0 - (lines[a].t1 - lines[a].t0))[0];
    if (old)
      m.push({
        t: "The longest way home",
        d: `${lines[old].n} came back after ${span(lines[old].t1 - lines[old].t0)}.`,
        k: old
      });
    const mo = {};
    commits.forEach((c) => {
      const q = new Date(c.t * 1e3), k = q.getUTCFullYear() * 12 + q.getUTCMonth();
      mo[k] = (mo[k] || 0) + 1;
    });
    const [bk, bn] = Object.entries(mo).sort((a, b) => b[1] - a[1])[0], Y = Math.floor(+bk / 12), M = +bk % 12, from = Date.UTC(Y, M, 1) / 1e3, to = Date.UTC(Y, M + 1, 1) / 1e3;
    const bb = during(from, to);
    if (bb.length)
      m.push({ t: "The busiest month", d: `${number(bn)} commits in ${month(from + 864e3)}.`, b: bb, zoom: 1 });
    const open = lines.map((_, k) => k).filter((k) => lines[k].o);
    if (open.length)
      m.push({
        t: open.length === 1 ? "One loose thread" : `${open.length} loose threads`,
        d: `${open.slice(0, 2).map((k) => lines[k].n).join(" and ")}${open.length > 2 ? ` and ${open.length - 2} more` : ""} not merged yet.`,
        b: open,
        zoom: 1
      });
    return m;
  }

  // src/view.ts
  function clearInfo() {
    view.commit = view.file = view.line = -1;
    view.clash = view.marks = view.link = null;
  }
  var view = {
    lens: "branch",
    cmp: null,
    hoverC: -1,
    commit: -1,
    file: -1,
    line: -1,
    clash: null,
    clashN: -1,
    marks: null,
    link: null,
    rate: 24,
    now: reducedMotion ? 1 : 0,
    play: !reducedMotion,
    t: 0,
    any: 0,
    anyGoal: 0,
    set: null,
    pick: -1,
    hover: -1,
    person: -1,
    moment: -1,
    paper: 0,
    paperGoal: 0,
    form: null
  };
  function setLight(list, level = 255) {
    view.set = list;
    view.anyGoal = list ? 1 : 0;
    if (list) {
      gpu.goal.fill(0);
      list.forEach((k) => gpu.goal[k] = level);
    }
  }
  function relight() {
    if (podMode) {
      if (view.marks) return setLight([...new Set(view.marks.list.map((i) => commits[i].id))], 75);
      if (view.file >= 0) return setLight([...new Set(fileCommits(view.file).map((i) => commits[i].id))], 75);
      if (view.line > 0) return setLight([view.line]);
      if (view.clash) return setLight(view.clash.flatMap(idsOfBranch));
      if (view.hover > 0)
        return setLight(isFolded(view.hover) ? [view.hover] : idsOfBranch(homeOf[view.hover]));
      if (view.pick >= 0) return setLight(idsOfBranch(view.pick));
      const m = view.moment >= 0 ? stories[view.moment].b ?? null : null;
      return setLight(
        m && view.form && view.form !== "aurora" ? [...new Set(m.map((k) => homeOf[k]))].flatMap(idsOfBranch) : m
      );
    }
    if (view.hover > 0 && view.hover !== view.pick) return setLight([view.hover]);
    if (view.pick > 0) {
      const kin = [view.pick];
      const down = (k) => nest[k].forEach((c) => {
        kin.push(c);
        down(c);
      });
      down(view.pick);
      return setLight(kin);
    }
    const lit = view.moment >= 0 && stories[view.moment].b;
    if (lit) return setLight(lit);
    if (view.person >= 0)
      return setLight(
        lines.map((_, k) => k).filter((k) => k && lines[k].c.some((c) => commits[c].a === view.person))
      );
    setLight(null);
  }
  var finish = () => {
    view.now = 1;
    view.play = false;
    syncBar();
  };
  function syncBar() {
    $("play").textContent = view.play ? "Pause" : view.now >= 1 ? "Regrow" : "Grow";
    $("time").value = String(view.now);
    $("year").textContent = podMode ? new Date(repo.T(view.now) * 1e3).toLocaleDateString("en-US", {
      month: "short",
      ...longHistory() ? { year: "numeric" } : { day: "numeric" }
    }) : String(new Date(repo.T(view.now) * 1e3).getUTCFullYear());
  }

  // src/cards/compare.ts
  var pointName = (i) => {
    const r = repo.refs.find((r2) => r2[1] === i);
    return r ? r[0] : commits[i].h;
  };
  function startCompare(i) {
    clearSelection();
    view.cmp = i;
    view.commit = i;
    const tip = last(lines[0].c);
    showCard(
      `<h2 style="font-size:25px">Compare ${escapeHtml(pointName(i))}</h2><p>${escapeHtml(commits[i].s)}</p><p>Now pick the other point: click any commit or branch, or search for one.</p>${tip !== i ? `<ol>${commitRow(tip, `The latest on ${escapeHtml(repo.main)}`)}</ol>` : ""}`
    );
  }
  async function showCompare(a, b) {
    if (commits[a].t > commits[b].t || commits[a].t === commits[b].t && a > b) [a, b] = [b, a];
    clearSelection();
    view.link = [a, b];
    view.clash = [.../* @__PURE__ */ new Set([commits[a].g, commits[b].g])];
    view.clashN = -1;
    const title = `<h2 style="font-size:24px">${escapeHtml(pointName(a))} to ${escapeHtml(pointName(b))}</h2>`, mine = view.link;
    showCard(title + "<p>Comparing\u2026</p>");
    try {
      const j = await ask("compare", { a: commits[a].h, b: commits[b].h });
      if (view.link !== mine) return;
      const fs = j.files.sort((x, y) => (y[1] || 0) + (y[2] || 0) - (x[1] || 0) - (x[2] || 0)), code = fs.filter((f) => !generatedFile.test(f[0])), list = code.length ? code : fs;
      showCard(`${title}<p>${j.left ? `They split apart: ${plural(j.left, "commit")} only on the first, ${number(j.right)} only on the second.` : `${plural(j.right, "commit")} apart, in a straight line.`}</p>
     <p>${fs.length ? `${plural(fs.length, "file")} differ ${plusMinus(
        fs.reduce((s, f) => s + (f[1] || 0), 0),
        fs.reduce((s, f) => s + (f[2] || 0), 0)
      )}` : "The files are identical."} Changes in line endings are left out.</p><ol>${list.slice(0, 60).map(
        (f) => fileRow(
          f[0],
          `data-diff="${commits[a].h}..${commits[b].h}" data-path="${escapeHtml(f[0])}"`,
          f[1] === null ? '<span class="pm">binary</span>' : plusMinus(f[1], f[2] ?? 0)
        )
      ).join(
        ""
      )}</ol>${fs.length > 60 || list !== fs && fs.length > list.length ? `<p>${number(fs.length - Math.min(60, list.length))} more not listed, mostly data files.</p>` : ""}<ol>${commitRow(a, "First point")}${commitRow(b, "Second point")}</ol>`);
    } catch (e) {
      showCard(`${title}<p>Could not compare them. ${escapeHtml(messageOf(e))}</p>`);
    }
  }

  // src/cards/commit.ts
  function showCommit(i, move = true) {
    if (view.cmp === i) return;
    if (view.cmp != null) {
      const a = view.cmp;
      view.cmp = null;
      return showCompare(a, i);
    }
    clearInfo();
    view.pick = commits[i].g;
    view.moment = view.hover = -1;
    finish();
    view.commit = i;
    const c = commits[i], fs = [...c.f || []].sort((a, b) => b[1] + b[2] - a[1] - a[2]);
    if (move) flyTo(c.x, c.y, Math.max(camera.z, 3.2));
    const extra = live && live.unpushed.includes(c.h) ? "<p>Only on this computer. It has not been pushed.</p>" : "";
    showCard(`<h2 style="font-size:22px">${escapeHtml(c.s)}</h2><p>${escapeHtml(people.names[c.a])}, ${day(c.t)}<br>${c.h} on ${isFolded(c.id) ? `<button class="act" type="button" data-k="${c.id}" style="margin:0">${escapeHtml(madeOn(i))}</button>` : branchLink(branches[c.g].n)}</p>${extra}${testNote(c.h)}${survivalNote([i])}${live ? noteBox(c.h) : ""}${live ? `<p><button class="act" type="button" data-cmp="${i}">Compare with another point</button></p>` : ""}
   ${fs.length ? `<p>${plural(fs.length, "file")} changed ${plusMinus(c.add, c.del)}</p><ol>${fs.slice(0, 40).map(
      (x) => fileRow(repo.paths[x[0]], `data-diff="${c.h}" data-p="${x[0]}"`, plusMinus(x[1], x[2]))
    ).join("")}</ol>${fs.length > 40 ? `<p>And ${number(fs.length - 40)} more.</p>` : ""}` : `<p>${c.par.length > 1 ? "A merge. Its changes are in the commits it brought together." : "No files changed."}</p>`}`);
  }

  // src/cards/diff.ts
  async function showDiff(c, path, f) {
    const d = $("diff");
    $("dtitle").textContent = fileName(path.replace(/\/$/, ""));
    $("dsub").textContent = `${path}${c === "work" ? ", not committed yet" : `, in ${c}`}`;
    $("dbody").textContent = "Loading\u2026";
    $("dfollow").hidden = f === void 0 || f < 0;
    $("dfollow").onclick = () => {
      d.close();
      if (f !== void 0) followFile(f);
    };
    $("dopen").hidden = !inVsCode;
    $("dopen").onclick = async () => {
      try {
        await ask("open", { c, f: path });
        d.close();
      } catch (e) {
        $("dsub").textContent = messageOf(e);
      }
    };
    d.showModal();
    try {
      const j = await ask("diff", { c, f: path }), all = j.diff.split("\n"), start2 = all.findIndex((l) => l.startsWith("@@")), lines2 = start2 > 0 ? all.slice(start2) : all.filter((l) => !/^(index|diff|---|\+\+\+) /.test(l)), box = document.createDocumentFragment();
      for (const l of lines2.slice(0, 4e3)) {
        const s = document.createElement("span");
        s.textContent = l || " ";
        s.className = l[0] === "+" ? "a" : l[0] === "-" ? "d" : l[0] === "@" ? "h" : "";
        box.append(s);
      }
      if (j.cut || lines2.length > 4e3) {
        const s = document.createElement("span");
        s.className = "h";
        s.textContent = "The rest is too long to show here.";
        box.append(s);
      }
      $("dbody").replaceChildren(box);
      if (!j.diff.trim()) $("dbody").textContent = "No text changes to show.";
      $("dbody").scrollTop = 0;
    } catch (e) {
      $("dbody").textContent = `Could not load this change. ${messageOf(e)}`;
    }
  }

  // src/cards/card.ts
  var commitRow = (i, right) => `<li><button type="button" data-c="${i}">${escapeHtml(commits[i].s)}<span>${right ?? `${sizeText(commits[i])}${escapeHtml(madeOn(i))}, ${day(commits[i].t)}`}</span></button></li>`;
  function clearSelection() {
    clearInfo();
    view.cmp = null;
    view.pick = view.moment = view.hover = -1;
    finish();
    flyTo(0, 0, 1);
  }
  function showCard(html) {
    $("card").innerHTML = html + '<p><button class="act" type="button" data-back>Back to the whole</button></p>';
    $("card").hidden = false;
    $("moments").hidden = true;
    $("card").parentElement.scrollTop = 0;
    syncPressed();
    relight();
  }
  var fileRow = (p, attr, right, sub) => `<li><button type="button" class="f" ${attr}><b>${escapeHtml(fileName(p))}</b>${right}<small>${escapeHtml(sub ?? folderOf(p))}</small></button></li>`;
  var branchLink = (n) => {
    const g = branches.find((q) => q.n === n);
    return g ? `<button class="act" type="button" data-g="${g.i}" style="margin:0">${escapeHtml(n)}</button>` : escapeHtml(n);
  };
  function cardClick(b) {
    const s = b.dataset;
    if (moreCardClick(b)) return true;
    if (s.cmp) startCompare(+s.cmp);
    else if (s.note) saveNote(s.note);
    else if ("seen" in s) markSeen();
    else if (s.diff) {
      const p = s.path ?? repo.paths[+s.p];
      showDiff(s.diff, p, repo.paths.indexOf(p));
    } else if (s.work !== void 0) showDiff("work", s.work, repo.paths.indexOf(s.work));
    else if (s.c) showCommit(+s.c);
    else if (s.file) followFile(+s.file);
    else if (s.pair) showClash(needLive().health.pairs[+s.pair]);
    else return false;
    return true;
  }
  function syncPressed() {
    const on = podMode ? view.pick : view.person;
    press("#people", (b) => +b.dataset.a === on);
    $("people").classList.toggle("some", on >= 0);
    press("#moments", (_, i) => i === view.moment);
  }
  function showWhole() {
    view.cmp = null;
    clearInfo();
    view.pick = view.moment = view.person = view.hover = -1;
    $("card").hidden = true;
    $("moments").hidden = false;
    syncPressed();
    relight();
    flyTo(0, 0, 1);
  }

  // src/scene.ts
  function nearestCommit(mx, my) {
    const only = view.file >= 0 ? new Set(fileCommits(view.file)) : null;
    let best = -1, d = (camera.z > 2 ? 12 : 7 * Math.min(1, Math.sqrt(700 / commits.length))) ** 2;
    for (let i = 0; i < commits.length; i++) {
      const c = commits[i];
      if (c.at > view.now || only && !only.has(i)) continue;
      sway(c.x, c.y, c.off, view.t, swayed);
      const p = toScreen(swayed[0], swayed[1]), q = (p[0] - mx) ** 2 + (p[1] - my) ** 2;
      if (q < d) {
        d = q;
        best = i;
      }
    }
    return best;
  }
  var samples;
  var yearMarks = [];
  var coilText = "Each pod is a branch. Loops left the main line, and most came back.";
  var coilSamples;
  function setForm(id, grow = true) {
    const f = forms[id ?? ""] || null;
    view.form = f ? id : null;
    showWhole();
    spots.length = bodies.length = 0;
    marksAt.length = 0;
    uploadMesh(buildMesh(f));
    samples = f ? bodies : coilSamples;
    flyTo(0, 0, 1);
    Object.assign(camera, cameraGoal);
    $("sub").textContent = `${number(commits.length)} commits. ${f ? f.read : coilText}`;
    press("#forms", (b) => b.dataset.f === (view.form || "coil"));
    if (grow && !reducedMotion) {
      view.now = 0;
      view.rate = 9;
      view.play = true;
    } else finish();
    syncBar();
  }
  function nearestId(mx, my) {
    const [x, y] = toWorld(mx, my), k = unit() * camera.z;
    let best = -1, d = (13 / k) ** 2;
    for (let b = 1; b < idCount(); b++) {
      const p = samples[b];
      if (!p || !p.length) continue;
      const bx = p.box, wide = p.w || 0, m = 0.03;
      if (p[0][3] > view.now) continue;
      if (x < bx[0] - m || x > bx[2] + m || y < bx[1] - m || y > bx[3] + m) continue;
      let ax = 0, ay = 0;
      for (let i = 0; i < p.length; i++) {
        if (p[i][3] > view.now) break;
        sway(p[i][0], p[i][1], p[i][2], view.t, swayed);
        const px = swayed[0], py = swayed[1];
        if (i) {
          const dx = px - ax, dy = py - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))), e = Math.hypot(ax + dx * u - x, ay + dy * u - y), q = (Math.max(0, e - wide) + 0.12 * Math.min(e, wide)) ** 2;
          if (q < d) {
            d = q;
            best = b;
          }
        }
        ax = px;
        ay = py;
      }
    }
    return best;
  }
  function prepare() {
    yearMarks.length = 0;
    gpu.goal = new Uint8Array(gpu.lit.length);
    gpu.val = new Float32Array(gpu.lit.length);
    gpu.order = lines.map((_, k) => k).slice(1).sort((a, b) => Math.abs(lines[b].h) - Math.abs(lines[a].h));
    samples = lines.map((b, k) => {
      if (!k) return [];
      const n = Math.round(Math.max(10, Math.min(120, (b.s1 - b.s0) * 700))), p = [];
      for (let i = 0; i <= n; i++) {
        const s = b.s0 + (b.s1 - b.s0) * i / n, o = offset(k, s);
        p.push([...place(s, o), o, s]);
      }
      p.box = [
        Math.min(...p.map((q) => q[0])),
        Math.min(...p.map((q) => q[1])),
        Math.max(...p.map((q) => q[0])),
        Math.max(...p.map((q) => q[1]))
      ];
      return p;
    });
    if (podMode)
      pods.forEach((q) => {
        const p = [], n = Math.round(Math.max(8, (q.s1 - q.s0) * 260));
        for (let i = 0; i <= n; i++) {
          const s = q.s0 + (q.s1 - q.s0) * i / n;
          p.push([...place(s, 0), 0, s]);
        }
        p.w = q.w;
        p.box = [
          Math.min(...p.map((v) => v[0])) - q.w,
          Math.min(...p.map((v) => v[1])) - q.w,
          Math.max(...p.map((v) => v[0])) + q.w,
          Math.max(...p.map((v) => v[1])) + q.w
        ];
        samples[q.id] = p;
      });
    if (podMode) {
      const a = new Date(firstTime * 1e3), years = longHistory();
      let lastS = 0;
      for (let i = 1; i < 240; i++) {
        const t = Date.UTC(a.getUTCFullYear() + (years ? i : 0), years ? 0 : a.getUTCMonth() + i, 1) / 1e3;
        if (t > lastTime) break;
        const c = lines[0].c.find((c2) => commits[c2].t >= t);
        if (c === void 0) break;
        const s = commits[c].at;
        if (s - lastS > 0.03) {
          yearMarks.push([
            s,
            years ? String(new Date(t * 1e3).getUTCFullYear()) : new Date(commits[c].t * 1e3).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" })
          ]);
          lastS = s;
        }
      }
    } else
      for (let y = new Date(firstTime * 1e3).getUTCFullYear() + 1; Date.UTC(y, 0, 1) / 1e3 < lastTime; y++)
        yearMarks.push([repo.S(Date.UTC(y, 0, 1) / 1e3), String(y)]);
    document.title = repo.repo + ", a living repository";
    $("name").textContent = repo.repo;
    $("sub").textContent = `${number(commits.length)} commits and ${number(lines.length - 1)} branches by ${number(people.names.length)} people, grown from the center outward.`;
    $("people").innerHTML = people.top.map(
      (a, i) => `<button type="button" data-a="${a}" aria-pressed="false"><i style="background:${palette[i]}"></i>${escapeHtml(people.names[a])}</button>`
    ).join("") + `<span style="display:flex;align-items:center;gap:10px;color:var(--ink2)"><i style="background:${otherColor}"></i>Everyone else</span>`;
    if (podMode) {
      $("sub").textContent = `${number(commits.length)} commits, grown from the center outward. Each pod is a branch. Loops left the main line, and most came back.`;
      document.documentElement.toggleAttribute("data-pods", true);
      legend();
    }
    listStories();
    if (podMode) {
      branches.filter((g) => g.inner).forEach((g) => {
        const c = commits[g.c[0]], p = [
          [c.x, c.y, c.off, c.at],
          [c.x + 1e-3, c.y, c.off, c.at]
        ];
        p.w = 0.012;
        p.box = [c.x - 0.012, c.y - 0.012, c.x + 0.013, c.y + 0.012];
        samples[g.ids[0]] = p;
      });
      coilSamples = samples;
    }
  }
  function podSetup() {
    resizeLit(idCount());
    view.set = null;
    paintLens();
    uploadMesh(buildMesh());
    prepare();
    legend();
  }

  // src/camera.ts
  var spotOf = (i) => {
    const c = commits[i];
    sway(c.x, c.y, c.off, view.t, swayed);
    return toScreen(swayed[0], swayed[1]);
  };
  var overlay = $("ov");
  var pen = overlay.getContext("2d");
  var camera = { x: 0, y: 0, z: 1 };
  var cameraGoal = { x: 0, y: 0, z: 1 };
  var width;
  var height;
  var dpr;
  var swayed = [0, 0];
  var phone = () => width <= 860;
  var unit = () => phone() ? Math.min(width / 2.5, height * 0.27) : Math.min((width - 620) / 2.5, (height - (podMode ? 166 : 120)) / 2.12);
  var middle = () => phone() ? [width / 2, height * 0.36] : [(width - 60) / 2 + (width > 1300 ? 0 : -6), (height - (podMode ? 92 : 44)) / 2];
  var toScreen = (x, y) => {
    const k = unit() * camera.z, c = middle();
    return [(x - camera.x) * k + c[0], (y - camera.y) * k + c[1]];
  };
  var toWorld = (x, y) => {
    const k = unit() * camera.z, c = middle();
    return [(x - c[0]) / k + camera.x, (y - c[1]) / k + camera.y];
  };
  function fullView() {
    let a = 0, b = 0, c = 0, d = 0;
    for (const k in samples) {
      const q = samples[k]?.box;
      if (q) {
        a = Math.min(a, q[0]);
        b = Math.min(b, q[1]);
        c = Math.max(c, q[2]);
        d = Math.max(d, q[3]);
      }
    }
    const u = unit(), w = (phone() ? width * 0.94 : width - 580) / u, h = phone() ? 2.3 : 2.14, z = Math.min(1, w / (c - a || 1), h / (d - b || 1));
    if (podMode && z < 0.995) return [(a + c) / 2, (b + d) / 2, z * 0.97];
    const shift = (from, to, room2) => from < -room2 - 0.04 ? from + room2 : to > room2 + 0.04 ? to - room2 : 0;
    return podMode ? [shift(a, c, w / 2), shift(b, d, h / 2), 1] : [0, 0, 1];
  }
  function flyTo(x, y, z) {
    if (!x && !y && z === 1) [x, y, z] = fullView();
    cameraGoal.x = x;
    cameraGoal.y = y;
    cameraGoal.z = z;
    if (reducedMotion) Object.assign(camera, cameraGoal);
  }
  function flyToIds(ks) {
    let a = 9, b = 9, c = -9, d = -9;
    for (const k of ks) {
      const q = samples[k];
      if (!q || !q.length) continue;
      const w = q.w || 0;
      for (const p of q) {
        a = Math.min(a, p[0] - w);
        b = Math.min(b, p[1] - w);
        c = Math.max(c, p[0] + w);
        d = Math.max(d, p[1] + w);
      }
    }
    if (c < a) return;
    const z = Math.max(
      1,
      Math.min(
        16,
        Math.min(
          (width - (phone() ? 40 : 660)) / (c - a + 0.05),
          (height - (phone() ? 420 : 240)) / (d - b + 0.05)
        ) / unit()
      )
    );
    flyTo((a + c) / 2, (b + d) / 2, z);
  }
  function resize() {
    width = innerWidth;
    height = innerHeight;
    dpr = Math.min(2, devicePixelRatio || 1);
    for (const c of [canvas, overlay]) {
      c.width = width * dpr;
      c.height = height * dpr;
    }
  }

  // src/draw/labels.ts
  function drawLabels() {
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, width, height);
    if (podMode) drawOverlay();
    const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue("--ink"), ink2 = css.getPropertyValue("--ink2"), halo = css.getPropertyValue("--halo"), used = [];
    const put = (s, x, y, size, color, force, serif) => {
      pen.font = `${size}px ${serif ? '"Noto Serif Display",Didot,Palatino,Georgia,serif' : 'Lato,"Segoe UI",system-ui,sans-serif'}`;
      const w = pen.measureText(s).width, r = [x - w / 2 - 6, y - size, x + w / 2 + 6, y + 6];
      if (x < -50 || x > width + 50 || y < 0 || y > height) return false;
      if (!force && used.some((o) => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) return false;
      used.push(r);
      pen.textAlign = "center";
      pen.lineJoin = "round";
      pen.lineWidth = 3.5;
      pen.strokeStyle = halo;
      pen.globalAlpha = 0.6;
      pen.strokeText(s, x, y);
      pen.globalAlpha = 1;
      pen.fillStyle = color;
      pen.fillText(s, x, y);
      return true;
    };
    if (!phone()) {
      used.push(
        [
          width - 330,
          0,
          width,
          Math.min(
            height - 110,
            $("moments").hidden ? $("card").offsetHeight + 60 : $("moments").offsetHeight + 130
          )
        ],
        [0, 0, 300, 140],
        [0, height - 290, 240, height]
      );
    }
    used.push([0, height - (podMode ? 122 : 76), width, height]);
    if (phone()) used.push([0, 0, width, 118], [0, height * 0.69 - 152, width, height]);
    if (podMode) return podLabels(put, ink, ink2);
    const f = view.hover > 0 ? view.hover : view.pick;
    const spot = (k) => {
      const b = lines[k], s = (b.s0 + b.s1) / 2, o = offset(k, b.o ? b.s1 : s), p = place(b.o ? b.s1 : s, o + b.dir * 0.012 / Math.sqrt(camera.z));
      sway(p[0], p[1], o, view.t, swayed);
      return toScreen(swayed[0], swayed[1]);
    };
    if (f > 0) {
      let p = spot(f);
      if (p[0] < 0 || p[0] > width || p[1] < 20 || p[1] > height - 80)
        p = [Math.max(150, Math.min(width - 150, p[0])), Math.max(40, Math.min(height - 100, p[1]))];
      put(lines[f].n, p[0], p[1] - 6, 19, ink, true, true);
    }
    for (const [s, y] of yearMarks)
      if (s < view.now) {
        const p = place(s, -0.034 / Math.sqrt(camera.z)), q = toScreen(p[0], p[1]);
        put(y, q[0], q[1] + 5, 13, ink2);
      }
    const px = unit() * camera.z;
    if (camera.z > 1.8 || view.set) {
      const list = view.set && view.set.length < 40 ? view.set : camera.z > 1.8 ? gpu.order : [];
      let n = 0;
      for (const k of list) {
        if (n > 45) break;
        const b = lines[k];
        if (k === f || b.s1 > view.now + 1e-3) continue;
        if (!(view.set && view.set.length < 8) && Math.abs(b.h) * px < 22) continue;
        if (view.set && !gpu.goal[k]) continue;
        const p = spot(k);
        if (p[0] < 0 || p[0] > width || p[1] < 0 || p[1] > height) continue;
        if (put(b.n.slice(0, 34), p[0], p[1] - 3, 13, ink)) n++;
      }
    }
    if (camera.z > 5 && f > 0)
      for (const c of lines[f].c.slice(-40)) {
        const q = commits[c];
        sway(q.x, q.y, q.off, view.t, swayed);
        const p = toScreen(swayed[0], swayed[1]);
        put(q.s.slice(0, 46), p[0], p[1] + 20, 13, ink2);
      }
  }
  var branchLabelSpot = (id) => {
    const inner = branches[homeOf[id]].inner;
    if (inner && !view.form) {
      const c = commits[branches[homeOf[id]].c[0]];
      return toScreen(c.x, c.y + 0.05);
    }
    if (view.form) {
      const p2 = spots[homeOf[id]];
      sway(p2[0], p2[1], p2[2], view.t, swayed);
      return toScreen(swayed[0], swayed[1]);
    }
    if (id >= lines.length) {
      const q = pods[id - lines.length], s2 = (q.s0 + q.s1) / 2, side = -1, p2 = place(s2, side * (q.w + 0.03 / Math.sqrt(camera.z)));
      return toScreen(p2[0], p2[1]);
    }
    const b = lines[id], s = b.o ? b.s1 : b.s0 + (b.s1 - b.s0) * Math.pow(0.5, 1 / b.skew), o = offset(id, s), p = place(s, o + b.dir * 0.03 / Math.sqrt(camera.z));
    sway(p[0], p[1], o, view.t, swayed);
    return toScreen(swayed[0], swayed[1]);
  };
  function podLabels(put, ink, ink2) {
    const small = view.line > 0 ? view.line : isFolded(view.hover) ? view.hover : 0, focus = small ? -1 : view.hover > 0 ? homeOf[view.hover] : view.pick, start2 = (id) => branches[homeOf[id]].inner ? birthOf(branches[homeOf[id]]) : id >= lines.length ? pods[id - lines.length].s0 : commits[lines[id].c[0]].at;
    if (view.hoverC >= 0 || view.commit >= 0) {
      const c = commits[view.hoverC >= 0 ? view.hoverC : view.commit];
      sway(c.x, c.y, c.off, view.t, swayed);
      const p = toScreen(swayed[0], swayed[1]);
      put(
        c.s.length > 60 ? c.s.slice(0, 58) + "\u2026" : c.s,
        Math.max(200, Math.min(width - 200, p[0])),
        p[1] - 16,
        15,
        ink,
        true
      );
    }
    if (small) {
      const p = view.form ? spotOf(last(lines[small].c)) : branchLabelSpot(small);
      put(lines[small].n, Math.max(150, Math.min(width - 150, p[0])), p[1] - 10, 19, ink, true, true);
    }
    const items = [];
    branches.forEach((g, i) => {
      const list = g.ids.length < 2 ? [...g.ids] : [...g.ids].sort(
        (a, b) => (b >= lines.length ? pods[b - lines.length].c.length : lines[b].c.length) - (a >= lines.length ? pods[a - lines.length].c.length : lines[a].c.length)
      );
      if (view.form || i !== focus && camera.z < 1.7) list.length = 1;
      list.forEach((id, j) => items.push({ id, i, j, n: g.c.length }));
    });
    items.sort((a, b) => +(b.i === focus) - +(a.i === focus) || a.j - b.j || b.n - a.n);
    for (const q of items) {
      if ((view.form ? birthOf(branches[q.i]) : start2(q.id)) > view.now) continue;
      const lit = !view.set || gpu.goal[q.id];
      if (!lit) continue;
      const own = isFolded(q.id);
      if (q.id === small || own && camera.z < 1.7) continue;
      const p = branchLabelSpot(q.id);
      put(
        own ? lines[q.id].n.slice(0, 34) : branches[q.i].n,
        p[0],
        p[1] + 5,
        q.i === focus && !q.j ? 19 : 14,
        ink,
        q.i === focus && !q.j,
        q.i === focus && !q.j
      );
    }
    if (view.form) {
      for (const [x, y, t, s] of marksAt)
        if (s < view.now) {
          const q = toScreen(x, y);
          put(t, q[0], q[1], 13, ink2);
        }
    } else
      for (const [s, y] of yearMarks)
        if (s < view.now) {
          const p = place(s, (pods.find((q2) => q2.s1 >= s) || pods[0]).w + 0.045), q = toScreen(p[0], p[1]);
          put(y, q[0], q[1] + 5, 13, ink2);
        }
    if (camera.z > 2.6 && view.commit < 0 && view.file < 0) {
      commits.forEach((c) => {
        if (c.at > view.now || view.set && !gpu.goal[c.id]) return;
        sway(c.x, c.y, c.off, view.t, swayed);
        const p = toScreen(swayed[0], swayed[1]);
        if (p[0] < -50 || p[0] > width + 50 || p[1] < -20 || p[1] > height) return;
        put(c.s.length > 44 ? c.s.slice(0, 42) + "\u2026" : c.s, p[0], p[1] + 20, 13, ink2);
      });
    }
  }

  // src/main.ts
  var lastFrame = 0;
  function frame(t) {
    const dt = Math.min(0.05, (t - lastFrame) / 1e3);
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
    const c = middle(), k = unit() * camera.z;
    render({
      cx: camera.x - (c[0] - width / 2) / k,
      cy: camera.y - (c[1] - height / 2) / k,
      scale: k * dpr,
      t: view.t,
      now: view.now >= 1 ? 1.01 : view.now,
      any: view.any,
      paper: view.paper,
      zoom: camera.z,
      dpr
    });
    drawLabels();
    requestAnimationFrame(frame);
  }
  async function readHistory() {
    const example = new URLSearchParams(location.search).get("repo")?.replace(/[^\w-]/g, "");
    if (!example) return await ask("history", {});
    const r = await fetch(`${example}.json`, { cache: "no-cache" });
    if (!r.ok) throw Error("That example was not found.");
    return r.json();
  }
  async function start() {
    try {
      if (!gl) throw Error("This page needs WebGL 2, which this browser has turned off.");
      load(await readHistory());
      resize();
      initGL(buildMesh(), idCount());
      prepare();
      if (podMode) {
        $("forms").hidden = false;
        $("forms").innerHTML = [["coil", "Coil"], ...Object.entries(forms).map(([k, f]) => [k, f.name])].map(([k, name]) => `<button type="button" data-f="${k}">${name}</button>`).join("");
        $("forms").onclick = (e) => {
          const b = buttonOf(e);
          if (b) {
            history.replaceState(null, "", "#" + b.dataset.f);
            setForm(b.dataset.f);
          }
        };
        addEventListener("hashchange", () => setForm(location.hash.slice(1)));
        setForm(location.hash.slice(1));
      }
      if (podMode) startLive();
      listen();
      syncBar();
      $("msg").hidden = true;
      startFrames();
    } catch (e) {
      $("msg").textContent = messageOf(e);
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
})();
