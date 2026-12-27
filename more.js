// Activity, people, GitLab, summaries, and the branch buttons.
const mine=n=>L&&L.heads&&Object.hasOwn(L.heads,n);
async function post(path,body){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),j=await r.json();if(!r.ok)throw Error(j.error);return j}

/* When the work happened */
const dayKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
let slots=[];
function activity(){
  const days=new Map(),hours=Array.from({length:7},()=>Array.from({length:24},()=>[]));
  C.forEach((c,i)=>{const d=new Date(c.t*1000),k=dayKey(d);days.has(k)?days.get(k).push(i):days.set(k,[i]);hours[d.getDay()][d.getHours()].push(i)});
  const ks=[...days.keys()].sort(),nx=(k,n)=>{const [y,m,d]=k.split('-').map(Number);return dayKey(new Date(y,m-1,d+n))};let best=[0,''],run=0;
  ks.forEach((k,i)=>{run=i&&nx(ks[i-1],1)===k?run+1:1;if(run>best[0])best=[run,k]});const today=dayKey(new Date()),last=ks.at(-1);
  return{days,hours,ks,nx,best,now:last===today||nx(last,1)===today?run:0,top:ks.reduce((a,b)=>days.get(b).length>days.get(a).length?b:a)};
}
function weekStart(){try{const l=new Intl.Locale(navigator.language);return((l.getWeekInfo?.()||l.weekInfo).firstDay)%7}catch{return 1}}
const nice=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'})},hour=h=>`${h%12||12} ${h<12?'am':'pm'}`,WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function showActivity(){
  reset();const a=activity(),ws=weekStart(),order=[0,1,2,3,4,5,6].map(i=>(i+ws)%7);slots=[];
  const cell=(list,max,label,x,y,s)=>{if(!list.length)return`<rect x="${x}" y="${y}" width="${s-2}" height="${s-2}" rx="2" class="none"/>`;slots.push({list,label});return`<rect x="${x}" y="${y}" width="${s-2}" height="${s-2}" rx="2" class="on" style="fill-opacity:${(.28+.72*Math.sqrt(list.length/max)).toFixed(2)}" tabindex="0" role="button" data-slot="${slots.length-1}" aria-label="${label}, ${pl(list.length,'commit')}"/>`};
  let k=a.ks[0];{const [y,m,d]=k.split('-').map(Number);k=a.nx(k,-((new Date(y,m-1,d).getDay()-ws+7)%7))}
  const all=[];while(k<=a.ks.at(-1)){all.push(k);k=a.nx(k,1)}const shown=all.slice(-Math.min(all.length,52*7+(all.length%7||7))),weeks=Math.ceil(shown.length/7),s=Math.min(12,236/weeks),dm=a.days.get(a.top).length;
  const cal=shown.map((d,i)=>cell(a.days.get(d)||[],dm,nice(d),26+Math.floor(i/7)*s,14+(i%7)*s,s)).join(''),months=shown.map((d,i)=>[d,i]).filter(([d])=>d.endsWith('-01')).map(([d,i])=>`<text x="${26+Math.floor(i/7)*s}" y="9">${nice(d).split(' ')[1]}</text>`).join('');
  const hm=Math.max(...a.hours.flat().map(l=>l.length)),q=9.8,hrs=order.map((w,r)=>a.hours[w].map((l,h)=>cell(l,hm,`${WD[w]} ${hour(h)}`,26+h*q,14+r*q,q)).join('')).join(''),names=(z)=>order.map((w,r)=>r%2?'':`<text x="0" y="${14+r*z+z*.75}">${WD[w]}</text>`).join('');
  open_(`<h2 style="font-size:27px">When the work happened</h2><p>${a.best[0]>1?`The longest streak was <strong>${pl(a.best[0],'day')}</strong>, ending ${nice(a.best[1])}.`:'No two days in a row yet.'}${a.now>1?` You are on day ${a.now} of one now.`:''} The busiest day was ${nice(a.top)}, with ${pl(a.days.get(a.top).length,'commit')}.</p>
   <div id="heat"><p>By day</p><svg viewBox="0 0 264 ${16+7*s}" role="group" aria-label="Commits by day">${months}${names(s)}${cal}</svg><p>By hour, in your time zone</p><svg viewBox="0 0 264 ${16+7*q}" role="group" aria-label="Commits by weekday and hour">${[0,6,12,18].map(h=>`<text x="${26+h*q}" y="9">${hour(h)}</text>`).join('')}${names(q)}${hrs}</svg><p id="slot" aria-live="polite">Stronger squares had more commits. Click one to light them up.</p></div><ol id="slotlist"></ol>`);
}
function slotInfo(e){const r=e.target.closest?.('[data-slot]');if(!r||!$('slot'))return;const s=slots[+r.dataset.slot];$('slot').textContent=`${s.label}: ${pl(s.list.length,'commit')}`;
  if(e.type==='click'||e.type==='keydown'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();S.marks={list:s.list,rgb:[1,.8,.42]};$('slotlist').innerHTML=s.list.slice(0,30).map(i=>commitRow(i)).join('');relight()}}

/* People */
let crew=[];
function showPeople(){
  reset();const m=new Map();C.forEach((c,i)=>{const p=m.get(c.a)||m.set(c.a,{a:c.a,list:[],files:new Set()}).get(c.a);p.list.push(i);(c.f||[]).forEach(x=>p.files.add(x[0]))});
  crew=[...m.values()].map(p=>({...p,life:lifeOf(p.list)}));const mx=f=>Math.max(1,...crew.map(f)),parts=[p=>p.list.length,p=>p.files.size,...(X?.alive?[p=>p.life?.[0]||0]:[])],tops=parts.map(mx);
  crew.forEach(p=>p.score=Math.round(parts.reduce((s,f,i)=>s+f(p)/tops[i],0)/parts.length*100));crew.sort((a,b)=>b.score-a.score);
  open_(`<h2>People</h2><p>The score is the average of ${X?.alive?'three':'two'} things, each compared with the highest: commits${X?.alive?', files touched and code lines still in use':' and files touched'}. It measures volume, not quality or effort.</p><ol>${crew.slice(0,30).map((p,i)=>`<li><button type="button" class="f" data-person="${i}"><b>${esc(people.names[p.a])}</b><span class="pm" style="font-size:16px">${p.score}</span><small>${pl(p.list.length,'commit')}, ${pl(p.files.size,'file')}${p.life?`, ${num(p.life[0])} lines still in use`:''}</small></button></li>`).join('')}</ol>`);
}
function showPerson(i){const p=crew[i];reset();S.marks={list:p.list,rgb:[1,.8,.42]};const g=new Map();p.list.forEach(k=>g.set(C[k].g,(g.get(C[k].g)||0)+1));
  open_(`<h2 style="font-size:27px">${esc(people.names[p.a])}</h2><p><strong>${pl(p.list.length,'commit')}</strong>, mostly on ${[...g].sort((x,y)=>y[1]-x[1]).slice(0,4).map(([k,n])=>`${branchLink(G[k].n)} (${n})`).join(', ')}.</p>${lifeNote(p.list)}<ol>${[...p.list].reverse().slice(0,30).map(k=>commitRow(k)).join('')}</ol>`)}

/* GitLab */
const RUN={success:['Tests passed','good'],failed:['Tests failed','bad'],running:['Tests are running',''],pending:['Tests are waiting',''],canceled:['Tests were canceled',''],skipped:['Tests were skipped','']},MR={opened:'Open',merged:'Merged',closed:'Closed',locked:'Locked'};
const out=(url,t)=>url?`<a class="act" style="margin:0" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${t}</a>`:t;
function testNote(h){const t=L?.host?.tests?.[h];return t?`<p>${out(t.url,`${t.status==='success'?'✓ ':t.status==='failed'?'✕ ':''}${esc(RUN[t.status]?.[0]||'Tests: '+t.status)}`)}</p>`:''}
const mrRow=m=>`<li>${out(m.url,`!${+m.n} ${esc(m.title)}`)}<span>${m.draft&&m.state==='opened'?'Draft':esc(MR[m.state]||m.state)}, ${esc(m.src)} into ${esc(m.dst)}${m.who?`, by ${esc(m.who)}`:''}</span></li>`;
function showHost(){
  reset();const h=L.host;if(!h.on)return open_(`<h2 style="font-size:27px">Connect GitLab</h2>${h.error?`<p><strong>${esc(h.error)}</strong></p>`:''}<p>Merge requests and test results live on ${esc(h.host)}. To show them here:</p><p>1. In GitLab, open your profile settings and make an access token with only the <strong>read_api</strong> permission.</p><p>2. In a terminal, in this app's folder, run this and paste the token there:</p><p><code>python3 serve.py --gitlab-token ${esc(L.path)}</code></p><p>It is saved in a file only you can read, and sent only to ${esc(h.host)}.${h.plain?' That address has no encryption, so use this on a network you trust.':''}</p>`);
  const t=Object.entries(h.tests),bad=t.filter(x=>x[1].status==='failed').map(x=>byHash.get(x[0])).filter(i=>i!==undefined),open=h.mrs.filter(m=>m.state==='opened'),rest=h.mrs.filter(m=>m.state!=='opened');S.marks={list:t.map(x=>byHash.get(x[0])).filter(i=>i!==undefined),rgb:[.8,.8,.8]};
  open_(`<h2 style="font-size:27px">Merge requests</h2><p>${open.length?`${num(open.length)} open.`:'None are open.'} ${t.length?`Tests ran on ${pl(t.length,'commit')}.`:'No test runs were found in GitLab.'}</p><ol>${open.map(mrRow).join('')}${rest.slice(0,30).map(mrRow).join('')}</ol>${bad.length?`<p>Tests failed on:</p><ol>${bad.map(i=>commitRow(i)).join('')}</ol>`:''}`);
}
function hostNote(n){const l=(L?.host?.mrs||[]).filter(m=>m.src===n);return l.length?`<ol>${l.map(mrRow).join('')}</ol>`:''}
function drawTests(paper,z){
  const t=L?.host?.tests;if(!t||S.now<1)return;ctx.shadowBlur=0;ctx.lineWidth=2;ctx.setLineDash([]);
  for(const h in t){const i=byHash.get(h),k=t[h].status;if(i===undefined||k!=='success'&&k!=='failed')continue;const p=spotOf(i),x=p[0]+8*z,y=p[1]+7*z,r=3.2*Math.min(z,1.6);ctx.strokeStyle=k==='success'?(paper?'#1c7a43':'#5fd08a'):(paper?'#b3322f':'#ff6b5e');ctx.beginPath();if(k==='success'){ctx.moveTo(x-r,y);ctx.lineTo(x-r*.2,y+r*.8);ctx.lineTo(x+r*1.1,y-r)}else{ctx.moveTo(x-r,y-r);ctx.lineTo(x+r,y+r);ctx.moveTo(x+r,y-r);ctx.lineTo(x-r,y+r)}ctx.stroke()}
}

/* Summaries */
const sumKey=q=>`${q.n}@${C[q.c.at(-1)].h}`;
function summaryNote(q){if(!L)return'';const t=L.summaries?.[sumKey(q)];return t?`<p style="color:var(--ink)">${esc(t)}</p><p style="font-size:13px">Written by Claude from the commit messages.</p>`:L.claude?`<p><button class="act" type="button" data-sum="${q.i}">Summarize with Claude</button><small style="display:block">Sends this branch's commit messages and file names to Claude, not the code.</small></p>`:''}
async function askSummary(b){const q=G[+b.dataset.sum],k=sumKey(q);b.disabled=true;b.textContent='Reading the commits…';
  try{const j=await post('/api/summary',{name:q.n,tip:C[q.c.at(-1)].h});L.summaries={...L.summaries,[k]:j.text};if(S.pick===q.i&&S.commit<0&&!S.link)pickGroup(q.i,false)}catch(e){b.disabled=false;b.textContent='Try the summary again';const s=b.parentElement.querySelector('small');if(s)s.textContent=e.message}}

/* Branch buttons: always ask, never force */
function branchButtons(n){
  if(!mine(n))return'';const at=L.branch,b=(d,t)=>`<button class="act" type="button" data-do="${d}" data-name="${esc(n)}">${t}</button>`,o=[];
  if(n!==at){o.push(b('switch','Switch to it'));if(at!=='HEAD'&&!(at===D.main&&L.health.safe?.includes(n)))o.push(b('merge',`Merge into ${esc(at)}`))}if(L.health.safe?.includes(n))o.push(b('delete','Delete'));return o.length?`<p>${o.join('')}</p>`:'';
}
const deleteButton=n=>mine(n)?`<button class="act" type="button" data-do="delete" data-name="${esc(n)}" style="width:auto;margin:2px 0 0">Delete</button>`:'';
function askDo(d,n){
  const at=L.branch,w=workSummary(),tracked=L.dirty.length-w.un,p=L.health.pairs?.find(p=>p.a===at&&p.b===n||p.b===at&&p.a===n);let stop='';
  const T={switch:[`Switch to ${n}?`,`The files in your folder will change to match ${n}.${tracked?` You have ${pl(tracked,'uncommitted change')}. Git carries them along, or stops if any would be overwritten.`:''}`,'Switch'],
    merge:[`Merge ${n} into ${at}?`,`This adds the commits from ${n} to ${at} on this computer. Nothing is pushed.`,'Merge'],
    delete:[`Delete ${n}?`,`Only the name on this computer goes. All its commits are in ${D.main}, and any copy on the server stays. You can undo this until the app restarts.`,'Delete']}[d];
  if(d==='merge'&&tracked)stop=`You have ${pl(tracked,'uncommitted change')} to tracked files. Commit or stash them first, so the merge cannot mix with them.`;else if(d==='merge'&&p?.files.length)stop=`They conflict in ${pl(p.files.length,'file')}. Do this merge in your editor, where you can solve them.`;
  $('atitle').textContent=T[0];$('atext').textContent=stop||T[1];$('ayes').hidden=!!stop;$('ayes').disabled=false;$('ayes').textContent=T[2];$('ano').textContent=stop?'Close':'Cancel';$('ayes').onclick=()=>runDo(d,n);$('ask').showModal();$('ano').focus();
}
async function runDo(d,n){
  $('ayes').disabled=true;$('atext').textContent='Working…';
  try{const j=await post('/api/branch',{do:d,name:n,tip:L.heads[n]||'',on:L.branch});$('ask').close();whole();toast(j.done,d==='delete'?n:null);await poll()}
  catch(e){$('ayes').hidden=true;$('ano').textContent='Close';$('atext').textContent=`Git did not do it. ${e.message}`;if(!$('ask').open)$('ask').showModal()}
}
let toastT;function toast(t,undo){const el=$('toast');el.textContent=t+' ';if(undo){const b=document.createElement('button');b.type='button';b.className='act';b.style.margin='0 0 0 10px';b.textContent='Undo';b.onclick=()=>{el.hidden=true;runDo('restore',undo)};el.append(b)}el.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>el.hidden=true,undo?30000:6000)}
function moreMoments(){const m=[],h=L?.host;if(h?.host){const o=(h.mrs||[]).filter(x=>x.state==='opened').length,f=Object.values(h.tests||{}).filter(x=>x.status==='failed').length;m.push(h.on?{t:'Merge requests',d:`${num(o)} open. ${f?`Tests failed on ${pl(f,'commit')}.`:'No failed tests.'}`,go:showHost}:{t:'Connect GitLab',d:h.error||'Show merge requests and test results.',go:showHost})}
  const a=activity();m.push({t:'When the work happened',d:`${a.best[0]>1?`Longest streak: ${pl(a.best[0],'day')}. `:''}Busiest day: ${pl(a.days.get(a.top).length,'commit')}.`,go:showActivity},{t:'People',d:`${pl(new Set(C.map(c=>c.a)).size,'person')}, scored by volume of work.`.replace('persons','people'),go:showPeople});return m}
function moreClick(b){const s=b.dataset;if(s.do)askDo(s.do,s.name);else if(s.sum)askSummary(b);else if(s.person)showPerson(+s.person);else return false;return true}
function startMore(){const c=$('card');for(const t of ['click','keydown','pointerover','focusin'])c.addEventListener(t,slotInfo);$('ano').onclick=()=>$('ask').close()}
