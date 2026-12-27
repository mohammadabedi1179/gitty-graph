// What the picture can tell you: live work, commit contents, file trails, merge forecast.
let L=null,liveVersion=0,byHash=new Map(),bud=null,trail=null;
const plus=(a,d)=>`<span class="pm"><i>+${num(a)}</i> <u>−${num(d)}</u></span>`,delta=c=>c.lines?`${plus(c.add,c.del)}, `:'';
const base1=p=>p.split('/').pop(),dirOf=p=>p.includes('/')?p.slice(0,p.lastIndexOf('/')):'';
const fileCommits=f=>(trail&&trail.f===f?trail:trail={f,c:C.map((_,i)=>i).filter(i=>C[i].f&&C[i].f.some(x=>x[0]===f)).sort((a,b)=>C[a].at-C[b].at)}).c;
const generated=/(\.(lock|tsbuildinfo|png|jpe?g|pdf|svg|zip|ico|map|sum|csv)|lock\.(json|yaml)|\.min\.\w+)$/i;
function clearInfo(){S.commit=S.file=-1;S.clash=S.marks=S.link=null}
function open_(html){$('card').innerHTML=html+'<p><button class="act" type="button" data-back>Back to the whole</button></p>';$('card').hidden=false;$('moments').hidden=true;$('card').parentElement.scrollTop=0;marks();relight()}
const fileRow=(p,attr,right,sub)=>`<li><button type="button" class="f" ${attr}><b>${esc(base1(p))}</b>${right}<small>${esc(sub??dirOf(p))}</small></button></li>`;
const branchLink=n=>{const g=G.find(q=>q.n===n);return g?`<button class="act" type="button" data-g="${g.i}" style="margin:0">${esc(n)}</button>`:esc(n)};

function showCommit(i,move=true){
  if(S.cmp===i)return;if(S.cmp!=null){const a=S.cmp;S.cmp=null;return showCompare(a,i)}
  clearInfo();S.pick=C[i].g;S.moment=S.hover=-1;finish();S.commit=i;const c=C[i],fs=[...(c.f||[])].sort((a,b)=>b[1]+b[2]-a[1]-a[2]);
  if(move)fly(c.x,c.y,Math.max(cam.z,3.2));
  const extra=L&&L.unpushed.includes(c.h)?'<p>Only on this computer. It has not been pushed.</p>':'';
  open_(`<h2 style="font-size:22px">${esc(c.s)}</h2><p>${esc(people.names[c.a])}, ${day(c.t)}<br>${c.h} on ${branchLink(G[c.g].n)}</p>${extra}${testNote(c.h)}${lifeNote([i])}${L?noteBox(c.h):''}${L?`<p><button class="act" type="button" data-cmp="${i}">Compare with another point</button></p>`:''}
   ${fs.length?`<p>${pl(fs.length,'file')} changed ${plus(c.add,c.del)}</p><ol>${fs.slice(0,40).map(x=>fileRow(D.paths[x[0]],`data-diff="${c.h}" data-p="${x[0]}"`,plus(x[1],x[2]))).join('')}</ol>${fs.length>40?`<p>And ${num(fs.length-40)} more.</p>`:''}`:`<p>${c.par.length>1?'A merge. Its changes are in the commits it brought together.':'No files changed.'}</p>`}`);
}
function follow(f){
  clearInfo();S.pick=S.moment=S.hover=-1;finish();S.file=f;fly(0,0,1);const cs=fileCommits(f),p=D.paths[f],who=new Map(),near=new Map();let a=0,d=0;
  for(const i of cs){const c=C[i],x=c.f.find(x=>x[0]===f);a+=x[1];d+=x[2];who.set(c.a,(who.get(c.a)||0)+1);if(c.f.length<40)for(const y of c.f)if(y[0]!==f)near.set(y[0],(near.get(y[0])||0)+1)}
  const gs=new Set(cs.map(i=>C[i].g)),pals=[...near].filter(x=>x[1]>1&&!generated.test(D.paths[x[0]])).sort((x,y)=>y[1]-x[1]).slice(0,3);
  open_(`<h2 style="font-size:24px">${esc(base1(p))}</h2><p>${esc(dirOf(p))}</p><p><strong>${pl(cs.length,'commit')}</strong> on ${pl(gs.size,'branch')} ${plus(a,d)}<br>${[...who].sort((x,y)=>y[1]-x[1]).slice(0,3).map(([w,n])=>`${esc(people.names[w])} (${n})`).join(', ')}</p>
   ${pals.length?`<p>Usually changes together with:</p><ol style="margin-top:0">${pals.map(([q,n])=>fileRow(D.paths[q],`data-file="${q}"`,`<span class="pm">${n} times</span>`)).join('')}</ol>`:''}
   <p>Its path, newest first:</p><ol style="margin-top:0">${[...cs].reverse().slice(0,30).map(i=>{const x=C[i].f.find(x=>x[0]===f);return`<li><button type="button" data-c="${i}">${esc(C[i].s)}<span>${plus(x[1],x[2])}, ${esc(G[C[i].g].n)}, ${day(C[i].t)}</span></button></li>`}).join('')}</ol>`);
}
function findFile(v){let best=-1,score=0;const n=D.paths.map(()=>0);C.forEach(c=>c.f&&c.f.forEach(x=>n[x[0]]++));
  D.paths.forEach((p,i)=>{const q=p.toLowerCase(),b=base1(q),s=q===v?1e7:b===v?1e6:b.startsWith(v)?1e5:b.includes(v)?1e4:q.includes(v)?1e3:0;if(s&&s+n[i]>score){score=s+n[i];best=i}});return best}
function workSummary(){const n=k=>L.dirty.filter(k).length,un=n(x=>x[0]==='??'),del=n(x=>x[0]!=='??'&&x[0].includes('D')),ed=L.dirty.length-un-del,st=n(x=>x[0]!=='??'&&x[0][0]!==' ');
  return{un,del,ed,st,text:[ed&&`${num(ed)} edited`,del&&`${num(del)} deleted`,un&&`${num(un)} new`].filter(Boolean).join(', ')}}
function showWork(){
  clearInfo();S.pick=S.moment=S.hover=-1;finish();const w=workSummary(),h=byHash.get(L.head);if(h!==undefined){S.pick=C[h].g;fly(C[h].x,C[h].y,2.4)}
  const part=(t,k)=>{const l=L.dirty.filter(k);return l.length?`<p>${t} (${num(l.length)})</p><ol style="margin-top:0">${l.slice(0,25).map(x=>fileRow(x[1].replace(/\/$/,''),`data-work="${esc(x[1])}"`,'')).join('')}</ol>${l.length>25?`<p>And ${num(l.length-25)} more.</p>`:''}`:''};
  open_(`<h2>${L.dirty.length?'Not committed yet':'Nothing waiting'}</h2><p>You are on ${branchLink(L.branch)}.${L.dirty.length?` ${pl(L.dirty.length,'change')}: ${w.text}. ${w.st?`${num(w.st)} staged for the next commit.`:'Nothing is staged.'}`:' Every change is committed.'}</p>
   <p>${L.unpushed.length?`${pl(L.unpushed.length,'commit')} not pushed.`:L.remote?'All commits are pushed.':'This repo has no remote to push to.'}${L.stashes.length?` ${pl(L.stashes.length,'stash')} set aside: ${L.stashes.slice(0,4).map(s=>esc(s[1])).join('; ')}.`:''}</p>
   ${part('Staged',x=>x[0]!=='??'&&x[0][0]!==' ')}${part('Edited',x=>x[0]!=='??'&&x[0][0]===' '&&x[0][1]!=='D')}${part('Deleted',x=>x[0]===' D')}${part('New, not tracked',x=>x[0]==='??')}`);
}
const groupNamed=n=>G.findIndex(g=>g.n===n);
function showClash(p){
  clearInfo();S.pick=S.moment=S.hover=-1;finish();const gs=[groupNamed(p.a),groupNamed(p.b)].filter(g=>g>=0);S.clash=gs;S.clashN=p.files.length;fly(0,0,1);
  const rest=L.health.pairs.filter(q=>q!==p);
  open_(`<h2 style="font-size:24px">If ${esc(p.b)} met ${esc(p.a)}</h2><p>${p.files.length?`Merging them today would conflict in <strong>${pl(p.files.length,'file')}</strong>.`:'They would merge cleanly today.'}</p>
   <ol>${p.files.slice(0,40).map(f=>{const i=D.paths.indexOf(f);return i>=0?fileRow(f,`data-file="${i}"`,''):`<li>${esc(f)}</li>`}).join('')}</ol>
   ${rest.length?`<p>Other pairs:</p><ol style="margin-top:0">${rest.sort((x,y)=>y.files.length-x.files.length).map(q=>`<li><button type="button" data-pair="${L.health.pairs.indexOf(q)}">${esc(q.b)} and ${esc(q.a)}<span>${q.files.length?pl(q.files.length,'conflict'):'Clean'}</span></button></li>`).join('')}</ol>`:''}`);
}
function showSafe(){
  clearInfo();S.pick=S.moment=S.hover=-1;finish();const s=L.health.safe;S.clash=s.map(groupNamed).filter(g=>g>=0);S.clashN=-1;fly(0,0,1);
  open_(`<h2 style="font-size:26px">Finished branches</h2><p>Everything on these is already in ${branchLink(D.main)}. Deleting the names on this computer would lose no commits.</p><ol>${s.map(n=>{const g=groupNamed(n);return g>=0?`<li><button type="button" data-g="${g}">${esc(n)}<span>${pl(G[g].c.length,'commit')}</span></button>${deleteButton(n)}</li>`:`<li>${esc(n)}<span>No commits of its own</span>${deleteButton(n)}</li>`}).join('')}</ol>`);
}
function branchNote(q){if(!L)return'';const h=L.health,out=[];if(h.safe?.includes(q.n))out.push(`Finished: everything here is already in ${esc(D.main)}.`);
  if(q.n===L.branch)out.push('You are on this branch now.');const n=q.c.filter(c=>L.unpushed.includes(C[c].h)).length;if(n)out.push(`${pl(n,'commit')} not pushed.`);
  const p=h.pairs?.find(p=>p.a===D.main&&p.b===q.n);if(p)out.push(p.files.length?`Merging it into ${esc(D.main)} today would conflict in <button class="act" type="button" data-pair="${h.pairs.indexOf(p)}" style="margin:0">${pl(p.files.length,'file')}</button>.`:`It would merge into ${esc(D.main)} cleanly today.`);return summaryNote(q)+(out.length?`<p>${out.join(' ')}</p>`:'')+lifeNote(q.c)+hostNote(q.n)+branchButtons(q.n)+`<p><button class="act" type="button" data-cmp="${q.c.at(-1)}">Compare with another point</button></p>`}
function infoMoments(){
  const m=[];if(L?.health?.pairs){const bad=L.health.pairs.filter(p=>p.files.length).sort((a,b)=>(b.a===D.main)-(a.a===D.main)||b.files.length-a.files.length);
    if(bad.length)m.push({t:'Merge forecast',d:`${bad[0].b} would clash with ${bad[0].a} in ${pl(bad[0].files.length,'file')}.`,go:()=>showClash(bad[0])});
    if(L.health.safe.length)m.push({t:'Safe to delete',d:`${pl(L.health.safe.length,'branch')} already merged into ${D.main}.`,go:showSafe})}
  if(L&&Object.keys(L.notes).length)m.unshift({t:'Your notes',d:`${pl(Object.keys(L.notes).length,'note')} pinned to commits.`,go:showNotes});
  if(X?.heavy?.length)m.push({t:'The heaviest files',d:`History holds ${mb(X.total)}, led by ${base1(X.heavy[0].path)}.`,go:showHeavy});
  if(D.paths?.length){const n=D.paths.map(()=>0);C.forEach(c=>c.f&&c.f.forEach(x=>n[x[0]]++));let b=-1;n.forEach((v,i)=>{if(!generated.test(D.paths[i])&&(b<0||v>n[b]))b=i});if(b>=0&&n[b]>2)m.push({t:'The busiest file',d:`${base1(D.paths[b])} changed in ${num(n[b])} commits. Follow its path.`,go:()=>follow(b)})}
  if(L)m.push(...moreMoments());
  return m;
}
async function showDiff(c,path,f){
  const d=$('diff');$('dtitle').textContent=base1(path.replace(/\/$/,''));$('dsub').textContent=`${path}${c==='work'?', not committed yet':`, in ${c}`}`;$('dbody').textContent='Loading…';$('dfollow').hidden=f===undefined||f<0;$('dfollow').onclick=()=>{d.close();follow(f)};d.showModal();
  try{const r=await fetch(`/api/diff?c=${encodeURIComponent(c)}&f=${encodeURIComponent(path)}`),j=await r.json();if(!r.ok)throw Error(j.error);
    const all=j.diff.split('\n'),start=all.findIndex(l=>l.startsWith('@@')),lines=start>0?all.slice(start):all.filter(l=>!/^(index|diff|---|\+\+\+) /.test(l)),box=document.createDocumentFragment();
    for(const l of lines.slice(0,4000)){const s=document.createElement('span');s.textContent=l||' ';s.className=l[0]==='+'?'a':l[0]==='-'?'d':l[0]==='@'?'h':'';box.append(s)}
    if(j.cut||lines.length>4000){const s=document.createElement('span');s.className='h';s.textContent='The rest is too long to show here.';box.append(s)}
    $('dbody').replaceChildren(box);if(!j.diff.trim())$('dbody').textContent='No text changes to show.';$('dbody').scrollTop=0;
  }catch(e){$('dbody').textContent=`Could not load this change. Start the page with serve.py to read diffs. ${e.message}`}
}
function infoClick(b){const s=b.dataset;
  if(moreClick(b))return true;if(s.cmp)startCompare(+s.cmp);else if(s.note)saveNote(s.note);else if('seen'in s)markSeen();else if(s.diff){const p=s.path??D.paths[+s.p];showDiff(s.diff,p,D.paths.indexOf(p))}else if(s.work!==undefined)showDiff('work',s.work,D.paths.indexOf(s.work));else if(s.c)showCommit(+s.c);else if(s.file)follow(+s.file);else if(s.pair)showClash(L.health.pairs[+s.pair]);else return false;return true}
function nearestCommit(mx,my){let best=-1,d=(cam.z>2?12:7)**2;for(let i=0;i<C.length;i++){const c=C[i];if(c.at>S.now||S.file>=0&&!fileCommits(S.file).includes(i))continue;sway(c.x,c.y,c.off,S.t,tmp);const p=toScreen(tmp[0],tmp[1]),q=(p[0]-mx)**2+(p[1]-my)**2;if(q<d){d=q;best=i}}return best}
const onBud=(x,y)=>!!(M&&bud&&Math.hypot(bud[0]-x,bud[1]-y)<24);
const spotOf=i=>{const c=C[i];sway(c.x,c.y,c.off,S.t,tmp);return toScreen(tmp[0],tmp[1])};

/* Drawn over the organism each frame: heartbeat, bud, unpushed rings, file trail, clash knot. */
function drawInfo(){
  const css=getComputedStyle(document.documentElement),ink=css.getPropertyValue('--ink'),z=Math.pow(cam.z,.4),paper=S.paperGoal,glow=(c,b)=>{ctx.shadowColor=c;ctx.shadowBlur=paper?0:b};
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';bud=null;
  if(S.file>=0){const cs=fileCommits(S.file).filter(i=>C[i].at<=S.now),P=cs.map(spotOf),col=paper?'#a8431a':'#ffd9a0';
    if(P.length>1){const seg=i=>{const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];return[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,c[0],c[1]]};
      ctx.beginPath();ctx.moveTo(...P[0]);for(let i=0;i<P.length-1;i++)ctx.bezierCurveTo(...seg(i));ctx.strokeStyle=col;glow(col,14);ctx.globalAlpha=.75;ctx.lineWidth=1.8;ctx.stroke();
      const u=calm?P.length-1:(S.t*1.6)%(P.length-1),i=Math.min(P.length-2,Math.floor(u)),v=u-i,b=P[i],s=seg(i),pt=[0,1].map(k=>(1-v)**3*b[k]+3*(1-v)**2*v*s[k]+3*(1-v)*v*v*s[k+2]+v**3*s[k+4]);ctx.globalAlpha=1;ctx.fillStyle=paper?col:'#fff';ctx.beginPath();ctx.arc(pt[0],pt[1],4.5,0,7);ctx.fill()}
    ctx.globalAlpha=1;ctx.fillStyle=col;cs.forEach((i,k)=>{const x=C[i].f.find(x=>x[0]===S.file);ctx.beginPath();ctx.arc(P[k][0],P[k][1],2.5+Math.log10(1+x[1]+x[2])*1.7,0,7);ctx.fill()})}
  drawExtra(ink,glow,paper,z);drawTests(paper,z);
  if(S.clash&&S.clash.length===2&&S.clashN>=0){const [a,b]=S.clash.map(g=>spotOf(G[g].c.at(-1))),n=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/n,ny=(b[0]-a[0])/n,bad=S.clashN>0,strands=bad?Math.min(9,3+Math.round(Math.sqrt(S.clashN))):2;
    for(let j=0;j<strands;j++){ctx.beginPath();for(let q=0;q<=70;q++){const u=q/70,e=Math.sin(Math.PI*u),k=bad?Math.exp(-(((u-.5)/.16)**2)):0,o=e*n*.14+Math.sin(u*(bad?34:9)+j*1.9+S.t*(bad?1.3:.5))*(3+k*24)*e,l=k*Math.cos(u*41+j*2.3+S.t)*20;ctx.lineTo(a[0]+(b[0]-a[0])*u+nx*o+(b[0]-a[0])/n*l,a[1]+(b[1]-a[1])*u+ny*o+(b[1]-a[1])/n*l)}
      const col=bad?(paper?'#b3322f':'#ff6b5e'):(paper?'#1c7a43':'#7fe0a4');ctx.strokeStyle=col;glow(col,10);ctx.globalAlpha=.7;ctx.lineWidth=1.3;ctx.stroke()}ctx.globalAlpha=1}
  if(S.commit>=0){const p=spotOf(S.commit);ctx.strokeStyle=ink;glow(ink,8);ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(p[0],p[1],11*z*.8+3,0,7);ctx.stroke()}
  if(L&&S.now>=1){
    ctx.strokeStyle=ink;ctx.lineWidth=1.3;ctx.shadowBlur=0;for(const h of L.unpushed){const i=byHash.get(h);if(i===undefined)continue;const p=spotOf(i);ctx.beginPath();ctx.setLineDash([2.5,3]);ctx.arc(p[0],p[1],7*z,0,7);ctx.stroke()}ctx.setLineDash([]);
    for(const [h] of L.stashes){const i=byHash.get(h);if(i===undefined)continue;const p=spotOf(i);ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(p[0]+11*z,p[1]-9*z,4.5*z,2.6*z,-.7,0,7);ctx.fill()}
    const h=byHash.get(L.head);if(h!==undefined){const c=C[h],p=spotOf(h),col=`rgb(${G[c.g].rgb.map(v=>Math.round(v*(paper?150:255)))})`,quiet=S.file>=0||S.clash?.45:1;
      const beat=calm?.4:(S.t*.85)%1;ctx.strokeStyle=col;glow(col,12);for(const o of [0,.16]){const u=beat-o;if(u<0||u>.8)continue;ctx.globalAlpha=quiet*(1-u/.8)*.9;ctx.lineWidth=2;ctx.beginPath();ctx.arc(p[0],p[1],(5+u*34)*z,0,7);ctx.stroke()}
      if(L.dirty.length){const o=center(),k=base()*cam.z,cx=o[0]-cam.x*k,cy=o[1]-cam.y*k,a=Math.atan2(p[1]-cy,p[0]-cx),len=(17+7*Math.log10(1+L.dirty.length))*z,fl=calm?.8:.62+.2*Math.sin(S.t*5.3)+.18*Math.sin(S.t*8.9+1),st=workSummary().st/L.dirty.length;
        bud=[p[0]+Math.cos(a)*len*1.1,p[1]+Math.sin(a)*len*1.1];ctx.translate(p[0],p[1]);ctx.rotate(a);ctx.globalAlpha=quiet*fl;ctx.lineWidth=1.3;ctx.strokeStyle=ink;glow(col,16);
        for(let j=-3;j<=3;j++){const w=j/3*len*.42;ctx.setLineDash(j/6+.5<st?[]:[3,3.5]);ctx.beginPath();ctx.moveTo(4,0);ctx.bezierCurveTo(len*.4,w*1.5,len*1.1,w*1.3,len*1.6,0);ctx.stroke()}ctx.setLineDash([])}}}
  ctx.restore();
}
function showNow(){
  const el=$('now');el.hidden=!L;if(!L)return;const w=workSummary();
  const n=$('since'),t=NEW&&sinceText();n.hidden=!t;if(t)n.innerHTML=`<b>Since you last looked</b><small>${t}</small>`;
  el.innerHTML=`<b>On ${esc(L.branch)}</b><small>${L.dirty.length?`${pl(L.dirty.length,'change')} not committed: ${w.text}.`:'Everything is committed.'} ${L.unpushed.length?`${pl(L.unpushed.length,'commit')} not pushed.`:L.remote?'All commits pushed.':'No remote.'}${L.stashes.length?` ${pl(L.stashes.length,'stash')}.`:''}</small>`;
}
function listMoments(){moments=podMoments();$('moments').innerHTML=moments.map((m,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===S.moment}"><b>${esc(m.t)}</b><small>${esc(m.d)}</small></button>`).join('')}
let polling=false;
async function poll(){
  if(document.hidden||polling)return;polling=true;
  try{const gap=Date.now()-lastPoll;lastPoll=Date.now();const r=await fetch('/api/state');if(!r.ok)return;const s=await r.json();if(s.repo!==D.repo)return;const first=!L,sig=s=>JSON.stringify([s?.health,s?.host]),h=sig(L);L=s;
    if(liveVersion&&s.version!==liveVersion){liveVersion=s.version;await adoptNew(gap<9000)}liveVersion=s.version;if(first)loadSeen();if(s.more&&s.more!==X?.version){X=await(await fetch('/api/more')).json();if(S.lens==='life')setLens('life');listMoments()}showNow();if(first||h!==sig(s))listMoments()}catch{/* plain file server: no live data */}finally{polling=false}
}
const sum=()=>byHash=new Map(C.map((c,i)=>[c.h,i]));
async function adoptNew(watched){ // history moved: rebuild, then let only the new part grow in
  const old=new Set(C.map(c=>c.h)),d=await(await fetch('history.json',{cache:'no-cache'})).json();load(d);if(!M)return location.reload();sum();trail=null;const form=S.form;podSetup();setForm(form,false);const fresh=C.filter(c=>!old.has(c.h));
  if(watched&&SEEN)rememberWatched(fresh);findNew();
  if(fresh.length&&!calm){S.now=Math.max(0,Math.min(...fresh.map(c=>c.at))-.02);S.rate=60;S.play=true;sync()}
}
function startInfo(){
  sum();$('names').innerHTML=[...G.map(g=>g.n),...(D.paths||[]).filter(p=>!generated.test(p)).slice(0,3000)].map(n=>`<option value="${esc(n)}">`).join('');
  startMore();$('now').onclick=showWork;$('since').onclick=showSince;$('lens').hidden=false;$('lens').onclick=e=>{const b=e.target.closest('button');if(b)setLens(b.dataset.l)};legend();
  $('dclose').onclick=()=>$('diff').close();$('diff').onclick=e=>{if(e.target===$('diff'))$('diff').close()};
  if(!new URLSearchParams(location.search).get('repo')){poll();setInterval(poll,4000);document.addEventListener('visibilitychange',poll)}
}
