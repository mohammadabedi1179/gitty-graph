const $=id=>document.getElementById(id),tip=$('tip');
const COL={past:'#338ced',future:'#e76624',par:'#e24d8b',pick:'#f0b429',kin:'#00a888',ink:'#efefef',ink2:'#a3a3a3',grid:'#303030',bg:'#191919'};
const DAY=86400,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const date=t=>new Date(t*1000).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'});
const span=s=>{const d=s/DAY,p=(n,u)=>{n=Math.round(n);return`${n} ${u}${n===1?'':'s'}`};return d<1/24?'under an hour':d<1?p(d*24,'hour'):d<60?p(d,'day'):d<730?p(d/30.4,'month'):(d/365).toFixed(1)+' years'};
const num=n=>n.toLocaleString('en-US'),pl=(n,w)=>`${num(n)} ${w}${n===1?'':w.endsWith('ch')?'es':'s'}`;
let D,C,B,kidsOf=[],nestOf=[],hits=[],T0,T1,cur='parallel';
const S={branch:-1,commit:-1,hoverC:-1,hoverB:-1};
const zoom={parallel:{k:1,x:0},arcs:{k:1,x:0},drift:{k:1,x:0}};
const log=v=>Math.log1p(v);

const dup=new Map();
function label(b){return b!==B[0]&&dup.get(b.n)>1?`${b.n} (${b.pr||new Date(b.t1*1000).getFullYear()})`:b.n}
function text(g,s,x,y,o={}){g.font=`${o.size||12}px system-ui,sans-serif`;g.textAlign=o.align||'left';g.lineJoin='round';g.lineWidth=4;g.strokeStyle=COL.bg;g.strokeText(s,x,y);g.fillStyle=o.color||COL.ink2;g.fillText(s,x,y)}
const zx=(v,z,W,m)=>m+(v*z.k+z.x)*(W-2*m);       // v in 0..1 -> screen x

/* Cone: which commits come before, after, or in parallel with commit i. Exact, by walking the graph. */
let coneKey=-1,cone;
function getCone(i){
  if(i===coneKey)return cone;
  const a=new Uint8Array(C.length);let st=[i];
  while(st.length)for(const p of C[st.pop()].par)if(!a[p]){a[p]=1;st.push(p)}
  st=[i];while(st.length)for(const p of kidsOf[st.pop()])if(!a[p]){a[p]=2;st.push(p)}
  a[i]=3;coneKey=i;return cone=a;
}
function kin(k){const s=new Set();if(k<0)return s;for(let p=B[k].p;p>0;p=B[p].p)s.add(p);const w=j=>nestOf[j].forEach(c=>{s.add(c);w(c)});if(k>0)w(k);return s}

/* 1. Parallel history. x = order in the graph, y = how many commits happened in parallel. */
const P={
  pos(i,W,H,z,m){const c=C[i],mid=H*.42,h=log(c.con)/log(maxCon);return[zx(c.u,z,W,m),c.b===0?mid-6-h*(mid-34):mid+6+h*(H-mid-44)]},
  draw(g,W,H,z,big){
    const m=big?36:8,mid=H*.42,i=S.hoverC>=0?S.hoverC:S.commit,a=i>=0?getCone(i):null;
    if(big){
      for(const v of [1,10,100,1000])if(v<=maxCon){const h=log(v)/log(maxCon);for(const y of [mid-6-h*(mid-34),mid+6+h*(H-mid-44)]){g.strokeStyle='#262626';g.lineWidth=1;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();text(g,num(v),6,y-3,{size:11})}}
      let last=-99;for(const y of years){const x=zx(y.u,z,W,m);if(x-last<44||x<30||x>W-20)continue;last=x;text(g,y.y,x,H-10,{align:'center'})}
    }
    const n=C.length,xs=new Float32Array(n),ys=new Float32Array(n);
    for(let j=0;j<n;j++){const p=this.pos(j,W,H,z,m);xs[j]=p[0];ys[j]=p[1]}
    const cls=[COL.par,COL.past,COL.future];
    const pass=(sel,color,alpha,r)=>{
      g.globalAlpha=alpha*(big?.3:.18);g.strokeStyle=color;g.lineWidth=big?.7:.4;g.beginPath();
      for(let j=0;j<n;j++)if(sel(j))for(const p of C[j].par){if((xs[j]<0&&xs[p]<0)||(xs[j]>W&&xs[p]>W))continue;g.moveTo(xs[p],ys[p]);g.lineTo(xs[j],ys[j])}
      g.stroke();g.globalAlpha=alpha;g.fillStyle=color;
      for(let j=0;j<n;j++)if(sel(j)&&xs[j]>-5&&xs[j]<W+5)g.fillRect(xs[j]-r,ys[j]-r,r*2,r*2);
      g.globalAlpha=1};
    const r=big?Math.min(3,1.1+Math.log2(z.k)*.35):.6;
    if(a)for(const k of [1,2,0])pass(j=>a[j]===k,cls[k],k?.7:1,k?r:r*1.35);
    else{pass(j=>C[j].con>0,'#84b9f3',.75,r);pass(j=>C[j].con===0,COL.ink,1,r)}
    if(S.branch>0){g.fillStyle=COL.pick;for(const j of B[S.branch].c){g.beginPath();g.arc(xs[j],ys[j],big?3.6:1.6,0,7);g.fill()}}
    if(i>=0){g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(xs[i],ys[i],big?7:3,0,7);g.stroke()}
    if(big){text(g,'Commits on '+D.main,m+18,22,{color:COL.ink,size:13});text(g,'Commits on other branches',m+18,H-30,{color:COL.ink,size:13});
      if(a){const c=C[i],pin=xs[i]>W/2?'right':'left',x=pin==='left'?W-m:m+18,al=pin==='left'?'right':'left';
        text(g,`${num(c.na)} before`,x,44,{color:COL.past,size:15,align:al});text(g,`${num(c.nd)} after`,x,64,{color:COL.future,size:15,align:al});text(g,`${num(c.con)} in parallel`,x,84,{color:'#f27fb0',size:15,align:al})}}
  },
  hit(x,y,W,H,z){let best=-1,d=196;for(let i=0;i<C.length;i++){const p=this.pos(i,W,H,z,36),q=(p[0]-x)**2+(p[1]-y)**2;if(q<d){d=q;best=i}}return{c:best}},
  read:'Every commit, placed by how much work was happening in parallel with it. The further from the center line, the more commits exist that it neither built on nor led to. Point at any commit to split the whole history into before, after and in parallel.',
  key:()=>[[COL.ink,'White: the whole project passes through this commit'],['#84b9f3','Had parallel work'],[COL.past,'Before'],[COL.future,'After'],[COL.par,'In parallel']]
};

/* 2. Branch arcs. A branch rises from its parent at the fork and lands at the merge; nested ones ride on it. */
const A={
  geo(W,H,z,m){
    const X=t=>zx((t-T0)/(T1-T0),z,W,m),base=H*.64,memo=[];
    const h=k=>{if(memo[k]!==undefined)return memo[k];const b=B[k],w=X(b.t1)-X(b.t0),room=(b.dir<0?H*.2:H*.34)*.55**(b.depth-1);return memo[k]=Math.max(3,room*(1-Math.exp(-w*1.5/room)))};
    const y=(k,t)=>{if(k<=0)return base;const b=B[k],u=b.t1>b.t0?Math.max(0,Math.min(1,(t-b.t0)/(b.t1-b.t0))):.5,open=b.o&&u>.5;
      return y(b.p,t)-b.dir*h(k)*(open?1:Math.sqrt(4*u*(1-u)))};
    return{X,y,h,base}
  },
  path(g,G,k){const b=B[k],a=G.X(b.t0),w=G.X(b.t1)-a,n=Math.max(4,Math.min(60,w/3|0));
    if(w<1.5){g.moveTo(a,G.y(b.p,b.t0));g.lineTo(a+w/2,G.y(b.p,b.t0)-b.dir*G.h(k));return}
    for(let i=0;i<=n;i++){const u=(1-Math.cos(i/n*Math.PI))/2,t=b.t0+(b.t1-b.t0)*u;i?g.lineTo(a+w*u,G.y(k,t)):g.moveTo(a,G.y(k,t))}
    for(const mm of b.m.slice(0,-1)){const t=C[mm].t,x=G.X(t);g.moveTo(x,G.y(k,t));g.lineTo(x,G.y(b.p,t))}
  },
  draw(g,W,H,z,big){
    const m=big?20:8,G=this.geo(W,H,z,m),sel=S.hoverB>0?S.hoverB:S.branch,fam=kin(sel),coll=new Map((hits[sel]||[]).map(h=>[h.k,h]));
    if(big){let last=-99;for(let y=new Date(T0*1000).getFullYear()+1;y<2100;y++){const t=Date.UTC(y,0,1)/1000;if(t>T1)break;const x=G.X(t);if(x-last<44||x<20||x>W-20)continue;last=x;g.strokeStyle='#262626';g.lineWidth=1;g.beginPath();g.moveTo(x,0);g.lineTo(x,H-24);g.stroke();text(g,y,x,H-9,{align:'center'})}}
    const vis=[];for(let k=1;k<B.length;k++)if(G.X(B[k].t1)>-10&&G.X(B[k].t0)<W+10)vis.push(k);
    const ramp=['#1b64be','#2370cd','#338ced','#6aabf1','#9dc8f7'],bin=b=>{const d=(b.t1-b.t0)/DAY;return d<1?0:d<7?1:d<30?2:d<180?3:4};
    for(let q=0;q<5;q++){g.strokeStyle=ramp[q];g.globalAlpha=(sel>0?.22:.4+q*.12);g.lineWidth=big?.8+q*.2:.6;g.beginPath();for(const k of vis)if(bin(B[k])===q)this.path(g,G,k);g.stroke()}
    g.globalAlpha=1;g.strokeStyle=COL.ink;g.lineWidth=big?2:1;g.beginPath();g.moveTo(Math.max(0,G.X(T0)),G.base);g.lineTo(Math.min(W,G.X(T1)),G.base);g.stroke();
    const strong=(k,c,w)=>{g.strokeStyle=c;g.lineWidth=big?w:1.2;g.beginPath();this.path(g,G,k);g.stroke()};
    for(const k of coll.keys())strong(k,COL.par,1.8);for(const k of fam)strong(k,COL.kin,2);if(sel>0)strong(sel,COL.pick,2.8);
    if(!big)return;
    for(const k of vis){const b=B[k],w=G.X(b.t1)-G.X(b.t0);if(w<50&&k!==sel)continue;g.fillStyle=k===sel?COL.pick:fam.has(k)?COL.kin:'#9dc8f7';g.globalAlpha=sel>0&&k!==sel&&!fam.has(k)?.3:1;for(const c of b.c){const x=G.X(C[c].t);if(x<0||x>W)continue;g.beginPath();g.arc(x,G.y(k,C[c].t),k===sel?3.2:2,0,7);g.fill()}}
    g.globalAlpha=1;
    if(W/(T1-T0)*DAY*z.k>.8){g.fillStyle=COL.ink;for(const c of B[0].c){const x=G.X(C[c].t);if(x>0&&x<W){g.beginPath();g.arc(x,G.base,2.4,0,7);g.fill()}}}
    const used=[],put=(k,color,force)=>{const b=B[k];if(G.X(b.t1)<0||G.X(b.t0)>W)return;let x;const a=Math.max(0,G.X(b.t0)),e=Math.min(W,G.X(b.t1)),x0=Math.max(60,Math.min(W-60,(a+e)/2)),tt=T0+(((x0-20)/(W-40)-z.x)/z.k)*(T1-T0);
      const y=Math.max(24,Math.min(H-30,G.y(k,Math.max(b.t0,Math.min(b.t1,tt)))-b.dir*(b.dir>0?8:18)));x=x0;g.font='12px system-ui';const s=label(b).slice(0,32),w=g.measureText(s).width;
      if(!force&&w>e-a)return;x=Math.max(w/2+8,Math.min(W-w/2-8,x));const r=[x-w/2-4,y-13,x+w/2+4,y+4];if(used.some(o=>r[0]<o[2]&&r[2]>o[0]&&r[1]<o[3]&&r[3]>o[1]))return;used.push(r);text(g,s,x,y,{align:'center',color})};
    used.push([W-120,0,W,42]);
    if(sel>0){put(sel,COL.pick,true);[...fam].slice(0,30).forEach(k=>put(k,COL.ink,true));[...coll.keys()].slice(0,14).forEach(k=>put(k,'#f27fb0',true))}
    else vis.sort((a,b)=>(B[b].t1-B[b].t0)-(B[a].t1-B[a].t0)).slice(0,60).forEach(k=>put(k,COL.ink2));
    text(g,D.main,Math.max(8,G.X(T0)),G.base+18,{color:COL.ink,size:13});
  },
  hit(x,y,W,H,z){const G=this.geo(W,H,z,20);let best=-1,d=9;for(let k=1;k<B.length;k++){const b=B[k],a=G.X(b.t0),e=G.X(b.t1);if(x<a-4||x>e+4)continue;
      let q;if(e-a<6){const y0=G.y(b.p,b.t0),y1=y0-b.dir*G.h(k);q=Math.hypot(x-(a+e)/2,Math.max(0,Math.min(y0,y1)-y,y-Math.max(y0,y1)))+3}
      else{const at=v=>G.y(k,b.t0+(b.t1-b.t0)*Math.max(0,Math.min(1,(v-a)/(e-a))));const s=(at(x+1)-at(x-1))/2;q=Math.abs(at(x)-y)/Math.hypot(1,s)}
      if(q<d){d=q;best=k}}return{b:best}},
  read:'Every branch that ever existed, including deleted ones. Each arc leaves its parent at the fork and lands at the merge. Arcs riding on arcs are branches of branches. Release lines that merged more than once hang below. Scroll to zoom: small branches grow into view.',
  key:()=>[['#2370cd','Lived days'],['#9dc8f7','Lived months or years'],[COL.pick,'Selected'],[COL.kin,'Its parents and children'],[COL.par,'Changed the same files at the same time']]
};

/* 3. Drift. Each branch is a path: up when it commits, right when its parent moves on without it. */
const F={
  pt(k,q,W,H,m){const b=B[k],jx=b.jx,jy=b.jy;return[m+log(Math.max(0,q[2]+jx))/log(maxBe+1)*(W-m-24),H-m-log(Math.max(0,q[1]+jy))/log(maxAh+1)*(H-m-34)]},
  draw(g,W,H,z,big){
    const m=big?52:10,sel=S.hoverB>0?S.hoverB:S.branch;
    if(big){for(const v of [1,3,10,30,100,300,1000,3000]){g.strokeStyle='#262626';g.lineWidth=1;
        if(v<=maxBe){const x=m+log(v)/log(maxBe+1)*(W-m-24);g.beginPath();g.moveTo(x,20);g.lineTo(x,H-m);g.stroke();text(g,num(v),x,H-m+18,{align:'center'})}
        if(v<=maxAh){const y=H-m-log(v)/log(maxAh+1)*(H-m-34);g.beginPath();g.moveTo(m,y);g.lineTo(W-10,y);g.stroke();text(g,num(v),m-8,y+4,{align:'right'})}}
      text(g,'Commits behind its parent →',W-24,H-12,{align:'right',color:COL.ink,size:13});text(g,'↑ Commits ahead of its parent',12,18,{color:COL.ink,size:13})}
    const bx=m+log(box[0]+.5)/log(maxBe+1)*(W-m-24),by=H-m-log(box[1]+.5)/log(maxAh+1)*(H-m-34);
    g.fillStyle='#338ced14';g.fillRect(m,by,bx-m,H-m-by);g.setLineDash([5,5]);g.strokeStyle='#6a6a6a';g.lineWidth=1;g.strokeRect(m,by,bx-m,H-m-by);g.setLineDash([]);
    const trail=k=>{let on=false;for(const q of B[k].path){if(q[1]===0&&q[2]===0){on=true;g.moveTo(...this.pt(k,q,W,H,m));continue}const p=this.pt(k,q,W,H,m);on?g.lineTo(...p):g.moveTo(...p);on=true}};
    g.globalAlpha=sel>0?.1:.24;g.strokeStyle=COL.past;g.lineWidth=big?.8:.5;g.beginPath();for(let k=1;k<B.length;k++)trail(k);g.stroke();
    g.globalAlpha=sel>0?.35:.85;g.fillStyle='#9dc8f7';for(let k=1;k<B.length;k++){const p=this.pt(k,B[k].end,W,H,m),r=big?2:.8;g.fillRect(p[0]-r,p[1]-r,r*2,r*2)}
    g.globalAlpha=1;
    if(sel>0){g.strokeStyle=COL.pick;g.lineWidth=big?2.4:1.2;g.beginPath();trail(sel);g.stroke();const p=this.pt(sel,B[sel].end,W,H,m);g.fillStyle=COL.pick;g.beginPath();g.arc(...p,big?6:2.5,0,7);g.fill();
      if(big)text(g,label(B[sel]),p[0]+(p[0]>W*.7?-11:11),p[1]-9,{color:COL.ink,size:13,align:p[0]>W*.7?'right':'left'})}
    if(big)text(g,`90% of branches never left this box`,m+8,by-7,{color:COL.ink});
  },
  hit(x,y,W,H){let best=-1,d=144;for(let k=1;k<B.length;k++){const p=this.pt(k,B[k].end,W,H,52),q=(p[0]-x)**2+(p[1]-y)**2;if(q<d){d=q;best=k}}return{b:best}},
  read:'Every branch as a journey away from its parent. It climbs when it gains a commit and slides right when the parent moves on without it. The dot is where it stood just before its last merge. Branches that ended far to the right were probably the hardest to merge.',
  key:()=>[[COL.past,'Path taken'],['#9dc8f7','Position just before the last merge, or today if still open'],[COL.pick,'Selected']]
};
const V={parallel:{n:'Parallel history',v:P},arcs:{n:'Branch arcs',v:A},drift:{n:'Drift',v:F}};
let maxCon=1,maxAh=1,maxBe=1,box=[0,0],years=[];

function paint(cv,id,big){
  const r=cv.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1),W=r.width,H=r.height;if(!W)return;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=COL.bg;g.fillRect(0,0,W,H);V[id].v.draw(g,W,H,big?zoom[id]:{k:1,x:0},big);
}
let queued=false;
function redraw(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;paint($('big'),cur,true);document.querySelectorAll('.thumb canvas').forEach(c=>paint(c,c.dataset.v,false));$('reset').hidden=zoom[cur].k===1})}

const row=(k,note)=>`<button class="lnk" type="button" data-k="${k}"><b>${esc(label(B[k]))}</b><small>${esc(note)}</small></button>`;
function inspect(){
  const el=$('info'),k=S.branch,c=S.commit>=0?C[S.commit]:null;let h='';
  if(!c&&k<0){
    const top=(f,n)=>B.map((b,i)=>i).slice(1).sort((a,b)=>f(b)-f(a)).slice(0,n),one=B.map((b,i)=>i).filter(i=>i&&B[i].m.length===1);
    h=`<h2>Start with an outlier</h2><h3>Lived longest before merging</h3>`+one.sort((a,b)=>(B[b].t1-B[b].t0)-(B[a].t1-B[a].t0)).slice(0,3).map(i=>row(i,span(B[i].t1-B[i].t0))).join('')
     +`<h3>Fell furthest behind</h3>`+top(i=>B[i].be,3).map(i=>row(i,num(B[i].be)+' behind')).join('')
     +`<h3>Overlapped with the most branches</h3>`+top(i=>(hits[i]||[]).length,3).map(i=>row(i,pl(hits[i].length,'branch'))).join('')
     +`<h3>Most branches inside it</h3>`+top(i=>nestOf[i].length,3).map(i=>row(i,num(nestOf[i].length)+' nested')).join('');
  }else{
    if(c)h+=`<h2>${esc(c.s)}</h2><p>${c.h} by ${esc(D.authors[c.a])}, ${date(c.t)}</p><dl><dt>Commits before</dt><dd>${num(c.na)}</dd><dt>Commits after</dt><dd>${num(c.nd)}</dd><dt>In parallel</dt><dd>${num(c.con)}</dd></dl>`;
    if(k===0)h+=`<p>This commit is on ${esc(D.main)}.</p>`;
    if(k>0){const b=B[k];h+=(c?`<h3>On branch ${esc(label(b))}</h3>`:`<h2>${esc(label(b))}</h2>`)+`<p>${b.pr?`Pull request ${esc(b.pr)}. `:''}${b.o?'Still open.':`Merged into ${esc(label(B[b.p]))}${b.m.length>1?` ${b.m.length} times`:''}.`}</p>
      <dl><dt>Forked</dt><dd>${date(b.t0)}</dd><dt>${b.o?'Open for':'Lived for'}</dt><dd>${span(b.t1-b.t0)}</dd><dt>Commits</dt><dd>${num(b.c.length)}</dd><dt>Files changed</dt><dd>${num(b.nf)}</dd><dt>Furthest behind</dt><dd>${pl(b.be,'commit')}</dd></dl>`;
      const hs=(hits[k]||[]).slice(0,6);
      if(hs.length)h+=`<h3>Changed the same files at the same time</h3>`+hs.map(x=>row(x.k,D.files[x.f[0]].split('/').pop()+(x.n>1?` +${x.n-1}`:''))).join('');
      if(b.m.length===1&&nestOf[k].length>20)h+=`<p>With ${nestOf[k].length} branches inside, this was probably ${esc(D.main)} itself for a while. That happens when someone merges ${esc(D.main)} into their own copy and pushes the result back.</p>`;
      if(b.p>0)h+=`<h3>Parent</h3>`+row(b.p,span(B[b.p].t1-B[b.p].t0));
      if(nestOf[k].length)h+=`<h3>Branches inside it (${nestOf[k].length})</h3>`+nestOf[k].slice(0,6).map(i=>row(i,pl(B[i].c.length,'commit'))).join('')}
    h+=`<p style="margin-top:14px"><button class="lnk" type="button" data-clear><b>Clear selection</b></button></p>`;
  }
  el.innerHTML=h;
}
function pick(k,c=-1){S.branch=k;S.commit=c;S.hoverB=S.hoverC=-1;inspect();redraw()}
function show(id,focus){
  if(!V[id])id='parallel';cur=id;const v=V[id];
  $('tabs').innerHTML=Object.entries(V).map(([i,x])=>`<button type="button" role="tab" data-v="${i}" aria-selected="${i===id}" tabindex="${i===id?0:-1}">${x.n}</button>`).join('');
  if(focus)$('tabs').querySelector('[aria-selected=true]').focus();
  $('read').textContent=v.v.read;$('big').setAttribute('aria-label',v.n+'. '+v.v.read);
  $('key').innerHTML=v.v.key().map(([c,t])=>`<span><i style="background:${c}"></i>${esc(t)}</span>`).join('');
  $('thumbs').innerHTML=Object.keys(V).filter(i=>i!==id).map(i=>`<button class="thumb" type="button" data-v="${i}"><canvas data-v="${i}"></canvas><span>${V[i].n}</span></button>`).join('');
  S.hoverB=S.hoverC=-1;tip.hidden=true;redraw();
}
const go=(id,f)=>{history.replaceState(null,'','#'+id);show(id,f)};

function wire(){
  $('tabs').onclick=$('thumbs').onclick=e=>{const b=e.target.closest('[data-v]');if(b)go(b.dataset.v)};
  $('tabs').onkeydown=e=>{const n={ArrowRight:1,ArrowLeft:-1}[e.key];if(!n)return;const ids=Object.keys(V);go(ids[(ids.indexOf(cur)+n+3)%3],true)};
  $('info').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('clear'in b.dataset)return pick(-1);pick(+b.dataset.k)};
  $('q').onchange=e=>{const v=e.target.value.trim().toLowerCase();if(!v)return;const k=B.findIndex((b,i)=>i&&(b.pr===v||'#'+v===b.pr||b.n.toLowerCase()===v)),j=k>0?k:B.findIndex((b,i)=>i&&b.n.toLowerCase().includes(v));
    e.target.setCustomValidity(j>0?'':'No branch or pull request matches that.');e.target.reportValidity();if(j>0)pick(j)};
  $('q').oninput=e=>e.target.setCustomValidity('');
  const cv=$('big');let drag=null,moved=false;
  const clamp=z=>{z.k=Math.max(1,Math.min(400,z.k));z.x=Math.min(0,Math.max(1-z.k,z.x))};
  cv.addEventListener('wheel',e=>{if(cur==='drift')return;e.preventDefault();const r=cv.getBoundingClientRect(),m=cur==='arcs'?20:36,u=(e.clientX-r.left-m)/(r.width-2*m),z=zoom[cur],f=Math.exp(-e.deltaY*.0018),k=Math.max(1,Math.min(400,z.k*f));z.x=u-(u-z.x)*(k/z.k);z.k=k;clamp(z);tip.hidden=true;redraw()},{passive:false});
  cv.onpointerdown=e=>{drag={x:e.clientX,z:zoom[cur].x};moved=false;cv.setPointerCapture(e.pointerId)};
  cv.onpointerup=e=>{if(drag&&!moved){const r=cv.getBoundingClientRect(),h=V[cur].v.hit(e.clientX-r.left,e.clientY-r.top,r.width,r.height,zoom[cur]);if(h.c>=0)pick(C[h.c].b,h.c);else if(h.b>0)pick(h.b);else pick(-1)}drag=null};
  cv.onpointercancel=()=>drag=null;
  cv.onpointermove=e=>{
    const r=cv.getBoundingClientRect();
    if(drag){if(Math.abs(e.clientX-drag.x)>4)moved=true;if(moved&&cur!=='drift'){const z=zoom[cur];z.x=drag.z+(e.clientX-drag.x)/r.width;clamp(z);tip.hidden=true;redraw()}return}
    const h=V[cur].v.hit(e.clientX-r.left,e.clientY-r.top,r.width,r.height,zoom[cur]),nc=h.c??-1,nb=h.b??-1;
    if(nc!==S.hoverC||nb!==S.hoverB){S.hoverC=nc;S.hoverB=nb;redraw()}
    cv.style.cursor=nc>=0||nb>0?'pointer':cur==='drift'?'default':'grab';
    if(nc>=0){const c=C[nc];tip.innerHTML=`<b>${esc(c.s)}</b><span>${esc(D.authors[c.a])}, ${date(c.t)}<br>on ${esc(label(B[c.b]))}</span>`}
    else if(nb>0){const b=B[nb];tip.innerHTML=`<b>${esc(label(b))}</b><span>${date(b.t0)}, ${b.o?'still open':'lived '+span(b.t1-b.t0)}<br>${pl(b.c.length,'commit')}, ${num(b.end[2])} behind at the end</span>`}
    else{tip.hidden=true;return}
    tip.hidden=false;tip.style.left=Math.min(innerWidth-tip.offsetWidth-8,e.clientX+16)+'px';tip.style.top=(e.clientY+20+tip.offsetHeight>innerHeight?e.clientY-tip.offsetHeight-12:e.clientY+20)+'px'};
  cv.onpointerleave=()=>{S.hoverB=S.hoverC=-1;tip.hidden=true;redraw()};
  $('reset').onclick=()=>{zoom[cur]={k:1,x:0};redraw()};
  addEventListener('keydown',e=>{if(e.key==='Escape')pick(-1)});addEventListener('hashchange',()=>show(location.hash.slice(1)));
  new ResizeObserver(redraw).observe($('stage'));
}
fetch('../flask.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>{
  D=d;C=d.c.map(([h,t,a,s,par,na,nd,b])=>({h,t,a,s,par,na,nd,b,con:d.c.length-1-na-nd}));B=d.b;
  kidsOf=C.map(()=>[]);C.forEach((c,i)=>c.par.forEach(p=>kidsOf[p].push(i)));
  let lo=1e9,hi=-1e9;for(const c of C){maxCon=Math.max(maxCon,c.con);lo=Math.min(lo,c.na-c.nd);hi=Math.max(hi,c.na-c.nd)}
  C.forEach(c=>c.u=(c.na-c.nd-lo)/(hi-lo||1));
  T0=Math.min(...C.map(c=>c.t));T1=d.now;
  let yr=0;for(const i of B[0].c){const y=new Date(C[i].t*1000).getFullYear();if(y>yr){if(yr)years.push({y,u:C[i].u});yr=y}}
  nestOf=B.map(()=>[]);B.forEach((b,k)=>{if(k)nestOf[b.p].push(k)});
  const depth=k=>k<=0?0:1+depth(B[k].p),dir=k=>B[k].p>0?dir(B[k].p):B[k].m.length>1?-1:1;
  B.forEach((b,k)=>{if(!k)return;b.depth=depth(k);b.dir=dir(k);b.jx=((k*.618034)%1-.5)*.7;b.jy=((k*.754878)%1-.5)*.7;b.be=Math.max(...b.path.map(p=>p[2]));b.ah=Math.max(...b.path.map(p=>p[1]));
    b.end=b.o?b.path[b.path.length-1]:b.path[b.path.length-2];maxAh=Math.max(maxAh,b.ah);maxBe=Math.max(maxBe,b.be)});
  // Smallest box, equal on both log axes, that holds 90% of branches for their whole life.
  const rs=B.slice(1).map(b=>Math.max(b.ah,b.be)).sort((a,b)=>a-b),q=rs[Math.ceil(rs.length*.9)-1]||1;box=[q,q];
  hits=B.map(()=>[]);for(const [a,b,f,n] of d.x){hits[a].push({k:b,f,n});hits[b].push({k:a,f,n})}hits.forEach(h=>h.sort((a,b)=>b.n-a.n));
  const once=C.filter(c=>c.con===0).length;
  document.title=d.repo+' history';$('repo').textContent=d.repo;$('facts').textContent=`${num(C.length)} commits, ${num(B.length-1)} branches recovered, ${num(once)} commits that all history passes through`;
  $('names').innerHTML=[...new Set(B.slice(1).map(b=>b.n))].slice(0,1500).map(n=>`<option value="${esc(n)}">`).join('');
  B.forEach(b=>dup.set(b.n,(dup.get(b.n)||0)+1));
  wire();inspect();show(location.hash.slice(1));
}).catch(e=>{$('repo').textContent='Could not load history.json';$('facts').textContent='Run build.py on a repository first. '+e.message});
