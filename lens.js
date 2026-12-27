// Ways of seeing (branch, area, what survived), and the things you add yourself: comparisons, notes, what is new.
let X=null,NEW=null,SEEN=null,lastPoll=0,AREAS=[];
const mb=n=>n>1e9?(n/1e9).toFixed(1)+' GB':n>1e6?Math.round(n/1e6)+' MB':Math.max(1,Math.round(n/1e3))+' KB',pct=(a,b)=>a&&a/b<.01?'under 1%':Math.round(a/b*100)+'%';

function lifeOf(list){let a=0,b=0;for(const i of list){const v=X?.alive?.[C[i].h];if(v){a+=v[0];b+=v[1]}}return b?[a,b]:null}
function lifeNote(list){const v=lifeOf(list);return v?`<p>${pct(...v)} of the ${pl(v[1],'code line')} ${list.length>1?'these commits':'it'} added ${v[1]===1?'is':'are'} still in ${esc(D.main)}.</p>`:''}
function findAreas(){
  const w=new Map(),top=p=>p.includes('/')?p.slice(0,p.indexOf('/')):'Top-level files';
  C.forEach(c=>{const m=new Map();(c.f||[]).forEach(x=>m.set(top(D.paths[x[0]]),(m.get(top(D.paths[x[0]]))||0)+Math.min(400,x[1]+x[2])+1));c.areas=[...m].sort((a,b)=>b[1]-a[1]);if(c.areas[0])w.set(c.areas[0][0],(w.get(c.areas[0][0])||0)+1)});
  const names=[...w].sort((a,b)=>b[1]-a[1]).map(x=>x[0]),shown=names.slice(0,names.length>8?7:8);
  AREAS=shown.map((n,i)=>({n,rgb:wheel(i,shown.length)}));if(names.length>shown.length)AREAS.push({n:'Everything else',rgb:[.62,.58,.54]});
  C.forEach(c=>{const i=c.areas[0]?shown.indexOf(c.areas[0][0]):-1;c.area=!c.areas[0]?-1:i>=0?i:AREAS.length-1});AREAS.forEach((a,i)=>a.c=C.map((_,k)=>k).filter(k=>C[k].area===i));
}
const HUSK=[.27,.235,.21],PLAIN=[.5,.48,.46];
function paintLens(){
  if(S.lens==='area')findAreas();
  C.forEach(c=>{const b=G[c.g].base,v=X?.alive?.[c.h];c.rgb=S.lens==='area'?(c.area<0?PLAIN:AREAS[c.area].rgb):S.lens==='life'?(v?mixc(HUSK,b.map(q=>Math.min(1,q*1.12)),Math.pow(v[0]/v[1],.7)):HUSK):b});
  G.forEach(g=>g.rgb=S.lens==='branch'?g.base:g.c.reduce((s,i)=>s.map((v,j)=>v+C[i].rgb[j]/g.c.length),[0,0,0]));
}
function setLens(l){S.lens=l;paintLens();uploadMesh(buildMesh(FORMS[S.form]));legend()}
function legend(){
  document.querySelectorAll('#lens button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===S.lens));const css=c=>`rgb(${c.map(v=>Math.round(v*255))})`,el=$('people');
  if(S.lens==='area')el.innerHTML=AREAS.map((a,i)=>`<button type="button" data-area="${i}" aria-pressed="false"><i style="background:${css(a.rgb)}"></i>${esc(a.n)}</button>`).join('');
  else if(S.lens==='life'){const v=lifeOf(C.map((_,i)=>i)),g=G[0].base;el.innerHTML=`<p class="k"><i style="background:linear-gradient(90deg,${css(HUSK)},${css(g)})"></i>Bright commits still live in the code. Faded ones were rewritten or removed since, only moved data, or never reached ${esc(D.main)}.</p>${v?`<p class="k" style="color:var(--ink)">${pct(...v)} of the code lines added to ${esc(D.main)} are still there.</p>`:'<p class="k">Still counting.</p>'}`}
  else el.innerHTML=G.map(g=>`<button type="button" data-a="${g.i}" aria-pressed="${S.pick===g.i}"><i style="background:${css(g.base)}"></i>${esc(g.n)}</button>`).join('');
  el.setAttribute('aria-label',S.lens==='area'?'Areas':'Branches');
}
const commitRow=(i,right)=>`<li><button type="button" data-c="${i}">${esc(C[i].s)}<span>${right??`${delta(C[i])}${esc(G[C[i].g].n)}, ${day(C[i].t)}`}</span></button></li>`;
function reset(){clearInfo();S.cmp=null;S.pick=S.moment=S.hover=-1;finish();fly(0,0,1)}
function showArea(i){
  reset();const a=AREAS[i];S.marks={list:a.c,rgb:a.rgb};const g=new Map(),f=new Map();a.c.forEach(k=>{g.set(C[k].g,(g.get(C[k].g)||0)+1);C[k].f.forEach(x=>{const p=D.paths[x[0]];if(!generated.test(p)&&(p.startsWith(a.n+'/')||!p.includes('/')&&a.n==='Top-level files'))f.set(x[0],(f.get(x[0])||0)+1)})});
  open_(`<h2>${esc(a.n)}</h2><p><strong>${pl(a.c.length,'commit')}</strong> were mostly about this area.</p>${lifeNote(a.c)}<p>Worked on in ${[...g].sort((x,y)=>y[1]-x[1]).slice(0,5).map(([k,n])=>`${branchLink(G[k].n)} (${n})`).join(', ')}.</p>${f.size?`<p>Busiest files:</p><ol style="margin-top:0">${[...f].sort((x,y)=>y[1]-x[1]).slice(0,6).map(([p,n])=>fileRow(D.paths[p],`data-file="${p}"`,`<span class="pm">${n} times</span>`)).join('')}</ol>`:''}`);
}

/* Compare */
const pointName=i=>{const r=D.refs.find(r=>r[1]===i);return r?r[0]:C[i].h};
function startCompare(i){
  reset();S.cmp=i;S.commit=i;const tip=B[0].c.at(-1);
  open_(`<h2 style="font-size:25px">Compare ${esc(pointName(i))}</h2><p>${esc(C[i].s)}</p><p>Now pick the other point: click any commit or branch, or search for one.</p>${tip!==i?`<ol>${commitRow(tip,`The latest on ${esc(D.main)}`)}</ol>`:''}`);
}
async function showCompare(a,b){
  if(C[a].t>C[b].t||C[a].t===C[b].t&&a>b)[a,b]=[b,a];reset();S.link=[a,b];S.clash=[...new Set([C[a].g,C[b].g])];S.clashN=-1;const title=`<h2 style="font-size:24px">${esc(pointName(a))} to ${esc(pointName(b))}</h2>`,mine=S.link;open_(title+'<p>Comparing…</p>');
  try{const r=await fetch(`/api/compare?a=${C[a].h}&b=${C[b].h}`),j=await r.json();if(!r.ok)throw Error(j.error);if(S.link!==mine)return;const fs=j.files.sort((x,y)=>(y[1]||0)+(y[2]||0)-(x[1]||0)-(x[2]||0)),code=fs.filter(f=>!generated.test(f[0])),list=(code.length?code:fs);
    open_(`${title}<p>${j.left?`They split apart: ${pl(j.left,'commit')} only on the first, ${num(j.right)} only on the second.`:`${pl(j.right,'commit')} apart, in a straight line.`}</p>
     <p>${fs.length?`${pl(fs.length,'file')} differ ${plus(fs.reduce((s,f)=>s+(f[1]||0),0),fs.reduce((s,f)=>s+(f[2]||0),0))}`:'The files are identical.'} Changes in line endings are left out.</p><ol>${list.slice(0,60).map(f=>fileRow(f[0],`data-diff="${C[a].h}..${C[b].h}" data-path="${esc(f[0])}"`,f[1]===null?'<span class="pm">binary</span>':plus(f[1],f[2]))).join('')}</ol>${fs.length>60||list!==fs&&fs.length>list.length?`<p>${num(fs.length-Math.min(60,list.length))} more not listed, mostly data files.</p>`:''}<ol>${commitRow(a,'First point')}${commitRow(b,'Second point')}</ol>`);
  }catch(e){open_(`${title}<p>Could not compare them. ${esc(e.message)}</p>`)}
}

/* Notes live beside this app, never in the repo. */
const noteBox=h=>`<p><label for="note">Your note</label><textarea id="note" maxlength="2000" placeholder="Only saved on this computer">${esc(L.notes[h]||'')}</textarea><button class="act" type="button" data-note="${h}">Save note</button></p>`;
async function saveNote(h){
  const b=document.querySelector('[data-note]'),text=$('note').value;b.textContent='Saving…';
  try{const r=await fetch('/api/note',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({c:h,text})}),j=await r.json();if(!r.ok)throw Error(j.error);L.notes=j.notes;b.textContent=text.trim()?'Saved':'Removed';listMoments();setTimeout(()=>b.textContent='Save note',1800)}catch(e){b.textContent='Not saved. Try again'}
}
function showNotes(){
  const l=Object.keys(L.notes).filter(h=>byHash.has(h)).map(h=>byHash.get(h));reset();S.marks={list:l,rgb:[1,.86,.6]};
  open_(`<h2>Your notes</h2><ol>${l.sort((a,b)=>C[b].at-C[a].at).map(i=>commitRow(i,esc(L.notes[C[i].h]))).join('')}</ol>`);
}
function showHeavy(){
  const l=[...new Set(X.heavy.map(h=>byHash.get(h.c)).filter(i=>i!==undefined))];reset();S.marks={list:l,rgb:[1,.62,.4]};
  open_(`<h2 style="font-size:27px">The heaviest files</h2><p>All versions of all files take ${mb(X.total)}.${X.gone>1e6?` ${mb(X.gone)} of that is old versions or deleted files that ${esc(D.main)} no longer uses.`:''}</p><ol>${X.heavy.slice(0,20).map(h=>{const i=byHash.get(h.c);return fileRow(h.path,i===undefined?'disabled':`data-c="${i}"`,`<span class="pm">${mb(h.size)}</span>`,`${dirOf(h.path)}${h.here?'':' (no longer used)'}`)}).join('')}</ol><p>Click one to see the commit that added it.</p>`);
}

/* What is new since you last looked, remembered by this browser. */
const seenKey=()=>'seen:'+D.repo,refMap=()=>Object.fromEntries(D.refs.map(([n,c])=>[n,C[c].h])),clashes=()=>Object.fromEntries((L.health.pairs||[]).filter(p=>p.a===D.main).map(p=>[p.b,p.files.length]));
function store(){try{localStorage.setItem(seenKey(),JSON.stringify(SEEN))}catch{/* private window: nothing to remember */}}
function loadSeen(){try{SEEN=JSON.parse(localStorage.getItem(seenKey()))}catch{SEEN=null}if(!SEEN?.commits)return markSeen(true);findNew()}
function findNew(){if(!SEEN)return;const s=new Set(SEEN.commits),r=refMap(),c=clashes(),list=C.map((_,i)=>i).filter(i=>!s.has(C[i].h));
  NEW={list,born:Object.keys(r).filter(n=>!SEEN.refs[n]),gone:Object.keys(SEEN.refs).filter(n=>!r[n]),moved:Object.keys(r).filter(n=>SEEN.refs[n]&&SEEN.refs[n]!==r[n]),clash:Object.keys(c).filter(n=>c[n]>(SEEN.clash[n]||0))}}
function sinceText(){const n=NEW,p=[n.list.length&&pl(n.list.length,'new commit'),n.born.length&&pl(n.born.length,'new branch'),n.gone.length&&`${pl(n.gone.length,'branch')} deleted`,n.clash.length&&`new conflicts with ${n.clash.map(esc).join(', ')}`].filter(Boolean);return p.length?p.join(', ')+'.':''}
function rememberWatched(fresh){SEEN.commits.push(...fresh.map(c=>c.h));SEEN.refs=refMap();store()}
function markSeen(quiet){SEEN={t:Date.now(),commits:C.map(c=>c.h),refs:refMap(),clash:clashes()};store();findNew();showNow();if(quiet!==true)whole()}
function showSince(){
  const n=NEW;reset();S.marks={list:n.list,rgb:[1,.8,.42]};const names=(t,l)=>l.length?`<p>${t} ${l.map(branchLink).join(', ')}.</p>`:'';
  open_(`<h2 style="font-size:27px">Since you last looked</h2><p>On ${new Date(SEEN.t).toLocaleDateString('en-US',{month:'long',day:'numeric'})}.</p>${names('New branches:',n.born)}${names('Moved on:',n.moved)}${n.gone.length?`<p>Deleted: ${n.gone.map(esc).join(', ')}.</p>`:''}${n.clash.length?`<p>New conflicts with ${esc(D.main)}: ${n.clash.map(branchLink).join(', ')}.</p>`:''}<ol>${[...n.list].reverse().slice(0,40).map(i=>commitRow(i)).join('')}</ol><p><button class="act" type="button" data-seen>Mark all as seen</button></p>`);
}
function drawExtra(ink,glow,paper,z){
  const css=c=>`rgb(${c.map(v=>Math.round(v*(paper?165:255)))})`;
  if(NEW&&NEW.list.length&&S.now>=1&&!S.marks){const col=paper?'#b06a00':'#ffcf6b';ctx.strokeStyle=col;glow(col,14);ctx.lineWidth=1.6;ctx.globalAlpha=calm?.8:.55+.35*Math.sin(S.t*2.2);for(const i of NEW.list){const p=spotOf(i);ctx.beginPath();ctx.arc(p[0],p[1],6.5*z,0,7);ctx.stroke()}ctx.globalAlpha=1}
  if(S.marks){const col=css(S.marks.rgb);ctx.fillStyle=col;glow(col,14);for(const i of S.marks.list){if(C[i].at>S.now)continue;const p=spotOf(i);ctx.beginPath();ctx.arc(p[0],p[1],3+mag(C[i])*4,0,7);ctx.fill()}}
  if(S.link){const [a,b]=S.link.map(spotOf),mx=(a[0]+b[0])/2-(b[1]-a[1])*.22,my=(a[1]+b[1])/2+(b[0]-a[0])*.22;ctx.strokeStyle=ink;glow(ink,12);ctx.lineWidth=1.7;ctx.setLineDash([7,7]);ctx.lineDashOffset=-S.t*16;ctx.beginPath();ctx.moveTo(...a);ctx.quadraticCurveTo(mx,my,...b);ctx.stroke();ctx.setLineDash([]);for(const p of [a,b]){ctx.beginPath();ctx.arc(p[0],p[1],9,0,7);ctx.stroke()}}
  if(L&&S.now>=1){ctx.shadowBlur=0;for(const h in L.notes){const i=byHash.get(h);if(i===undefined)continue;const p=spotOf(i),y=p[1]-6*z;ctx.strokeStyle=ctx.fillStyle=ink;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(p[0],p[1]);ctx.lineTo(p[0],y-13);ctx.stroke();ctx.beginPath();ctx.moveTo(p[0],y-14);ctx.lineTo(p[0]+11,y-10);ctx.lineTo(p[0],y-6);ctx.fill()}}
}
