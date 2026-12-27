// Living forms for pod-style repos. Each builds threads from the same groups (G) and commits (C).
// A form gives every commit a place (c.x, c.y, c.off), every branch a label spot and a body to point at.
const TAU=Math.PI*2,FORMS={},mixc=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u),dimc=(a,k)=>a.map(v=>v*k);
const bez=(a,b,c,d,u)=>{const v=1-u;return[0,1].map(i=>v*v*v*a[i]+3*v*v*u*b[i]+3*v*u*u*c[i]+u*u*u*d[i])};
const birth=g=>C[g.c[0]].at,cap=v=>Math.max(0,Math.min(1,v)),main=g=>g.ids[0];
const spots=[],bodies=[];let marksAt=[];
function body(g,pts,w){(bodies[main(g)]??=[]);const p=pts.map(q=>[q[0],q[1],q[2]||0,birth(g)]);p.w=w;p.box=[Math.min(...p.map(q=>q[0]))-w,Math.min(...p.map(q=>q[1]))-w,Math.max(...p.map(q=>q[0]))+w,Math.max(...p.map(q=>q[1]))+w];bodies[main(g)]=p}
const put=(c,x,y,off)=>{C[c].x=x;C[c].y=y;C[c].off=off};

// Lets branches settle like cells: children pulled to parents, everyone kept apart, older to the start side.
function settle(R,{bx=1.2,by=.95,tx=()=>0,ty=()=>0,pull=.02,gap=.03}={}){
  const P=G.map((g,i)=>[tx(g)+(hash(i+1)-.5)*.3,ty(g)+(hash(i+50)-.5)*.5]);
  for(let it=0;it<1400;it++){const k=it<900?1:.4;
    G.forEach((g,i)=>{P[i][0]+=(tx(g)-P[i][0])*pull*k;P[i][1]+=(ty(g)-P[i][1])*pull*k;
      if(g.from>=0&&g.from!==i){const p=P[g.from],dx=P[i][0]-p[0],dy=P[i][1]-p[1],d=Math.hypot(dx,dy)||1e-3,f=(d-(R[i]+R[g.from])*1.12-gap)*.045*k/d;P[i][0]-=dx*f;P[i][1]-=dy*f;p[0]+=dx*f;p[1]+=dy*f}});
    for(let a=0;a<G.length;a++)for(let b=a+1;b<G.length;b++){const dx=P[b][0]-P[a][0],dy=P[b][1]-P[a][1],d=Math.hypot(dx,dy)||1e-3,m=R[a]+R[b]+gap;if(d<m){const f=(m-d)*.5/d,wa=R[b]/(R[a]+R[b]);P[a][0]-=dx*f*wa;P[a][1]-=dy*f*wa;P[b][0]+=dx*f*(1-wa);P[b][1]+=dy*f*(1-wa)}}
    G.forEach((g,i)=>{P[i][0]=Math.max(-bx+R[i],Math.min(bx-R[i],P[i][0]));P[i][1]=Math.max(-by+R[i],Math.min(by-R[i],P[i][1]))})}
  return P;
}
const order=g=>G.length>1?g.i/(G.length-1):.5;

FORMS.vine={name:'Vine',read:'Each scroll is a branch, curling off the one it grew from. Every leaf is a commit, oldest at the outside.',build(strand){
  const R=G.map(g=>.062+.031*Math.sqrt(g.c.length)),P=settle(R,{tx:g=>-1+2*order(g),ty:g=>Math.sin(order(g)*TAU*1.3)*.45,gap:.05}),depth=g=>g.from<0||g.from===g.i?0:1+depth(G[g.from]);
  G.forEach((g,i)=>{const n=g.c.length,r=R[i]*.8,[x,y]=P[i],spin=depth(g)%2?1:-1,root=g.from<0||g.from===i,b=birth(g),end=C[g.c[n-1]].at,turns=.95+.16*Math.sqrt(n);
    const pp=root?[x-r*1.25,y+r*2.1]:P[g.from],a0=Math.atan2(pp[1]-y,pp[0]-x)+spin*1.15,at=u=>{const q=r*Math.pow(1-u*.93,.92),a=a0+spin*u*turns*TAU;return[x+Math.cos(a)*q,y+Math.sin(a)*q]};
    const e=at(0),e2=at(.004),l=Math.hypot(e2[0]-e[0],e2[1]-e[1]),tan=[(e2[0]-e[0])/l,(e2[1]-e[1])/l],pr=root?0:R[i===g.from?0:g.from]*.8,dir=Math.atan2(y-pp[1],x-pp[0]),ps=root?1:depth(G[g.from])%2?1:-1,sa=dir-ps*1.1,s=root?pp:[pp[0]+Math.cos(sa)*pr,pp[1]+Math.sin(sa)*pr],st=root?[-.25,-.97]:[-Math.sin(sa)*ps,Math.cos(sa)*ps],D0=Math.hypot(e[0]-s[0],e[1]-s[1])*.45;
    const th=Math.round(7+3.2*Math.sqrt(n)),from=root?g.rgb:G[g.from].rgb,wide=.006+.0032*Math.sqrt(n);
    for(let j=0;j<th;j++){const f=(j/(th-1)-.5)*2,pts=[],cols=[],K=26,M2=Math.round(60+n*3);
      const base=u=>u<0?bez(s,[s[0]+st[0]*D0,s[1]+st[1]*D0],[e[0]-tan[0]*D0,e[1]-tan[1]*D0],e,1+u):at(u);
      for(let q=-K;q<=M2;q++){const u=q<0?q/K:q/M2,h=.004,A=base(Math.max(-1,u-h)),Z=base(Math.min(1,u+h)),p=base(u),dx=Z[0]-A[0],dy=Z[1]-A[1],L=Math.hypot(dx,dy)||1,o=wide*f*(u<0?.45+.55*(1+u):1-u*.75)*(.8+.35*Math.sin(u*7+j*1.7));
        pts.push([p[0]-dy/L*o,p[1]+dx/L*o,cap(u<0?b-.02*-u:b+(end-b+.012)*u),.05]);cols.push(u<0?mixc(from,colAt(g.c,0),1+u):colAt(g.c,u))}
      strand(main(g),pts,cols,.62)}
    g.c.forEach((c,k)=>{const u=(k+.6)/(n+.4)*.9,p=at(u),q=at(u+.01),dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy)||1,side=k%2?1:-1,len=(.05+.085*mag(C[c]))*(1-u*.6)*(n<3?1.2:1),nx=-dy/L*side,ny=dx/L*side,fx=dx/L*.8+nx,fy=dy/L*.8+ny,fl=Math.hypot(fx,fy),ax=fx/fl,ay=fy/fl;
      for(let j=0;j<7;j++){const lane=(j/6-.5)*2,pts=[];for(let i2=0;i2<=12;i2++){const v=i2/12,w=len*.3*lane*Math.sin(Math.PI*Math.pow(v,.75));pts.push([p[0]+ax*len*v-ay*w,p[1]+ay*len*v+ax*w,cap(C[c].at+v*.012),.05+v*.05])}strand(C[c].id,pts,[mixc(C[c].rgb,[1,1,1],.12)],.85)}
      put(c,p[0]+ax*len,p[1]+ay*len,.1)});
    body(g,[[x,y,.05],[x+.001,y,.05]],r*1.02);spots[i]=[x,y+r+.055,.05]});
}};

FORMS.neurons={name:'Neurons',read:'Each cell is a branch, sized by its work. Every dendrite is a commit, and signals run from each branch to the ones it led to.',build(strand){
  const R=G.map(g=>.088+.021*Math.sqrt(g.c.length)),P=settle(R,{tx:g=>-.95+1.9*order(g),ty:g=>Math.sin(order(g)*TAU)*.5,gap:.045});
  G.forEach((g,i)=>{const n=g.c.length,[x,y]=P[i],rs=.018+.0082*Math.sqrt(n),b=birth(g),kids=g.kids.map(k=>Math.atan2(P[k][1]-y,P[k][0]-x));
    for(let j=0;j<22+n*.5;j++){const rr=rs*(.35+.65*Math.sqrt(hash(j+i*9))),ph=hash(j*3+i)*TAU,pts=[];for(let q=0;q<=36;q++){const a=q/36*TAU,w=rr*(1+.16*Math.sin(3*a+ph)+.08*Math.sin(5*a-ph*2));pts.push([x+Math.cos(a)*w,y+Math.sin(a)*w,cap(b+q/36*.012),.12])}strand(main(g),pts,[mixc(g.rgb,[1,1,1],.18)],.5)}
    if(g.from>=0&&g.from!==i){const p=P[g.from],d=Math.hypot(x-p[0],y-p[1]),nx=-(y-p[1])/d,ny=(x-p[0])/d,bend=(hash(i+3)-.5)*.5*d;
      for(let j=0;j<8;j++){const f=(j/7-.5),pts=[],cols=[];for(let q=0;q<=44;q++){const u=q/44,z=bez(p,[p[0]+(x-p[0])*.3+nx*bend,p[1]+(y-p[1])*.3+ny*bend],[p[0]+(x-p[0])*.7+nx*bend,p[1]+(y-p[1])*.7+ny*bend],[x,y],u),o=f*.02*(1-Math.sin(Math.PI*u)*.72)+.004*Math.sin(u*11+j*2.1)*Math.sin(Math.PI*u);pts.push([z[0]+nx*o,z[1]+ny*o,cap(b-.03+u*.03),.12]);cols.push(mixc(G[g.from].rgb,g.rgb,u))}strand(main(g),pts,cols,.7)}}
    g.c.forEach((c,k)=>{let a=k*2.39996+hash(i)*6;if(n<4)a=k/n*TAU+hash(i)*6;for(const t of kids){const d=Math.atan2(Math.sin(a-t),Math.cos(a-t));if(Math.abs(d)<.16)a+=.2*Math.sign(d||1)}
      const len=(R[i]-rs)*(.42+.58*mag(C[c])),cu=(hash(c+7)-.5)*1.1,tip=[];
      for(let j=0;j<4;j++){const pts=[],fork=(j-1.5)*.3;for(let q=0;q<=18;q++){const u=q/18,aa=a+cu*u*u*.6+(u>.55?fork*(u-.55)*(u-.55)*4:0),r=rs*.7+(len+rs*.3)*u*(j===1?1:.93+.05*j),wob=.0035*Math.sin(u*13+c+j)*u+(j-1.5)*.0022*(1-u);pts.push([x+Math.cos(aa)*r-Math.sin(aa)*wob,y+Math.sin(aa)*r+Math.cos(aa)*wob,cap(C[c].at+u*.012),.12+u*.05])}
        if(j===1)tip.push(...pts[18]);strand(C[c].id,pts,[C[c].rgb],.62)}
      put(c,tip[0],tip[1],.17)});
    body(g,[[x,y,.12],[x+.001,y,.12]],R[i]*.8);spots[i]=[x,y+R[i]+.03,.12]});
}};

FORMS.flower={name:'Flower',read:'Petals open clockwise in the order the branches began, longer for more work. Threads across the heart tie each branch to its parent.',build(strand){
  const wt=G.map(g=>.75+Math.sqrt(g.c.length)*.62),sum=wt.reduce((a,b)=>a+b,0),X=1.13,r0=.2;let acc=0;const A=wt.map(w=>{const a=(acc+w/2)/sum*TAU-Math.PI/2;acc+=w;return a});
  G.forEach((g,i)=>{const n=g.c.length,a=A[i],half=wt[i]/sum*Math.PI,L=.24+.075*Math.sqrt(n),b=birth(g),end=C[g.c[n-1]].at,curl=.16*(hash(i+4)-.3);
    const at=(u,lane)=>{const r=r0+L*u,wid=Math.min(half*1.5,.62)*(.42+.58*Math.sin(Math.PI*Math.min(1,.12+u*.72)))*Math.pow(Math.max(0,1-Math.pow(u,3.2)),.62),q=a+lane*wid+curl*u*u;return[Math.cos(q)*r*X,Math.sin(q)*r]};
    const th=Math.round(20+7*Math.sqrt(n));for(let j=0;j<th;j++){const lane=(j/(th-1)-.5)*2,pts=[],cols=[];for(let q=0;q<=52;q++){const u=q/52,p=at(u,lane+.05*Math.sin(u*8+j));pts.push([p[0],p[1],cap(b+(end-b+.012)*u),.03+.15*u]);cols.push(dimc(mixc(colAt(g.c,u),[1,.95,.85],.22*(1-u)),.55+.45*Math.max(Math.abs(lane),u)))}strand(main(g),pts,cols,.5)}
    for(let ring=1;ring<=Math.min(5,1+n/8|0);ring++){const pts=[],u=ring/(Math.min(5,1+n/8|0)+1);for(let q=0;q<=20;q++){const l=q/10-1,p=at(u*(1-.12*l*l),l*.96);pts.push([p[0],p[1],cap(b+(end-b)*u),.03+.15*u])}strand(main(g),pts,[g.rgb],.4)}
    g.c.forEach((c,k)=>{const u=(k+.7)/(n+.6)*.9,p=at(u,n>6?(k%3-1)*.34:0);put(c,p[0],p[1],.03+.15*u)});
    if(g.from>=0&&g.from!==i){const f=A[g.from],s=[Math.cos(f)*r0*X,Math.sin(f)*r0],e=[Math.cos(a)*r0*X,Math.sin(a)*r0];for(let j=0;j<7;j++){const k=.12+j*.055,pts=[],cols=[];for(let q=0;q<=26;q++){const u=q/26,z=bez(s,[s[0]*k,s[1]*k],[e[0]*k,e[1]*k],e,u);pts.push([z[0],z[1],cap(b-.03+u*.03),.01]);cols.push(mixc(G[g.from].rgb,g.rgb,u))}strand(main(g),pts,cols,.75)}}
    const mid=[];for(let q=0;q<=10;q++){const p=at(q/10,0);mid.push([...p,.03+.015*q])}body(g,mid,Math.min(half,.5)*(r0+L*.5)*.75);
    const lp=[Math.cos(a+curl)*(r0+L+.05)*X,Math.sin(a+curl)*(r0+L+.05)];spots[i]=[lp[0],lp[1],.18]});
}};

FORMS.jellyfish={name:'Jellyfish',read:'Each creature is a branch and each tentacle is a commit. They rise from oldest to newest, tethered to the branch they came from.',build(strand){
  const R=G.map(g=>.085+.025*Math.sqrt(g.c.length)),P=settle(R,{tx:g=>-.85+1.7*order(g)+(g.i%2?.12:-.12),ty:g=>.42-.95*order(g)+(g.i%3-1)*.22,gap:.04,by:.86,pull:.03});
  G.forEach((g,i)=>{const n=g.c.length,[x,y0]=P[i],r=.034+.0165*Math.sqrt(n),y=y0-R[i]*.25,b=birth(g),tilt=(hash(i+6)-.5)*.5,ct=Math.cos(tilt),sn=Math.sin(tilt),rot=(px,py)=>[x+px*ct-py*sn,y+px*sn+py*ct];
    const th=Math.round(26+6*Math.sqrt(n));for(let j=0;j<th;j++){const l=Math.cos(j/th*Math.PI*2+.1),pts=[],cols=[];for(let q=0;q<=22;q++){const v=q/22*Math.PI*.6,k=Math.sin(v)*(v>1.55?1-.35*(v-1.55):1);pts.push([...rot(l*r*k,-r*.95*Math.cos(v)*(1+.04*Math.sin(j*3))),cap(b+q/22*.014),.36]);cols.push(dimc(mixc(g.rgb,[1,1,1],.15),.45+.55*q/22))}strand(main(g),pts,cols,.55)}
    for(let j=0;j<4;j++){const pts=[];for(let q=0;q<=40;q++){const a=q/40*TAU,w=1-.05*j;pts.push([...rot(Math.cos(a)*r*w*.97,r*(.12+.02*j)+Math.sin(a)*r*.17+.004*Math.sin(a*14)),cap(b+.014),.36])}strand(main(g),pts,[g.rgb],.7)}
    for(let j=0;j<5+Math.sqrt(n);j++){const pts=[],cols=[],l=(hash(j+i*5)-.5)*.7,L=r*(1.3+hash(j)*1.1);for(let q=0;q<=26;q++){const u=q/26;pts.push([...rot(l*r*(1-u*.4)+Math.sin(u*9+j*2)*r*.1*(.3+u),r*.1+L*u),cap(b+u*.03),.36+u*.5]);cols.push(dimc(g.rgb,1-u*.8))}strand(main(g),pts,cols,.8)}
    g.c.forEach((c,k)=>{const l=n===1?0:(k/(n-1)-.5)*1.86,L=.1+.032*Math.sqrt(n)+.17*mag(C[c])-.05,ph=hash(c)*6;let tip;for(let j=0;j<2;j++){const pts=[],cols=[];for(let q=0;q<=30;q++){const u=q/30;pts.push([...rot(l*r*(1-.18*u)+(.006+.012*u)*Math.sin(u*7+ph+j*.5),r*.12+L*u),cap(C[c].at+u*.02),.36+u*.8]);cols.push(dimc(C[c].rgb,1-u*.45))}tip=pts[30];strand(C[c].id,pts,cols,.6)}put(c,tip[0],tip[1],1.16)});
    if(g.from>=0&&g.from!==i){const p=P[g.from],py=p[1]-R[g.from]*.25,e=rot(0,-r),dx=e[0]-p[0];for(let j=0;j<3;j++){const pts=[],cols=[];for(let q=0;q<=36;q++){const u=q/36,z=bez([p[0],py],[p[0]+dx*.1+(j-1)*.03,py-.16],[e[0]-dx*.1+(j-1)*.03,e[1]-.16],e,u);pts.push([z[0],z[1],cap(b-.03+u*.03),.36]);cols.push(dimc(mixc(G[g.from].rgb,g.rgb,u),.7))}strand(main(g),pts,cols,.42)}}
    body(g,[[x,y-r*.3,.36],[...rot(0,r*1.4),.5]],r);spots[i]=[...rot(0,-r-.035),.36]});
}};

FORMS.aurora={name:'Aurora',read:'Time runs left to right. Each curtain of light is a stretch of work on a branch, and curtains that hang apart were worked on in parallel.',build(strand){
  const X=s=>-1.27+2.54*s,wave=s=>.3+.13*Math.sin(s*8.2+.6)+.05*Math.sin(s*19),Y=(s,o)=>wave(s)+(o>0?-o*1.9:-o*2.2);
  const veil=(g,id,s0,s1,off,H,glow,list)=>{const len=s1-s0,n=Math.max(16,Math.round(len*1500)),hi=mixc(g.rgb,[1,1,1],.25);
    for(let j=0;j<=n;j++){const u=j/n,col=colAt(list,(u-.1)/.8),hi=mixc(col,[1,1,1],.25),s=s0+len*u,edge=Math.pow(Math.max(0,Math.sin(Math.PI*Math.min(1,Math.max(0,.04+u*.92)))),.4),nz=.5+.28*Math.sin(s*190+g.i)+.22*Math.sin(s*77+g.i*2),h=H*edge*(.45+.55*nz)*(.8+.35*hash(j+g.i*99)),x=X(s)+.012*Math.sin(s*60),y=Y(s,off(s)),lean=.05+.05*Math.sin(s*14),pts=[],cols=[];
      for(let q=0;q<=9;q++){const v=q/9;pts.push([x+lean*h*v*2,y-h*v,cap(s+v*.01),.05+.7*v]);cols.push(dimc(mixc(hi,col,Math.min(1,v*2.5)),Math.pow(1-v,1.35)*(.55+.6*nz)))}strand(id,pts,cols,glow)}
    for(let k=0;k<6;k++){const pts=[];for(let q=0;q<=Math.max(12,len*260);q++){const s=s0+len*q/Math.max(12,Math.floor(len*260));if(s>s1+1e-6)break;pts.push([X(s)+.012*Math.sin(s*60),Y(s,off(s))+(k-2.5)*.0032*(1+.6*Math.sin(s*50+k)),cap(s),.05])}strand(id,pts,[hi],.8)}};
  for(const q of SEG){const g=G[q.g];veil(g,q.id,q.s0,q.s1,()=>0,.3+.055*Math.sqrt(q.c.length),.52,q.c);q.c.forEach(c=>put(c,X(C[c].at)+.012*Math.sin(C[c].at*60),Y(C[c].at,0),.05))}
  for(let k=1;k<B.length;k++){const b=B[k],g=G[idHome[k]];veil(g,k,b.s0,b.s1,s=>offset(k,s),.12+.035*Math.sqrt(b.c.length),b.o===2?.36:.6,b.c);b.c.forEach(c=>{const s=C[c].at;put(c,X(s)+.012*Math.sin(s*60),Y(s,offset(k,s)),.05)})}
  G.forEach((g,i)=>{if(g.inner){const c=C[g.c[0]];body(g,[[c.x,c.y,.05],[c.x+.001,c.y,.05]],.03);spots[i]=[c.x,c.y+.05,.05];return}
    const own=g.ids.map(id=>id>=B.length?{a:SEG[id-B.length].s0,z:SEG[id-B.length].s1,n:SEG[id-B.length].c.length,o:()=>0,id}:{a:B[id].s0,z:B[id].s1,n:B[id].c.length,o:s=>offset(id,s),id}).sort((x,y)=>y.n-x.n);
    own.forEach(w=>{const p=[];for(let q=0;q<=12;q++){const s=w.a+(w.z-w.a)*q/12;p.push([X(s),Y(s,w.o(s))-.05,.05,s])}p.w=.07;p.box=[Math.min(...p.map(v=>v[0]))-.07,Math.min(...p.map(v=>v[1]))-.07,Math.max(...p.map(v=>v[0]))+.07,Math.max(...p.map(v=>v[1]))+.07];bodies[w.id]=p});
    const w=own[0],s=(w.a+w.z)/2;spots[i]=[X(s),Y(s,w.o(s))+.055,.05]});
  marksAt=yearMarks.map(([s,t])=>[X(s),.93,t,s]);
}};
