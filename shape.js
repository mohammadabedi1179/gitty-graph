// Turns history into a body: a coiled trunk, with branches that peel off at the fork and weave back at the merge.
let TURNS=3.6,INNER=.15,GAP=(1-INNER)/TURNS,M=false,G=[],SEG=[],idHome=[];const STRETCH=1.2;
const PALETTE=['#35d6cb','#ffa53a','#ff5488','#8f78ff','#b9e04c','#4c90ff'],OTHER='#c9ad93';
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const hash=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
const ease=(a,b,v)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u)};
// Equal steps of s are equal lengths along the coil.
function coil(s){const r=Math.sqrt(INNER*INNER+Math.max(0,s)*(1-INNER*INNER)),a=(r-INNER)/(1-INNER)*TURNS*2*Math.PI+2.2;return[r,a]}
function place(s,off){const [r,a]=coil(s);return[Math.cos(a)*(r+off)*STRETCH,Math.sin(a)*(r+off)]}
function sway(x,y,off,t,out){const k=.013*ease(.004,.16,Math.abs(off)),e=.05*Math.max(0,Math.abs(off)-.3);out[0]=x+k*Math.sin(y*5+t*.55+x*2)+e*Math.sin(y*8-t*1.25+x*5);out[1]=y+k*Math.cos(x*4+t*.47-y*3)+e*.4*Math.cos(x*6+t*.9);return out}

// 0..1 for how much a commit changed; log scale, so a huge data import does not drown everything else.
const mag=c=>c.lines===undefined?.35:Math.min(1,Math.log10(1+c.lines)/3.6);
let D,C,B,people,nest,hits,T0,T1;
const isBot=n=>/\[bot\]|dependabot|pre-commit/i.test(n);
function load(d){
  D=d;const canon=new Map(),ids=d.authors.map(a=>{const k=a.normalize('NFC');if(!canon.has(k))canon.set(k,canon.size);return canon.get(k)}),names=[...canon.keys()];
  C=d.c.map(([h,t,a,s,par,na,nd,b])=>({h,t,a:ids[a],s,par,b}));B=d.b;if((d.ch||[]).length)C.forEach((c,i)=>{c.f=d.ch[i];c.add=c.f.reduce((s,x)=>s+x[1],0);c.del=c.f.reduce((s,x)=>s+x[2],0);c.lines=c.add+c.del});T0=Math.min(...C.map(c=>c.t));T1=d.now;
  const count=names.map(()=>0);C.forEach(c=>count[c.a]++);
  const top=names.map((n,i)=>i).filter(i=>!isBot(names[i])).sort((a,b)=>count[b]-count[a]).slice(0,6);
  people={names,count,top,slot:names.map((_,i)=>top.indexOf(i))};
  M=(d.homes||[]).length>1;if(M)return loadPods(d);
  // Time is part calendar, part activity, so busy years get room and quiet ones still show.
  const ts=C.map(c=>c.t).sort((a,b)=>a-b);
  D.S=t=>{let lo=0,hi=ts.length;while(lo<hi){const m=lo+hi>>1;ts[m]<=t?lo=m+1:hi=m}return .4*(t-T0)/(T1-T0||1)+.6*lo/ts.length};
  D.T=s=>{let lo=T0,hi=T1;for(let i=0;i<32;i++){const m=(lo+hi)/2;D.S(m)<s?lo=m:hi=m}return hi};
  nest=B.map(()=>[]);B.forEach((b,k)=>k&&nest[b.p].push(k));hits=B.map(()=>[]);d.x.forEach(([a,b,f,n])=>{hits[a].push([b,f,n]);hits[b].push([a,f,n])});hits.forEach(h=>h.sort((a,b)=>b[2]-a[2]));
  const at=(k,t)=>{const s=D.S(t);if(k<=0)return s;const b=B[k],u=b.r1>b.r0?Math.max(0,Math.min(1,(s-b.r0)/(b.r1-b.r0))):.5;return b.s0+(b.s1-b.s0)*u};D.at=at;
  const grow=k=>{ // parents first
    const b=B[k];if(k){
      b.r0=D.S(b.t0);b.r1=D.S(b.t1);b.s1=at(b.p,b.t1);b.s0=at(b.p,b.t0);
      const n=b.c.length,min=.0026*(.7+.55*Math.log2(1+n))*(.8+.5*hash(k)),lo=b.p?B[b.p].s0:0,hi=b.p?B[b.p].s1:1;
      if(b.s1-b.s0<min){b.s0=b.s1-min;if(b.s0<lo){b.s0=lo;b.s1=Math.min(hi,lo+min)}b.tight=true}
      b.depth=b.p?B[b.p].depth+1:1;b.dir=b.p?B[b.p].dir:b.m.length>1?-1:1;
      const len=(b.s1-b.s0)*TURNS*2*Math.PI*.6,room=GAP*(b.dir>0?.6:.33)*Math.pow(.5,b.depth-1);
      b.h=b.dir*room*(1-Math.exp(-len*(1.25+.9*hash(k+9))/room))*(.72+.28*hash(k+3));b.skew=.72+.5*hash(k+5);
    }else{b.s0=0;b.s1=1;b.h=0;b.depth=0;b.dir=1;b.r0=0;b.r1=1}
    const tally={};b.c.forEach(c=>tally[C[c].a]=(tally[C[c].a]||0)+1);b.lead=+Object.entries(tally).sort((x,y)=>y[1]-x[1])[0][0];
    b.c.forEach((c,i)=>{C[c].at=!k?D.S(C[c].t):b.tight?b.s0+(b.s1-b.s0)*(i+1)/(b.c.length+1):at(k,C[c].t)});
    nest[k].forEach(grow)};grow(0);
}
/* Small local repos: git's reflog tells which branch every commit was made on.
   Each stretch of work on one branch becomes a pod on the coil; real forks become loops. */
function wheel(i,n){ // evenly bright hues (OKLCH), stepped so neighbours in time contrast
  const step=n>6?[5,7,3,11].find(k=>{let a=n,b=k;while(b)[a,b]=[b,a%b];return a===1})||1:1,h=((i*step%n)/n*330+55)*Math.PI/180,L=.79,c=.15,a=c*Math.cos(h),b=c*Math.sin(h);
  const l=(L+.3963*a+.2158*b)**3,m=(L-.1056*a-.0639*b)**3,s=(L-.0895*a-1.2915*b)**3;
  return[4.0767*l-3.3077*m+.2309*s,-1.2685*l+2.6098*m-.3413*s,-.0042*l-.7034*m+1.7076*s].map(v=>{v=Math.max(0,Math.min(1,v));return v<=.0031?12.92*v:1.055*v**(1/2.4)-.055});
}
function loadPods(d){
  SEG=[];idHome=[];
  TURNS=Math.max(1.25,Math.min(3.6,1.72+Math.log10(C.length/180)*1.25));INNER=.2;GAP=(1-INNER)/TURNS;
  C.forEach((c,i)=>c.g=d.home[i]);G=d.homes.map((n,i)=>({n,i,c:[],ids:[],rgb:wheel(i,d.homes.length)}));C.forEach((c,i)=>G[c.g].c.push(i));G.forEach(g=>g.base=g.rgb);C.forEach(c=>c.rgb=G[c.g].rgb);
  nest=B.map(()=>[]);B.forEach((b,k)=>k&&nest[b.p].push(k));hits=B.map(()=>[]);d.x.forEach(([a,b,f,n])=>{hits[a].push([b,f,n]);hits[b].push([a,f,n])});
  const PAD=2.6,seq=C.map((_,i)=>i).sort((a,b)=>C[a].t-C[b].t||a-b);let pos=.4,cur=null;
  for(const i of seq){const c=C[i];if(c.b===0){if(!cur||cur.g!==c.g){pos+=PAD;cur={g:c.g,c:[]};SEG.push(cur)}cur.c.push(i);pos+=1}else pos+=.5;c.pos=pos}
  const total=pos+PAD*.7;C.forEach(c=>c.at=c.pos/total);
  D.S=t=>{let v=0;for(const i of seq){if(C[i].t>t)break;v=C[i].at}return v};
  D.T=s=>{let v=T0;for(const i of seq){if(C[i].at>s)break;v=C[i].t}return v};
  D.at=(k,t)=>{const s=D.S(t),b=B[k];return k<=0?s:Math.max(b.s0,Math.min(b.s1,s))};
  SEG.forEach((q,j)=>{const a=C[q.c[0]].at,z=C[q.c[q.c.length-1]].at,p=SEG[j-1],n=SEG[j+1];q.s0=p?(C[p.c[p.c.length-1]].at+a)/2:0;q.s1=n?(z+C[n.c[0]].at)/2:1;q.id=B.length+j;
    q.w=Math.min(.1,.016+.0125*Math.sqrt(q.c.length),(q.s1-q.s0)*TURNS*2.2);q.c.forEach(c=>C[c].id=q.id);idHome[q.id]=q.g});
  B[0].s0=0;B[0].s1=1;B[0].h=0;B[0].depth=0;B[0].dir=1;
  const grow=k=>{const used=[];
    const list=nest[k].map(j=>{const b=B[j];b.s0=C[b.f].b===k||k===0?C[b.f].at:B[k].s0;const last=C[b.c[b.c.length-1]].at,min=.02+.006*b.c.length;
      b.s1=b.o?Math.max(last+.008,b.s0+min):C[b.m[b.m.length-1]].at;if(k)b.s1=Math.min(b.s1,B[k].s1);b.s1=Math.max(b.s1,b.s0+.01);return j}).sort((x,y)=>(B[y].s1-B[y].s0)-(B[x].s1-B[x].s0));
    for(const j of list){const b=B[j];let r=0;while(used.some(u=>u.r===r&&u.a<b.s1&&u.z>b.s0))r++;used.push({r,a:b.s0,z:b.s1});
      b.depth=B[k].depth+1;b.dir=k?B[k].dir:r%3===1?-1:1;const lane=k?1:[1,1,.66,.36,.62,.2][r]||.5,room=GAP*(b.dir>0?.6:.4)*(k?.32:1),len=(b.s1-b.s0)*TURNS*2*Math.PI*.7;
      b.h=b.dir*Math.min(room*lane,len*1.1);b.skew=.8+.35*hash(j);const n={};b.c.forEach(c=>n[C[c].g]=(n[C[c].g]||0)+1);idHome[j]=+Object.entries(n).sort((x,y)=>y[1]-x[1])[0][0];
      b.c.forEach((c,i)=>{C[c].at=b.s0+(b.s1-b.s0)*(i+1)/(b.c.length+(b.o?.35:1));C[c].id=j});grow(j)}};
  grow(0);idHome.forEach((g,id)=>G[g].ids.push(id));
  // A branch whose few commits sit inside another branch's loop still gets an identity of its own.
  let extra=B.length+SEG.length;G.forEach(g=>{if(g.ids.length)return;g.inner=true;idHome[extra]=g.i;g.ids.push(extra);g.c.forEach(c=>C[c].id=extra);extra++});
  G.forEach(g=>{const f=C[g.c[0]],p=f.par[0];g.from=p===undefined?-1:C[p].g;g.kids=[]});G.forEach(g=>g.from>=0&&g.from!==g.i&&G[g.from].kids.push(g.i));
}
const tint=c=>M?c.rgb:colorOf(c.a);
// Colour along a run of commits, u from first to last.
function colAt(list,u){const k=Math.max(0,Math.min(1,u))*(list.length-1),i=Math.floor(k),a=C[list[i]].rgb,b=C[list[Math.min(list.length-1,i+1)]].rgb;return a===b?a:a.map((v,j)=>v+(b[j]-v)*(k-i))}
const bump=(b,u)=>b.o?Math.pow(Math.sin(Math.PI/2*Math.min(1,u)),.8)*(1+.1*u):Math.pow(Math.max(0,Math.sin(Math.PI*Math.pow(u,b.skew))),.85);
function offset(k,s){if(k<=0)return 0;const b=B[k],u=Math.max(0,Math.min(1,(s-b.s0)/(b.s1-b.s0||1)));return offset(b.p,s)+b.h*bump(b,u)}
const colorOf=a=>{const i=people.slot[a];return i<0?rgb(OTHER):rgb(PALETTE[i])};

// Ribbons: x,y, normal, side, born, u, offset, branch, packed colour
function buildMesh(form){
  const V=[],I=[],pack=new DataView(new ArrayBuffer(4));let n=0;
  const strand=(k,pts,cols,glow)=>{const m=pts.length,first=n;
    for(let i=0;i<m;i++){const p=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(m-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
      const c=cols.length===m?cols[i]:cols[0];for(let j=0;j<3;j++)pack.setUint8(j,Math.min(255,c[j]*255));pack.setUint8(3,Math.min(255,glow*255));const w=pack.getUint32(0,true);
      for(const side of [-1,1])V.push(p[0],p[1],-dy,dx,side,p[2],i/(m-1),p[3],k,w);
      if(i){const q=first+i*2;I.push(q-2,q-1,q,q-1,q+1,q)}}n+=m*2};
  if(form)form.build(strand);
  else if(M)for(const q of SEG){const len=q.s1-q.s0,n=Math.round(18+6*Math.sqrt(q.c.length)),m=Math.round(Math.max(30,len*2200)),j0=SEG.indexOf(q),pr=SEG[j0-1],nx=SEG[j0+1];
    for(let j=0;j<n;j++){const ph=j/n*6.283,pts=[],cols=[];
      for(let i=0;i<=m;i++){const u=i/m,s=q.s0+len*u,env=.05+.95*Math.pow(Math.sin(Math.PI*u),.7),o=q.w*env*Math.sin(ph+u*(1.6+len*9))*(.82+.18*hash(j+j0*50));pts.push([...place(s,o),s,Math.abs(o)*.6]);
        const mix=(x,o2)=>o2?x.map((v,z)=>v+(G[o2.g].rgb[z]-v)*.5):x;const cu=colAt(q.c,(u-.12)/.76);cols.push(u<.03?mix(cu,pr):u>.97?mix(cu,nx):cu)}
      strand(q.id,pts,cols,.42)}}
  // Trunk: a rope that thickens as work flows into it. Each thread takes the colour of whoever was working then.
  const byS=C.map(c=>[D.S(c.t),c.a]).sort((a,b)=>a[0]-b[0]),TH=M||form?0:22,N=2600;
  for(let j=0;j<TH;j++){const pts=[],cols=[];let q=0,cur=colorOf(byS[0][1]);
    for(let i=0;i<=N;i++){const s=i/N,w=.0035+.0125*Math.sqrt(s),ph=j/TH*6.283,o=w*Math.sin(s*TURNS*60*(j%2?1:-1)*(.75+.5*hash(j))+ph)*(.35+.65*hash(j+40));
      while(q<byS.length-1&&byS[q][0]<s)q++;const pick=colorOf(byS[Math.max(0,Math.min(byS.length-1,q+Math.round((hash(j*31+(i>>5))-.5)*70)))][1]);
      cur=cur.map((v,x)=>v+(pick[x]-v)*.06);pts.push([...place(s,o),s,0]);cols.push(cur)}
    strand(0,pts,cols,.42)}
  if(!form)for(let k=1;k<B.length;k++){const b=B[k],L=b.s1-b.s0,cnt=Math.round(M?6+Math.sqrt(b.c.length)*3:Math.min(16,2+Math.sqrt(b.c.length)*1.4)),m=Math.round(Math.max(14,Math.min(260,L*(M?3000:1500))));
    const own=b.c.map(c=>tint(C[c]));
    for(let j=0;j<cnt;j++){const pts=[],f=cnt>1?j/(cnt-1)-.5:0,sp=(hash(k*7+j)-.5),cols=[own[Math.floor(j/cnt*own.length)]];
      for(let i=0;i<=m;i++){const u=i/m,s=b.s0+L*u,body=bump(b,u),base=offset(b.p,s);
        const o=base+b.h*body*(1+f*.2+sp*.08)+f*.014*Math.sin(Math.PI*Math.min(1,u))*Math.min(1,Math.abs(b.h)*14)+.0016*Math.sin(u*9+j*2)*body;
        pts.push([...place(s,o),s,o])}
      strand(k,pts,cols,Math.min(1,.5+.14*Math.log2(1+b.c.length))*(M?(b.o===2?.5:1):people.slot[C[b.c[Math.floor(j/cnt*b.c.length)]].a]<0?.5:1))}
    if(!b.o)for(const mm of b.m.slice(0,-1)){const s=at2(k,C[mm].t),pts=[];for(let i=0;i<=14;i++){const v=i/14,ss=s-.004*(1-v),o=offset(b.p,ss)+(offset(k,ss)-offset(b.p,ss))*(1-ease(0,1,v));pts.push([...place(ss,o),ss,o])}strand(k,pts,[tint(C[mm])],.6)}
  }
  const buf=new ArrayBuffer(V.length*4),F=new Float32Array(buf),U=new Uint32Array(buf);for(let i=0;i<V.length;i++)i%10===9?U[i]=V[i]:F[i]=V[i];
  const P=new Float32Array(C.length*9);C.forEach((c,i)=>{if(!form){const o=offset(c.b,c.at),p=place(c.at,o);c.x=p[0];c.y=p[1];c.off=o}const q=tint(c);P.set([c.x,c.y,c.at,c.off,M?c.id:c.b,...q,c.lines===undefined?1:.55+1.35*mag(c)],i*9)});
  return{buf,index:new Uint32Array(I),points:P};
}
const at2=(k,t)=>D.at(k,t);
