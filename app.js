const $=id=>document.getElementById(id),ov=$('ov'),ctx=ov.getContext('2d'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),num=n=>n.toLocaleString('en-US'),pl=(n,w)=>`${num(n)} ${n===1?w:w.endsWith('ch')?w+'es':w+'s'}`;
const month=t=>new Date(t*1000).toLocaleDateString('en-US',{year:'numeric',month:'long'}),day=t=>new Date(t*1000).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'});
const span=s=>{const d=s/86400;return d<1?'less than a day':d<60?pl(Math.round(d),'day'):d<700?pl(Math.round(d/30.4),'month'):(d/365).toFixed(1).replace('.0','')+' years'};
const cam={x:0,y:0,z:1},goal={x:0,y:0,z:1};
const S={lens:'branch',cmp:null,hoverC:-1,commit:-1,file:-1,clash:null,now:calm?1:0,play:!calm,t:0,any:0,anyGoal:0,set:null,pick:-1,hover:-1,person:-1,moment:-1,paper:0,paperGoal:0,seen:false};
let W,H,dpr,moments=[],samples,tmp=[0,0],yearMarks=[];
const phone=()=>W<=860;
const base=()=>phone()?Math.min(W/2.5,H*.27):Math.min((W-620)/2.5,(H-(M?166:120))/2.12);
const center=()=>phone()?[W/2,H*.36]:[(W-60)/2+(W>1300?0:-6),(H-(M?92:44))/2];
const toScreen=(x,y)=>{const k=base()*cam.z,c=center();return[(x-cam.x)*k+c[0],(y-cam.y)*k+c[1]]};
const toWorld=(x,y)=>{const k=base()*cam.z,c=center();return[(x-c[0])/k+cam.x,(y-c[1])/k+cam.y]};

function light(list,level=255){ // null = everything
  S.set=list;S.anyGoal=list?1:0;if(list){R.goal.fill(0);list.forEach(k=>R.goal[k]=level)}
}
const nIds=()=>M?idHome.length:B.length,groupIds=g=>G[g].ids;
function relight(){
  if(M){if(S.marks)return light([...new Set(S.marks.list.map(i=>C[i].id))],75);if(S.file>=0)return light([...new Set(fileCommits(S.file).map(i=>C[i].id))],75);if(S.clash)return light(S.clash.flatMap(groupIds));if(S.hover>0)return light(groupIds(idHome[S.hover]));if(S.pick>=0)return light(groupIds(S.pick));const m=S.moment>=0?moments[S.moment].b:null;return light(m&&S.form&&S.form!=='aurora'?[...new Set(m.map(k=>idHome[k]))].flatMap(groupIds):m)}
  if(S.hover>0&&S.hover!==S.pick)return light([S.hover]);
  if(S.pick>0){const kin=[S.pick];const down=k=>nest[k].forEach(c=>{kin.push(c);down(c)});down(S.pick);return light(kin)}
  if(S.moment>=0&&moments[S.moment].b)return light(moments[S.moment].b);
  if(S.person>=0)return light(B.map((b,k)=>k).filter(k=>k&&B[k].c.some(c=>C[c].a===S.person)));
  light(null);
}
// The whole picture: normally centred at 1, but backed off when side branches reach past the edges.
function wide(){let a=0,b=0,c=0,d=0;for(const k in samples){const q=samples[k]?.box;if(q){a=Math.min(a,q[0]);b=Math.min(b,q[1]);c=Math.max(c,q[2]);d=Math.max(d,q[3])}}
  const u=base(),w=(phone()?W*.94:W-580)/u,h=(phone()?2.3:2.14),z=Math.min(1,w/(c-a||1),h/(d-b||1));return M&&z<.995?[(a+c)/2,(b+d)/2,z*.97]:[0,0,1]}
function fly(x,y,z){if(!x&&!y&&z===1)[x,y,z]=wide();goal.x=x;goal.y=y;goal.z=z;if(calm)Object.assign(cam,goal)}
function flyTo(ks){let a=9,b=9,c=-9,d=-9;for(const k of ks){const q=samples[k];if(!q||!q.length)continue;const w=q.w||0;for(const p of q){a=Math.min(a,p[0]-w);b=Math.min(b,p[1]-w);c=Math.max(c,p[0]+w);d=Math.max(d,p[1]+w)}}
  if(c<a)return;
  const z=Math.max(1,Math.min(16,Math.min((W-(phone()?40:660))/(c-a+.05),(H-(phone()?420:240))/(d-b+.05))/base()));fly((a+c)/2,(b+d)/2,z)}
const COIL='Each pod is a branch. Loops left the main line, and most came back.';let coilSamples;
function setForm(id,grow=true){
  const f=FORMS[id]||null;S.form=f?id:null;whole();spots.length=bodies.length=0;marksAt=[];
  uploadMesh(buildMesh(f));samples=f?bodies:coilSamples;fly(0,0,1);Object.assign(cam,goal);$('sub').textContent=`${num(C.length)} commits. ${f?f.read:COIL}`;
  document.querySelectorAll('#forms button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===(S.form||'coil')));
  if(grow&&!calm){S.now=0;S.rate=9;S.play=true}else finish();sync();
}
const finish=()=>{S.now=1;S.play=false;sync()};
function sync(){$('play').textContent=S.play?'Pause':S.now>=1?'Regrow':'Grow';$('time').value=S.now;$('year').textContent=M?new Date(D.T(S.now)*1000).toLocaleDateString('en-US',{month:'short',day:'numeric'}):new Date(D.T(S.now)*1000).getUTCFullYear()}

function pickGroup(g,move=true){
  if(S.cmp!=null){const a=S.cmp,z=G[g].c.at(-1);if(z===a)return;S.cmp=null;return showCompare(a,z)}
  clearInfo();S.pick=g;S.moment=S.hover=-1;finish();const q=G[g];if(move)flyTo(q.ids);
  const names=new Map();q.c.forEach(c=>names.set(C[c].a,(names.get(C[c].a)||0)+1));const who=[...names].sort((a,b)=>b[1]-a[1]).map(([a,n])=>`${esc(people.names[a])}${names.size>1?` (${n})`:''}`).join(', ');
  const first=C[q.c[0]].t,last=C[q.c[q.c.length-1]].t,own=q.ids.filter(k=>k<B.length),ended=own.find(k=>B[k].o),btn=i=>`<button class="act" type="button" data-g="${i}" style="margin:0">${esc(G[i].n)}</button>`,refs=D.refs.filter(([n,c])=>n!==q.n&&C[c].g===g).map(r=>esc(r[0]));
  const stretches=q.ids.length,fate=ended===undefined?'':B[ended].o===2?'It was dropped and deleted, and only survives in your local git log.':'It was never merged.';
  $('card').innerHTML=`<h2>${esc(q.n)}</h2><p><strong>${pl(q.c.length,'commit')}</strong> by ${who}.</p>
   <p>${day(first)===day(last)?`All on ${day(first)}.`:`From ${day(first)} to ${day(last)}${stretches>1?`, in ${stretches} stretches`:''}.`} ${fate}</p>`
   +branchNote(q)+(q.from>=0&&q.from!==g?`<p>Grew from ${btn(q.from)}.</p>`:'')+(q.kids.length?`<p>Led to ${q.kids.map(btn).join(', ')}.</p>`:'')+(refs.length?`<p>Also resting on its commits: ${refs.join(', ')}.</p>`:'')
   +`<ol>${q.c.slice(-7).reverse().map(c=>`<li><button type="button" data-c="${c}">${esc(C[c].s)}<span>${delta(C[c])}${day(C[c].t)}</span></button></li>`).join('')}</ol><button class="act" type="button" data-back>Back to the whole</button>`;
  $('card').hidden=false;$('moments').hidden=true;$('card').parentElement.scrollTop=0;marks();relight();
}
function podMoments(){
  const m=[],ids=gs=>[...new Set(gs)].flatMap(groupIds),days={};C.forEach(c=>(days[day(c.t)]??=[]).push(c));
  const [d0,cs]=Object.entries(days).sort((a,b)=>new Set(b[1].map(c=>c.g)).size-new Set(a[1].map(c=>c.g)).size||b[1].length-a[1].length)[0],gs=new Set(cs.map(c=>c.g));
  if(gs.size>2)m.push({t:`${gs.size} branches in one day`,d:`${pl(cs.length,'commit')} on ${d0}.`,b:[...new Set(cs.map(c=>c.id))],zoom:1});
  const by=o=>B.map((_,k)=>k).filter(k=>B[k].o===o),name=ks=>ks.map(k=>G[idHome[k]].n).join(' and '),lost=by(2),open=by(1);
  if(lost.length)m.push({t:'Tried and dropped',d:`${name(lost)}. Deleted, but still in your local git log.`,b:lost,zoom:1});
  if(open.length)m.push({t:'Never merged',d:`${name(open)}, last touched ${day(C[B[open[0]].c[B[open[0]].c.length-1]].t)}.`,b:open,zoom:1});
  const spine=B[0].c;let gap=0,gi=0;for(let i=1;i<spine.length;i++){const v=C[spine[i]].t-C[spine[i-1]].t;if(v>gap){gap=v;gi=i}}
  if(gap>14*86400)m.push({t:'The long silence',d:`${span(gap)} without a commit here, from ${day(C[spine[gi-1]].t)}.`,b:[C[spine[gi]].id]});
  const base=D.refs.find(r=>/^(main|master)$/.test(r[0]));if(base&&B[0].c.at(-1)!==base[1]){const seen=new Set(),st=[base[1]];while(st.length){const c=st.pop();if(seen.has(c))continue;seen.add(c);st.push(...C[c].par)}
    const tip=new Set(),s2=[B[0].c.at(-1)];while(s2.length){const c=s2.pop();if(tip.has(c))continue;tip.add(c);s2.push(...C[c].par)}const n=[...tip].filter(c=>!seen.has(c)).length;if(n>5)m.push({t:`Where ${base[0]} stopped`,d:`Local ${base[0]} is ${num(n)} commits behind ${D.main}.`,b:groupIds(C[base[1]].g)})}
  m.unshift(...infoMoments());
  const big=[...people.names.keys()].sort((a,b)=>people.count[b]-people.count[a])[1];if(big!==undefined)m.push({t:`${people.names[big]}’s part`,d:`${num(people.count[big])} of ${num(C.length)} commits, on the lit branches.`,b:ids(C.filter(c=>c.a===big).map(c=>c.g))});
  return m;
}
function pick(k,move=true){
  if(M&&k>0)return pickGroup(idHome[k],move);
  S.pick=k;S.moment=-1;S.person=-1;S.hover=-1;
  if(k>0){if(S.now<B[k].s1)finish();if(move)flyTo([k]);card(k)}else{$('card').hidden=true;$('moments').hidden=false}
  marks();relight();
}
function card(k){
  const b=B[k],who=[...new Set(b.c.map(c=>C[c].a))].sort((x,y)=>b.c.filter(c=>C[c].a===y).length-b.c.filter(c=>C[c].a===x).length),names=who.slice(0,2).map(a=>esc(people.names[a])).join(' and ')+(who.length>2?` and ${num(who.length-2)} more`:'');
  const swallowed=b.m.length===1&&nest[k].length>20,hs=[...new Map(hits[k].map(h=>[B[h[0]].n,h])).values()].slice(0,3);
  $('card').innerHTML=`<h2>${esc(b.n)}</h2><p><strong>${pl(b.c.length,'commit')}</strong> by ${names}.</p>
   <p>Left ${esc(B[b.p].n)} on ${day(b.t0)} and ${b.o?'is still out there.':`came back after ${span(b.t1-b.t0)}${b.m.length>1?`, merging ${b.m.length} times along the way`:''}.`}${nest[k].length?` ${pl(nest[k].length,'branch')} grew from it.`:''}</p>`
   +(swallowed?`<p>So much grew here that this was probably ${esc(D.main)} itself for a while, before a merge folded it back in.</p>`:'')
   +(hs.length?`<p>Changed the same files at the same time as ${hs.map(h=>`<button class="act" type="button" data-k="${h[0]}" style="margin:0">${esc(B[h[0]].n)}</button>`).join(', ')}.</p>`:'')
   +`<ol>${b.c.slice(-6).reverse().map(c=>`<li>${esc(C[c].s)}<span>${esc(people.names[C[c].a])}, ${day(C[c].t)}</span></li>`).join('')}</ol>${b.p>0?`<button class="act" type="button" data-k="${b.p}">Go to its parent</button>`:''}<button class="act" type="button" data-back>Back to the whole</button>`;
  $('card').hidden=false;$('moments').hidden=true;
}
function marks(){
  const on=M?S.pick:S.person;document.querySelectorAll('#people button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.a===on));$('people').classList.toggle('some',on>=0);
  document.querySelectorAll('#moments button').forEach((b,i)=>b.setAttribute('aria-pressed',i===S.moment));
}
function whole(){S.cmp=null;clearInfo();S.pick=S.moment=S.person=S.hover=-1;$('card').hidden=true;$('moments').hidden=false;marks();relight();fly(0,0,1)}

function findMoments(){
  const by={};C.forEach(c=>{const y=new Date(c.t*1000).getUTCFullYear();(by[y]??={})[c.a]=(by[y][c.a]||0)+1});
  const lead=Object.entries(by).map(([y,o])=>[+y,...Object.entries(o).filter(([a])=>!isBot(people.names[a])).sort((a,b)=>b[1]-a[1])[0]||[]]).filter(x=>x[1]!==undefined);
  const during=(a,b,who)=>B.map((_,k)=>k).filter(k=>k&&B[k].t1>=a&&B[k].t1<b&&(who===undefined||B[k].c.some(c=>C[c].a===who))),ys=y=>Date.UTC(y,0,1)/1000,m=[];
  const eras=[];for(const [y,a] of lead){const l=eras[eras.length-1];if(l&&l.a===+a)l.y1=y;else eras.push({a:+a,y0:y,y1:y})}
  eras.sort((p,q)=>(q.y1-q.y0)-(p.y1-p.y0)).slice(0,3).sort((p,q)=>p.y0-q.y0).forEach((e,i,all)=>m.push({t:i?`${people.names[e.a]} takes over`:`${people.names[e.a]} begins`,d:e.y0===e.y1?`Led the work in ${e.y0}.`:`Led the work from ${e.y0} to ${e.y1===new Date(T1*1000).getUTCFullYear()?'today':e.y1}.`,b:during(ys(e.y0),ys(e.y1+1),e.a)}));
  const one=B.map((_,k)=>k).filter(k=>k&&B[k].m.length===1),big=[...one].sort((a,b)=>nest[b].length-nest[a].length)[0];
  if(big&&nest[big].length>20)m.push({t:'Main loses its way',d:`For ${span(B[big].t1-B[big].t0)}, ${num(nest[big].length)} branches grew on a side path instead.`,k:big});
  const old=one.filter(k=>k!==big).sort((a,b)=>(B[b].t1-B[b].t0)-(B[a].t1-B[a].t0))[0];if(old)m.push({t:'The longest way home',d:`${B[old].n} came back after ${span(B[old].t1-B[old].t0)}.`,k:old});
  const mo={};C.forEach(c=>{const q=new Date(c.t*1000),k=q.getUTCFullYear()*12+q.getUTCMonth();mo[k]=(mo[k]||0)+1});const [bk,bn]=Object.entries(mo).sort((a,b)=>b[1]-a[1])[0],ba=Date.UTC(0,+bk)/1000,Y=Math.floor(bk/12),M=bk%12,from=Date.UTC(Y,M,1)/1000,to=Date.UTC(Y,M+1,1)/1000;
  const bb=during(from,to);if(bb.length)m.push({t:'The busiest month',d:`${num(bn)} commits in ${month(from+864e3)}.`,b:bb,zoom:1});
  const open=B.map((_,k)=>k).filter(k=>B[k].o);if(open.length)m.push({t:open.length===1?'One loose thread':`${open.length} loose threads`,d:`${open.slice(0,2).map(k=>B[k].n).join(' and ')}${open.length>2?` and ${open.length-2} more`:''} not merged yet.`,b:open,zoom:1});
  return m;
}
function drawLabels(){
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);if(M)drawInfo();const css=getComputedStyle(document.documentElement),ink=css.getPropertyValue('--ink'),ink2=css.getPropertyValue('--ink2'),halo=css.getPropertyValue('--halo'),used=[];
  const put=(s,x,y,size,color,force,serif)=>{ctx.font=`${size}px ${serif?'"Noto Serif Display",Didot,Palatino,Georgia,serif':'Lato,"Segoe UI",system-ui,sans-serif'}`;const w=ctx.measureText(s).width,r=[x-w/2-6,y-size,x+w/2+6,y+6];
    if(x<-50||x>W+50||y<0||y>H)return false;if(!force&&used.some(o=>r[0]<o[2]&&r[2]>o[0]&&r[1]<o[3]&&r[3]>o[1]))return false;used.push(r);ctx.textAlign='center';ctx.lineJoin='round';ctx.lineWidth=3.5;ctx.strokeStyle=halo;ctx.globalAlpha=.6;ctx.strokeText(s,x,y);ctx.globalAlpha=1;ctx.fillStyle=color;ctx.fillText(s,x,y);return true};
  if(!phone()){used.push([W-330,0,W,Math.min(H-110,$('moments').hidden?$('card').offsetHeight+60:$('moments').offsetHeight+130)],[0,0,300,140],[0,H-290,240,H]);}used.push([0,H-(M?122:76),W,H]);if(phone())used.push([0,0,W,118],[0,H*.69-152,W,H]);
  if(M)return podLabels(put,ink,ink2);
  const f=S.hover>0?S.hover:S.pick;
  const spot=k=>{const b=B[k],s=(b.s0+b.s1)/2,o=offset(k,b.o?b.s1:s),p=place(b.o?b.s1:s,o+b.dir*.012/Math.sqrt(cam.z));sway(p[0],p[1],o,S.t,tmp);return toScreen(tmp[0],tmp[1])};
  if(f>0){let p=spot(f);if(p[0]<0||p[0]>W||p[1]<20||p[1]>H-80)p=[Math.max(150,Math.min(W-150,p[0])),Math.max(40,Math.min(H-100,p[1]))];put(B[f].n,p[0],p[1]-6,19,ink,true,true)}
  for(const [s,y] of yearMarks)if(s<S.now){const p=place(s,-.034/Math.sqrt(cam.z)),q=toScreen(p[0],p[1]);put(y,q[0],q[1]+5,13,ink2)}
  const px=base()*cam.z;
  if(cam.z>1.8||S.set){const list=(S.set&&S.set.length<40?S.set:cam.z>1.8?R.order:[]);let n=0;for(const k of list){if(n>45)break;const b=B[k];if(k===f||b.s1>S.now+.001)continue;if(!(S.set&&S.set.length<8)&&Math.abs(b.h)*px<22)continue;if(S.set&&!R.goal[k])continue;const p=spot(k);if(p[0]<0||p[0]>W||p[1]<0||p[1]>H)continue;if(put(b.n.slice(0,34),p[0],p[1]-3,13,ink))n++}}
  if(cam.z>5&&f>0)for(const c of B[f].c.slice(-40)){const q=C[c];sway(q.x,q.y,q.off,S.t,tmp);const p=toScreen(tmp[0],tmp[1]);put(q.s.slice(0,46),p[0],p[1]+20,13,ink2)}
}
const podSpot=id=>{const inner=G[idHome[id]].inner;if(inner&&!S.form){const c=C[G[idHome[id]].c[0]];return toScreen(c.x,c.y+.05)}if(S.form){const p=spots[idHome[id]];sway(p[0],p[1],p[2],S.t,tmp);return toScreen(tmp[0],tmp[1])}if(id>=B.length){const q=SEG[id-B.length],s=(q.s0+q.s1)/2,side=-1,p=place(s,side*(q.w+.03/Math.sqrt(cam.z)));return toScreen(p[0],p[1])}
  const b=B[id],s=b.o?b.s1:b.s0+(b.s1-b.s0)*Math.pow(.5,1/b.skew),o=offset(id,s),p=place(s,o+b.dir*.03/Math.sqrt(cam.z));sway(p[0],p[1],o,S.t,tmp);return toScreen(tmp[0],tmp[1])};
function podLabels(put,ink,ink2){
  const focus=S.hover>0?idHome[S.hover]:S.pick,start=id=>G[idHome[id]].inner?birth(G[idHome[id]]):id>=B.length?SEG[id-B.length].s0:C[B[id].c[0]].at;
  if(S.hoverC>=0||S.commit>=0){const c=C[S.hoverC>=0?S.hoverC:S.commit];sway(c.x,c.y,c.off,S.t,tmp);const p=toScreen(tmp[0],tmp[1]);put(c.s.length>60?c.s.slice(0,58)+'…':c.s,Math.max(200,Math.min(W-200,p[0])),p[1]-16,15,ink,true)}
  const items=[];G.forEach((g,i)=>{const list=g.ids.length<2?[...g.ids]:[...g.ids].sort((a,b)=>(b>=B.length?SEG[b-B.length].c.length:B[b].c.length)-(a>=B.length?SEG[a-B.length].c.length:B[a].c.length));if(S.form)list.length=1;list.forEach((id,j)=>items.push({id,i,j,n:g.c.length}))});
  items.sort((a,b)=>(b.i===focus)-(a.i===focus)||a.j-b.j||b.n-a.n);
  for(const q of items){if((S.form?birth(G[q.i]):start(q.id))>S.now)continue;const lit=!S.set||R.goal[q.id];if(!lit)continue;if(q.j&&q.i!==focus&&cam.z<1.7)continue;const p=podSpot(q.id);put(G[q.i].n,p[0],p[1]+5,q.i===focus&&!q.j?19:14,ink,q.i===focus&&!q.j,q.i===focus&&!q.j)}
  if(S.form){for(const [x,y,t,s] of marksAt)if(s<S.now){const q=toScreen(x,y);put(t,q[0],q[1],13,ink2)}}
  else for(const [s,y] of yearMarks)if(s<S.now){const p=place(s,(SEG.find(q=>q.s1>=s)||SEG[0]).w+.045),q=toScreen(p[0],p[1]);put(y,q[0],q[1]+5,13,ink2)}
  if(cam.z>2.6&&S.commit<0&&S.file<0){const px=base()*cam.z;C.forEach((c,i)=>{if(c.at>S.now||S.set&&!R.goal[c.id])return;sway(c.x,c.y,c.off,S.t,tmp);const p=toScreen(tmp[0],tmp[1]);put(c.s.length>44?c.s.slice(0,42)+'…':c.s,p[0],p[1]+20,13,ink2)})}
}
function nearest(mx,my){const [x,y]=toWorld(mx,my),k=base()*cam.z;let best=-1,d=(13/k)**2;
  for(let b=1;b<nIds();b++){const p=samples[b];if(!p||!p.length)continue;const bx=p.box,wide=p.w||0,m=.03;if(p[0][3]>S.now)continue;if(x<bx[0]-m||x>bx[2]+m||y<bx[1]-m||y>bx[3]+m)continue;
    let ax,ay;for(let i=0;i<p.length;i++){if(p[i][3]>S.now)break;sway(p[i][0],p[i][1],p[i][2],S.t,tmp);const px=tmp[0],py=tmp[1];if(i){const dx=px-ax,dy=py-ay,u=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1))),e=Math.hypot(ax+dx*u-x,ay+dy*u-y),q=(Math.max(0,e-wide)+.12*Math.min(e,wide))**2;if(q<d){d=q;best=b}}ax=px;ay=py}}return best}
let last=0,litMoving=true;
function frame(t){
  const dt=Math.min(.05,(t-last)/1000);last=t;if(!calm)S.t+=dt;
  if(S.play){S.now=Math.min(1,S.now+dt/(S.rate||24));if(S.now>=1)S.play=false;sync()}
  const e=1-Math.exp(-dt*4.2);cam.z*=Math.pow(goal.z/cam.z,e);cam.x+=(goal.x-cam.x)*e;cam.y+=(goal.y-cam.y)*e;
  const q=1-Math.exp(-dt*9);S.any+=(S.anyGoal-S.any)*q;S.paper+=(S.paperGoal-S.paper)*q;
  if(S.set){for(let i=0;i<R.val.length;i++){R.val[i]+=(R.goal[i]-R.val[i])*q;R.lit[i]=R.val[i]}uploadLit()}
  const c=center(),k=base()*cam.z;
  render({cx:cam.x-(c[0]-W/2)/k,cy:cam.y-(c[1]-H/2)/k,scale:k*dpr,t:S.t,now:S.now>=1?1.01:S.now,any:S.any,paper:S.paper,zoom:cam.z,dpr});drawLabels();requestAnimationFrame(frame);
}
function size(){W=innerWidth;H=innerHeight;dpr=Math.min(2,devicePixelRatio||1);for(const c of [canvas,ov]){c.width=W*dpr;c.height=H*dpr}}
function wire(){
  let drag=null;const pts=new Map();
  canvas.addEventListener('wheel',e=>{e.preventDefault();const f=Math.exp(-e.deltaY*.0016),z=Math.max(.5,Math.min(60,goal.z*f)),c=center(),b=base(),ux=(e.clientX-c[0])/b,uy=(e.clientY-c[1])/b;goal.x+=ux/goal.z-ux/z;goal.y+=uy/goal.z-uy/z;goal.z=z},{passive:false});
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);drag={x:e.clientX,y:e.clientY,moved:false,gap:0}};
  canvas.onpointermove=e=>{
    if(pts.has(e.pointerId)){const o=pts.get(e.pointerId),k=base()*goal.z;pts.set(e.pointerId,[e.clientX,e.clientY]);if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;
      if(pts.size===2){const [a,b]=[...pts.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(drag.gap)goal.z=Math.max(.5,Math.min(60,goal.z*g/drag.gap));drag.gap=g;drag.moved=true}else if(drag.moved){goal.x-=(e.clientX-o[0])/k;goal.y-=(e.clientY-o[1])/k;canvas.style.cursor='grabbing'}return}
    if(e.pointerType==='touch')return;S.hoverC=M?nearestCommit(e.clientX,e.clientY):-1;const h=nearest(e.clientX,e.clientY);if(h!==S.hover){S.hover=h;relight()}canvas.style.cursor=h>0||S.hoverC>=0||onBud(e.clientX,e.clientY)?'pointer':'grab'};
  const up=e=>{pts.delete(e.pointerId);if(drag&&!drag.moved&&e.type==='pointerup'){const hc=M?nearestCommit(e.clientX,e.clientY):-1;if(M&&onBud(e.clientX,e.clientY))showWork();else if(hc>=0)showCommit(hc);else{const h=nearest(e.clientX,e.clientY);h>0?pick(h,cam.z<2.5):S.pick>=0||S.set?whole():0}}canvas.style.cursor='grab'};canvas.onpointerup=canvas.onpointercancel=up;
  canvas.onpointerleave=()=>{S.hoverC=-1;if(S.hover>0){S.hover=-1;relight()}};
  $('play').onclick=()=>{if(!S.play&&S.now>=1){S.now=0;S.rate=24;whole()}S.play=!S.play;sync()};
  $('time').oninput=e=>{S.play=false;S.now=+e.target.value;sync()};
  $('paper').onclick=()=>{const on=!S.paperGoal;S.paperGoal=on?1:0;document.documentElement.toggleAttribute('data-paper',on);$('paper').textContent=on?'Night':'Paper'};
  $('people').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.area)return showArea(+b.dataset.area);const a=+b.dataset.a;if(M)return S.pick===a?whole():pickGroup(a);const on=S.person===a;whole();if(!on){S.person=a;marks();relight()}};
  $('moments').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i,m=moments[i];if(S.moment===i)return whole();finish();if(m.go)return m.go();if(m.k)return pick(m.k);whole();S.moment=i;marks();relight();if(m.zoom)flyTo(m.b)};
  $('card').onclick=e=>{const b=e.target.closest('button');if(!b||infoClick(b))return;'back'in b.dataset?whole():b.dataset.g?pickGroup(+b.dataset.g):pick(+b.dataset.k)};
  $('q').oninput=e=>e.target.setCustomValidity('');
  $('q').onkeydown=e=>{if(e.key!=='Enter')return;const v=e.target.value.trim().toLowerCase();if(!v)return;if(M){const g=[G.findIndex(q=>q.n.toLowerCase()===v),G.findIndex(q=>q.n.toLowerCase().includes(v))].find(i=>i>=0),exact=g!==undefined&&G[g].n.toLowerCase()===v,file=exact?-1:findFile(v);if(file>=0&&(g===undefined||/[./]/.test(v)))follow(file);else if(g!==undefined)pickGroup(g);else{e.target.setCustomValidity('No branch or file matches that.');e.target.reportValidity()}return}const f=t=>B.findIndex((b,k)=>k&&t(b)),k=[f(b=>b.pr===v||b.pr==='#'+v),f(b=>b.n.toLowerCase()===v),f(b=>b.n.toLowerCase().includes(v))].find(i=>i>0);
    if(k){finish();pick(k)}else{e.target.setCustomValidity('No branch matches that.');e.target.reportValidity()}};
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!/TEXTAREA|INPUT/.test(e.target.tagName)&&!$('diff').open&&!$('ask').open)whole()});addEventListener('resize',size);
}
function prepare(){
    yearMarks.length=0;R.goal=new Uint8Array(R.lit.length);R.val=new Float32Array(R.lit.length);R.order=B.map((_,k)=>k).slice(1).sort((a,b)=>Math.abs(B[b].h)-Math.abs(B[a].h));
    samples=B.map((b,k)=>{if(!k)return[];const n=Math.round(Math.max(10,Math.min(120,(b.s1-b.s0)*700))),p=[];for(let i=0;i<=n;i++){const s=b.s0+(b.s1-b.s0)*i/n,o=offset(k,s);p.push([...place(s,o),o,s])}p.box=[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];return p});
    if(M)SEG.forEach(q=>{const p=[],n=Math.round(Math.max(8,(q.s1-q.s0)*260));for(let i=0;i<=n;i++){const s=q.s0+(q.s1-q.s0)*i/n;p.push([...place(s,0),0,s])}p.w=q.w;p.box=[Math.min(...p.map(v=>v[0]))-q.w,Math.min(...p.map(v=>v[1]))-q.w,Math.max(...p.map(v=>v[0]))+q.w,Math.max(...p.map(v=>v[1]))+q.w];samples[q.id]=p});
    if(M){const a=new Date(T0*1000);let lastS=0;for(let i=1;i<240;i++){const t=Date.UTC(a.getUTCFullYear(),a.getUTCMonth()+i,1)/1000;if(t>T1)break;const c=B[0].c.find(c=>C[c].t>=t);if(c===undefined)break;const s=C[c].at;if(s-lastS>.03){yearMarks.push([s,new Date(C[c].t*1000).toLocaleDateString('en-US',{month:'long',timeZone:'UTC'})]);lastS=s}}}
    else for(let y=new Date(T0*1000).getUTCFullYear()+1;Date.UTC(y,0,1)/1000<T1;y++)yearMarks.push([D.S(Date.UTC(y,0,1)/1000),String(y)]);
    document.title=D.repo+', a living repository';$('name').textContent=D.repo;$('sub').textContent=`${num(C.length)} commits and ${num(B.length-1)} branches by ${num(people.names.length)} people, grown from the center outward.`;
    $('people').innerHTML=people.top.map((a,i)=>`<button type="button" data-a="${a}" aria-pressed="false"><i style="background:${PALETTE[i]}"></i>${esc(people.names[a])}</button>`).join('')+`<span style="display:flex;align-items:center;gap:10px;color:var(--ink2)"><i style="background:${OTHER}"></i>Everyone else</span>`;
    if(M){$('sub').textContent=`${num(C.length)} commits, grown from the center outward. Each pod is a branch. Loops left the main line, and most came back.`;document.documentElement.toggleAttribute('data-pods',true);$('people').setAttribute('aria-label','Branches');$('people').innerHTML=G.map(g=>`<button type="button" data-a="${g.i}" aria-pressed="false"><i style="background:rgb(${g.base.map(v=>Math.round(v*255))})"></i>${esc(g.n)}</button>`).join('')}
    moments=M?podMoments():findMoments();$('moments').innerHTML=moments.map((m,i)=>`<button type="button" data-i="${i}" aria-pressed="false"><b>${esc(m.t)}</b><small>${esc(m.d)}</small></button>`).join('');
    if(M){G.filter(g=>g.inner).forEach(g=>{const c=C[g.c[0]],p=[[c.x,c.y,c.off,c.at],[c.x+.001,c.y,c.off,c.at]];p.w=.012;p.box=[c.x-.012,c.y-.012,c.x+.013,c.y+.012];samples[g.ids[0]]=p});coilSamples=samples;}
}
// History changed underneath us: rebuild everything that depends on it.
function podSetup(){resizeLit(nIds());S.set=null;paintLens();uploadMesh(buildMesh());prepare();legend()}
(async()=>{
  try{
    if(!gl)throw Error('This page needs WebGL 2, which this browser has turned off.');
    const r=await fetch((new URLSearchParams(location.search).get('repo')||'history').replace(/[^\w-]/g,'')+'.json',{cache:'no-cache'});if(!r.ok)throw Error('No history found. Run build.py on a repository first.');
    load(await r.json());size();initGL(buildMesh(),nIds());prepare();
    if(M){$('forms').hidden=false;$('forms').innerHTML=[['coil',{name:'Coil'}],...Object.entries(FORMS)].map(([k,f])=>`<button type="button" data-f="${k}">${f.name}</button>`).join('');
      $('forms').onclick=e=>{const b=e.target.closest('button');if(b){history.replaceState(null,'','#'+b.dataset.f);setForm(b.dataset.f)}};addEventListener('hashchange',()=>setForm(location.hash.slice(1)));setForm(location.hash.slice(1))}
    if(M)startInfo();
    wire();sync();$('msg').hidden=true;requestAnimationFrame(t=>{last=t;frame(t)});
  }catch(e){$('msg').textContent=e.message;console.error(e)}
})();
