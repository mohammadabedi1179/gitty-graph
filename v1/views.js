// Every view is a pure function: state S -> SVG markup.
const S={view:'ribbons',t:100,focus:null,ghost:false,folded:new Set(),expanded:new Set(),clock:0};
const X=d=>50+d*9.4;
const smooth=(a,b,v)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u)};
const f=n=>n.toFixed(1);
const related=id=>!S.focus||id===S.focus||ancestors(S.focus).includes(id)||descendants(S.focus).includes(id);
const dim=id=>related(id)?'':' dim';
const line=(pts)=>'M'+pts.map(p=>f(p[0])+' '+f(p[1])).join('L');
function days(a,b,step=.5){const r=[];for(let d=a;d<b;d+=step)r.push(d);r.push(b);return r}
const text=(x,y,s,cls='',a='start')=>`<text x="${f(x)}" y="${f(y)}" class="${cls}" text-anchor="${a}">${s}</text>`;
const radius=c=>4+Math.sqrt(c.lines)/3.2;
function shape(type,x,y,r,attrs){
  if(type==='fix')return`<path d="M${f(x)} ${f(y-r*1.2)}l${f(r*1.2)} ${f(r*1.2)}l${f(-r*1.2)} ${f(r*1.2)}l${f(-r*1.2)} ${f(-r*1.2)}z" ${attrs}/>`;
  if(type==='refactor')return`<rect x="${f(x-r*.9)}" y="${f(y-r*.9)}" width="${f(r*1.8)}" height="${f(r*1.8)}" rx="1.5" ${attrs}/>`;
  if(type==='docs'||type==='chore')return`<path d="M${f(x)} ${f(y-r*1.1)}L${f(x+r*1.1)} ${f(y+r*.8)}H${f(x-r*1.1)}z" ${attrs}/>`;
  return`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" ${attrs}/>`;
}
function mark(c,x,y,scale=1){
  const col=BY[c.b].color, m=c.type==='merge', r=(m?5.5:radius(c))*scale;
  return`<g data-b="${c.b}" data-c="${c.id}">`+shape(c.type,x,y,r,m?`fill="var(--surface)" stroke="${col}" stroke-width="3"`:`fill="${col}" stroke="var(--surface)" stroke-width="2"`)
   +`<circle cx="${f(x)}" cy="${f(y)}" r="13" fill="transparent"/></g>`;
}
function axis(){
  let s='';for(let d=0;d<=98;d+=14)s+=`<path d="M${X(d)} 22V566" stroke="var(--grid)"/>`+text(X(d),585,fmt(d),'s','middle');
  return s;
}
const nowLine=()=>`<path d="M${f(X(S.t))} 22V566" stroke="var(--axis)" stroke-dasharray="2 4"/>`;
const conflictOf=id=>CONFLICTS.find(c=>c.b===id&&c.day<=S.t);

/* 1. Nested ribbons */
function ribbons(){
  const t=S.t,L=62,PAD=9,order={main:['hotfix','develop'],develop:['auth','payments','search'],auth:['fix'],search:['vector']};
  const ch=id=>S.folded.has(id)?[]:(order[id]||[]);
  const open=(b,d)=>!b.parent?1:smooth(b.fork,b.fork+2.6,d)*(b.end===null?1:1-smooth(b.end-2.6,b.end,d));
  const memo={};
  const H=(id,d)=>{const key=id+d;return memo[key]??=open(BY[id],d)*(L+PAD)+ch(id).reduce((s,c)=>s+(c==='hotfix'?0:H(c,d)),0)};
  const top=(id,d)=>{const b=BY[id];if(!b.parent)return 112;if(id==='hotfix')return 112-H(id,d);
    let y=top(b.parent,d)+open(BY[b.parent],d)*L;for(const c of order[b.parent]){if(c===id)break;if(c!=='hotfix')y+=H(c,d)}return y};
  const ly=(id,d)=>top(id,d)+L*.62*open(BY[id],d);
  let s=axis(),lines='',marks='',labels='';
  const draw=(id,depth)=>{
    const b=BY[id];if(!born(b,t))return;
    const e=tipDay(b,t),ds=days(b.fork,e),inset=depth*5;
    const up=ds.map(d=>[X(d),top(id,d)-(id==='main'&&ch(id).length?H('hotfix',d)+PAD*open(BY.hotfix,d):0)]),dn=ds.map(d=>[X(d),top(id,d)+Math.max(0,H(id,d)-PAD*.6*open(b,d))]).reverse();
    s+=`<path class="${dim(id)}" data-b="${id}" d="${line([...up,...dn])}Z" fill="color-mix(in srgb,${b.color} 17%,var(--surface))" stroke="${b.color}" stroke-width="1.2" stroke-linejoin="round"/>`;
    const mid=ds.filter(d=>d>=b.fork+(b.parent?2.6:0)&&(b.end===null||d<=b.end-2.6));
    let p=mid.map(d=>[X(d),ly(id,d)]);
    if(b.parent)p.unshift([X(b.fork),ly(b.parent,b.fork)]);
    if(b.end!==null&&b.end<=t)p.push([X(b.end),ly(b.parent,b.end)]);
    lines+=`<g class="${dim(id)}"><path d="${line(p)}" fill="none" stroke="${b.color}" stroke-width="2.5" stroke-linejoin="round"/>`;
    if(b.end===null)for(const m of b.merges)if(m<=t)lines+=`<path d="${line([[X(m-2),ly(id,m-2)],[X(m),ly(b.parent,m)]])}" stroke="${b.color}" stroke-width="2.5" fill="none"/>`;
    if(S.ghost&&b.parent&&alive(b,t)){const q=[X(t+5.5),ly(b.parent,t)],bad=conflictOf(id);
      lines+=`<path d="${line([[X(t),ly(id,t)],q])}" stroke="${b.color}" stroke-width="2.5" stroke-dasharray="3 5" fill="none"/><circle cx="${q[0]}" cy="${q[1]}" r="5" fill="var(--surface)" stroke="${b.color}" stroke-width="2"/>`+(bad?text(q[0]+10,q[1]+22,`⚠ ${bad.files.length} files`,'s'):'')}
    lines+='</g>';
    marks+=`<g class="${dim(id)}">`+upto(b,t).map(c=>mark(c,X(c.day),ly(id,c.day))+(id==='main'&&TAGS[c.day]?text(X(c.day)+(c.day===62?10:0),ly(id,c.day)-13,TAGS[c.day],'s',c.day===62?'start':'middle'):'')).join('')+'</g>';
    const lx=X(b.fork+(b.parent?2.8:0))+(b.parent?(id==='hotfix'?-5:0):12),ld=b.fork+2.8;
    if(e>ld){const has=order[id],n=descendants(id).length,F=S.folded.has(id);
      labels+=has?`<g class="btn${dim(id)}" data-b="${id}" data-fold="${id}" data-key="fold-${id}" tabindex="0" role="button" aria-expanded="${!F}" aria-label="Fold branches inside ${b.name}"><rect x="${f(lx-3)}" y="${f(top(id,ld)+3)}" width="150" height="20" fill="transparent"/>${text(lx,top(id,ld)+17,`${F?'▸':'▾'} ${b.name}${F?` +${n}`:''}`)}</g>`
        :`<g class="${dim(id)}" data-b="${id}">${text(lx,top(id,ld)+17,b.name)}</g>`}
    ch(id).forEach(c=>draw(c,depth+1));
  };
  draw('main',0);
  return s+lines+marks+labels;
}

/* 2. Metro map */
const LANE={hotfix:0,main:1,develop:2,auth:3,payments:3,fix:4,search:4,vector:5};
function metro(){
  const t=S.t,Y=id=>70+LANE[id]*88,dx=(a,b)=>2.3*Math.abs(LANE[a]-LANE[b]);
  let s=axis(),st='',lab='';
  const forks=new Set(B.filter(b=>b.parent).map(b=>b.parent+b.fork));
  for(const b of [...B].reverse()){
    if(!born(b,t))continue;
    const y=Y(b.id),e=tipDay(b,t),P=b.parent,py=P&&Y(P),p=[];
    if(P){const w=dx(b.id,P),q=Math.min(1,(t-b.fork)/w);p.push([X(b.fork),py],[X(b.fork+w*q),py+(y-py)*q])}else p.push([X(0),y]);
    if(b.end!==null&&t>b.end-dx(b.id,P)){const w=dx(b.id,P),q=Math.min(1,(t-b.end+w)/w);p.push([X(b.end-w),y],[X(b.end-w+w*q),y+(py-y)*q])}
    else if(X(e)>p[p.length-1][0])p.push([X(e),y]);
    let g=`<path d="${line(p)}" fill="none" stroke="${b.color}" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>`;
    if(b.end===null)for(const m of b.merges)if(m<=t)g+=`<path d="${line([[X(m-2.3),y],[X(m),py]])}" stroke="${b.color}" stroke-width="9" stroke-linecap="round"/>`;
    if(S.ghost&&P&&alive(b,t)){const w=Math.min(5.5,dx(b.id,P)+2),bad=conflictOf(b.id);
      g+=`<path d="${line([[X(t),y],[X(t+w),py]])}" stroke="${b.color}" stroke-width="5" stroke-dasharray="1 9" stroke-linecap="round" fill="none"/>`+(bad?text(X(t+w)+4,(y+py)/2+4,`⚠ ${bad.files.length} files`,'s'):'')}
    s+=`<g class="${dim(b.id)}" data-b="${b.id}">${g}</g>`;
    const cs=upto(b,t),big=c=>c.type==='merge'||forks.has(b.id+c.day),runs=[];
    cs.forEach((c,i)=>{const plain=!big(c)&&i<cs.length-1;const l=runs[runs.length-1];if(plain&&l&&l.plain)l.cs.push(c);else runs.push({plain,cs:[c]})});
    st+=`<g class="${dim(b.id)}">`;
    for(const r of runs){
      const id=r.cs[0].id;
      if(r.plain&&r.cs.length>=3){
        const x1=X(r.cs[0].day),x2=X(r.cs[r.cs.length-1].day),cx=(x1+x2)/2,ex=S.expanded.has(id);
        if(!ex){st+=`<g class="btn" data-b="${b.id}" data-exp="${id}" data-key="exp-${id}" tabindex="0" role="button" aria-label="Expand ${r.cs.length} stops on ${b.name}"><rect x="${f(cx-34)}" y="${y-13}" width="68" height="26" rx="13" fill="var(--surface)" stroke="${b.color}" stroke-width="3"/>${text(cx,y+4.5,r.cs.length+' stops','','middle')}</g>`;continue}
        st+=`<g class="btn" data-b="${b.id}" data-exp="${id}" data-key="exp-${id}" tabindex="0" role="button" aria-label="Collapse stops on ${b.name}">${text(cx,y+27,'collapse','s halo','middle')}</g>`;
      }
      for(const c of r.cs){const x=X(c.day);
        st+=`<g data-b="${b.id}" data-c="${c.id}"><circle cx="${f(x)}" cy="${y}" r="${big(c)?9:5}" fill="var(--surface)" stroke="${big(c)?'var(--ink)':b.color}" stroke-width="${big(c)?3:2.5}"/><circle cx="${f(x)}" cy="${y}" r="14" fill="transparent"/></g>`;
        if(b.id==='main'&&TAGS[c.day])st+=text(x+(c.day===62?14:0),y-19,TAGS[c.day],'halo',c.day===62?'start':'middle')}
    }
    st+='</g>';
    const lx=X(b.fork+(P?dx(b.id,P):0));
    if(t>b.fork+4)lab+=`<g class="${dim(b.id)}" data-b="${b.id}">${text(lx+2,y-19,b.name,'halo')}</g>`;
  }
  return s+st+lab;
}

/* 3. Living tree */
const SPREAD={develop:-225,auth:-190,fix:-125,payments:72,search:-215,vector:-135,hotfix:150};
function tree(){
  const t=S.t,Y=d=>562-d*5.05;
  const px=(id,d)=>{const b=BY[id];if(!b.parent)return 730+Math.sin(d/22)*12;
    const life=(b.end??118)-b.fork,r=Math.min(22,life*.36);
    return px(b.parent,d)+SPREAD[id]*smooth(b.fork,b.fork+r,d)*(b.end===null?1:1-smooth(b.end-r,b.end,d))+Math.sin(d/7+SPREAD[id])*4*smooth(b.fork,b.fork+r,d)*(b.end===null?1:0)};
  let s=`<path d="M470 566Q730 546 990 566" fill="none" stroke="var(--axis)" stroke-width="2"/>`,leaves='',lab='';
  for(let d=0;d<=98;d+=14)s+=text(1078,Y(d)+4,fmt(d),'s','end')+`<path d="M1084 ${f(Y(d))}h14" stroke="var(--axis)"/>`;
  for(const b of [...B].reverse()){
    if(!born(b,t))continue;
    const q=stats(b,t),e=tipDay(b,t),merged=q.status==='merged',w0=b.parent?5+q.n*.75:15+t*.13,ds=days(b.fork,e,1);
    const a=[],z=[];
    ds.forEach(d=>{const h=.4,n=[px(b.id,d+h)-px(b.id,d-h),Y(d+h)-Y(d-h)],l=Math.hypot(...n),w=w0/2*(1-(merged?.3:.72)*(d-b.fork)/Math.max(1,e-b.fork));
      const x=px(b.id,d),y=Y(d);a.push([x-n[1]/l*w,y+n[0]/l*w]);z.unshift([x+n[1]/l*w,y-n[0]/l*w])});
    s+=`<path class="${dim(b.id)}" data-b="${b.id}" d="${line([...a,...z])}Z" fill="${q.status==='stale'?'var(--dead)':'var(--bark)'}" stroke="${q.status==='stale'?'var(--dead)':'var(--bark)'}" stroke-linejoin="round"/>`;
    leaves+=`<g class="${dim(b.id)}">`;
    upto(b,t).forEach((c,i)=>{const x=px(b.id,c.day),y=Y(c.day);
      if(c.type==='merge'){leaves+=`<g data-b="${b.id}" data-c="${c.id}"><circle cx="${f(x)}" cy="${f(y)}" r="5" fill="var(--surface)" stroke="var(--bark)" stroke-width="2.5"/><circle cx="${f(x)}" cy="${f(y)}" r="13" fill="transparent"/></g>`;return}
      const len=15+Math.sqrt(c.lines)*1.15,side=i%2?1:-1,ang=side>0?-28:-152,fresh=Math.max(0,1-(t-c.day)/45);
      const col=q.status==='stale'?'var(--dead)':`color-mix(in srgb,var(--leafnew) ${Math.round(fresh*100)}%,var(--leafold))`;
      leaves+=`<g data-b="${b.id}" data-c="${c.id}" transform="translate(${f(x)} ${f(y)}) rotate(${ang})"><path d="M0 0C${f(len*.3)} ${f(-len*.42)} ${f(len*.75)} ${f(-len*.32)} ${f(len)} 0C${f(len*.75)} ${f(len*.32)} ${f(len*.3)} ${f(len*.42)} 0 0Z" fill="${col}" stroke="var(--surface)" stroke-width="1.5"/><path d="M2 0H${f(len*.75)}" stroke="var(--surface)" stroke-width="1"/></g>`});
    leaves+='</g>';
    if(e-b.fork>5){const ld=merged?(b.fork+b.end)/2:e,x=px(b.id,ld);
      const side=b.id==='fix'?-1:1;
      lab+=`<g class="${dim(b.id)}" data-b="${b.id}">`+(merged?text(x+side*(b.id==='fix'||b.id==='hotfix'?36:14),Y(ld)+(b.id==='auth'?-14:4),b.name,'halo',side>0?'start':'end'):text(x,Y(e)-22,b.name+(q.status==='stale'?' (stale)':''),'halo','middle'))+'</g>'}
  }
  return s+leaves+lab;
}

/* 4. Orbits */
const ORB={develop:[215,4,3.5,.04],hotfix:[120,6,.6,.14],auth:[100,3,2.2,.1],payments:[100,3,1.1,.09],search:[110,3,2.4,-.06],fix:[70,2,4,.2],vector:[78,2,3.7,.15]};
function orbits(){
  const t=S.t,Q=.5,pos={main:[560,300]};let s='',bodies='',labels='';
  const live=['main','develop','hotfix','auth','payments','search','fix','vector'].filter(id=>alive(BY[id],t));
  for(const id of live){
    const b=BY[id];if(!b.parent)continue;
    const q=stats(b,t),div=q.ahead+q.behind,[r0,kk,a0,v]=ORB[id],[cx,cy]=pos[b.parent],a=a0+S.clock*v,far=div>=15;
    const R=(r0+kk*Math.min(div,22))*smooth(b.fork-.5,b.fork+4,t)*(b.end===null?1:1-smooth(b.end-4,b.end,t));
    const [x,y]=pos[id]=[cx+Math.cos(a)*R,cy+Math.sin(a)*R*Q];
    s+=`<g class="${dim(id)}"><ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(R)}" ry="${f(R*Q)}" fill="none" stroke="${b.color}" stroke-width="${far?2:1.3}" opacity=".6" ${far?'stroke-dasharray="6 5"':''}/><path d="M${f(cx)} ${f(cy)}L${f(x)} ${f(y)}" stroke="var(--axis)"/></g>`;
  }
  for(const id of live){
    const b=BY[id],q=stats(b,t),[x,y]=pos[id],r=id==='main'?46:10+Math.sqrt(q.n)*3.8,cs=q.ahead?upto(b,t).slice(-q.ahead):b.parent?[]:upto(b,t);
    bodies+=`<g class="${dim(id)}" data-b="${id}"><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${q.status==='stale'?`color-mix(in srgb,${b.color} 45%,var(--surface))`:b.color}" stroke="var(--surface)" stroke-width="3"/>`;
    cs.forEach((c,i)=>{const a=i/cs.length*6.283-1.57,rr=r+9,u=f(x+Math.cos(a)*rr),w=f(y+Math.sin(a)*rr);bodies+=`<g data-b="${id}" data-c="${c.id}"><circle cx="${u}" cy="${w}" r="3.8" fill="${b.color}"/><circle cx="${u}" cy="${w}" r="8" fill="transparent"/></g>`});
    bodies+='</g>';
    // Label sits on the side facing away from the nearest child, or from the parent if there is none.
    const child=live.find(c=>BY[c].parent===id),up=child?pos[child][1]>y:b.parent?y<pos[b.parent][1]:false;
    const y1=up?y-r-(b.parent?33:18):y+r+28;
    const note=q.status==='stale'?', stale':q.ahead+q.behind>=15?', drifting':'';
    labels+=`<g class="${dim(id)}" data-b="${id}">${text(x,y1,b.name,'halo','middle')}${b.parent?text(x,y1+15,`${q.ahead} ahead, ${q.behind} behind${note}`,'s halo','middle'):''}</g>`;
  }
  return s+bodies+labels;
}

/* 5. Tree rings */
const SLOT={main:0,develop:1,auth:2,fix:3,payments:4,search:5,vector:6,hotfix:7};
function rings(){
  const t=S.t,cx=560,cy=300,R=d=>30+d*2.25,A=id=>SLOT[id]*Math.PI/4;
  const P=(a,r)=>[cx+Math.sin(a)*r,cy-Math.cos(a)*r];
  let s='',m='';
  for(let d=0;d<=t;d+=7)s+=`<circle cx="${cx}" cy="${cy}" r="${f(R(d))}" fill="none" stroke="var(--${d%14?'grid':'axis'})" stroke-width="1"/>`;
  s+=`<circle cx="${cx}" cy="${cy}" r="${f(R(t))}" fill="none" stroke="var(--ink2)" stroke-width="1.5"/>`;
  const arc=(from,to,d,col)=>{const a=A(from),b=A(to);let dl=b-a;if(dl>4.5)dl-=6.2832;if(dl<-4.5)dl+=6.2832;
    return`<path d="${line(days(0,1,.04).map(u=>P(a+dl*u,R(d))))}" fill="none" stroke="${col}" stroke-width="2.5"/>`};
  for(const b of B){
    if(!born(b,t))continue;
    const a=A(b.id),e=tipDay(b,t),cs=upto(b,t);
    const w=d=>2+cs.reduce((n,c)=>n+Math.sqrt(c.lines)*.95*Math.exp(-((d-c.day)**2)/9),0);
    const ds=days(b.fork,e,.75),side=q=>ds.map(d=>{const p=P(a,R(d)),h=Math.min(w(d),R(d)*.33)*q;return[p[0]+Math.cos(a)*h,p[1]+Math.sin(a)*h]});
    s+=`<g class="${dim(b.id)}" data-b="${b.id}"><path d="${line([...side(1),...side(-1).reverse()])}Z" fill="${b.color}" fill-opacity=".28" stroke="${b.color}" stroke-width="1"/>`;
    if(b.parent){s+=arc(b.parent,b.id,b.fork,b.color);for(const d of b.merges)if(d<=t)s+=arc(b.id,b.parent,d,b.color)}
    s+='</g>';
    m+=`<g class="${dim(b.id)}">`+cs.map(c=>mark(c,...P(a,R(c.day)),.72)).join('');
    const lp=P(a,R(t)+16),sn=Math.sin(a);
    m+=`<g data-b="${b.id}">${text(lp[0],lp[1]+(Math.cos(a)<-.9?9:4),b.name,'halo',sn>.3?'start':sn<-.3?'end':'middle')}</g></g>`;
  }
  for(let d=14;d<=t;d+=28){const p=P(-.39,R(d));m+=text(p[0],p[1]+4,fmt(d),'s halo','middle')}
  return s+m;
}

/* 6. Terrain */
const terrainCache={};
function terrainImage(cs,yOf,key){
  if(terrainCache.key===key)return terrainCache.url;
  const w=840,h=450,k=.75,g=new Float32Array(w*h);
  for(const c of cs){const [px,py]=yOf(c),x0=px*k,y0=py*k,amp=.35+Math.sqrt(c.lines)/8,sg=15+Math.sqrt(c.lines)*.7,R=Math.ceil(sg*3);
    for(let y=Math.max(0,y0-R|0);y<Math.min(h,y0+R);y++)for(let x=Math.max(0,x0-R|0);x<Math.min(w,x0+R);x++)g[y*w+x]+=amp*Math.exp(-((x-x0)**2+((y-y0)*1.15)**2)/(2*sg*sg))}
  const dark=document.documentElement.dataset.theme==='dark';
  const lo=dark?[25,29,24]:[246,248,240],hi=dark?[104,122,84]:[148,163,112],cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const cx=cv.getContext('2d'),im=cx.createImageData(w,h),N=9,lev=v=>Math.min(N,Math.floor(v*2.6));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,l=lev(g[i]);const edge=(x+1<w&&lev(g[i+1])!==l)||(y+1<h&&lev(g[i+w])!==l),u=Math.min(1,l/N+(edge?.22:0));
    for(let j=0;j<3;j++)im.data[i*4+j]=lo[j]+(hi[j]-lo[j])*u;im.data[i*4+3]=255}
  cx.putImageData(im,0,0);terrainCache.key=key;return terrainCache.url=cv.toDataURL();
}
function terrain(){
  const t=S.t,LY=id=>62+LANE[id]*92;
  const y=(id,d)=>{const b=BY[id],m=LY(id)+Math.sin(d/4.5+LANE[id]*2)*7;if(!b.parent)return m;
    const r=b.id==='search'?6:4,u=smooth(b.fork,b.fork+r,d)*(b.end===null?1:1-smooth(b.end-4,b.end,d));const p=y(b.parent,d);return p+(m-p)*u};
  const all=B.flatMap(b=>upto(b,t)).filter(c=>c.type!=='merge');
  const spot=c=>[X(c.day),y(c.b,c.day)+(BY[c.b].commits.indexOf(c)%2?-31:31)];
  let s=`<image href="${terrainImage(all,spot,all.length+document.documentElement.dataset.theme)}" width="1120" height="600" preserveAspectRatio="none"/>`,riv='',m='';
  for(const b of [...B].reverse()){
    if(!born(b,t))continue;const e=tipDay(b,t),n=upto(b,t).length,p=line(days(b.fork,e).map(d=>[X(d),y(b.id,d)])),w=b.parent?3+n*.45:9;
    riv+=`<g class="${dim(b.id)}" data-b="${b.id}" fill="none" stroke-linecap="round"><path d="${p}" stroke="var(--surface)" stroke-width="${f(w+4)}"/><path d="${p}" stroke="${b.color}" stroke-width="${f(w)}"/>`;
    if(b.end===null)for(const d of b.merges)if(d<=t)riv+=`<path d="${line(days(0,1,.1).map(u=>[X(d-4+u*4),y(b.id,d-4+u*4)+(y(b.parent,d)-y(b.id,d-4+u*4))*smooth(0,1,u)]))}" stroke="${b.color}" stroke-width="${f(w)}"/>`;
    riv+='</g>';
    m+=`<g class="${dim(b.id)}">`+upto(b,t).filter(c=>c.type!=='merge').map(c=>{const [x,yy]=spot(c),r=3+Math.sqrt(c.lines)*.38;return`<g data-b="${b.id}" data-c="${c.id}"><path d="M${f(x)} ${f(yy-r)}l${f(r)} ${f(r*1.7)}h${f(-2*r)}z" fill="var(--ink)" fill-opacity=".7"/><circle cx="${f(x)}" cy="${f(yy)}" r="13" fill="transparent"/></g>`}).join('');
    const cf=conflictOf(b.id);
    if(cf&&e>=cf.day){const x=X(cf.day),yy=y(b.id,cf.day);m+=`<g data-b="${b.id}" data-rapid="${b.id}">`;for(let i=-2;i<3;i++)m+=`<path d="M${f(x+i*7-3)} ${f(yy-8)}l6 8l-6 8" fill="none" stroke="var(--ink)" stroke-width="2.2"/>`;m+=`<rect x="${f(x-20)}" y="${f(yy-14)}" width="40" height="28" fill="transparent"/></g>`}
    const ld=b.parent?b.fork+(b.id==='search'?6:4):0;
    if(e>ld+2)m+=`<g data-b="${b.id}">${text(X(ld)+4,y(b.id,ld)+(b.id==='fix'?22:-11),b.name,'halo')}</g>`;
    m+='</g>';
  }
  for(let d=0;d<=98;d+=14)m+=text(X(d),590,fmt(d),'s halo','middle');
  return s+riv+m;
}

const SHAPES=[['feature','Feature'],['fix','Fix'],['refactor','Refactor'],['docs','Docs or chore']].map(([t,n])=>`<svg width="14" height="14">${shape(t,7,7,5,'fill="var(--ink2)"')}</svg>${n}`);
SHAPES.push('<svg width="14" height="14"><circle cx="7" cy="7" r="4.5" fill="none" stroke="var(--ink2)" stroke-width="2.5"/></svg>Merge','Bigger mark: more lines changed');
const VIEWS=[
 {id:'ribbons',name:'Nested ribbons',fn:ribbons,ghost:1,read:'Each branch is a band inside its parent. The band opens at the fork and closes at the merge. Click a name with an arrow to fold what is inside it.',good:'Seeing which branch came from which, and when.',weak:'Very deep nesting, where bands get tall.',key:SHAPES},
 {id:'metro',name:'Metro map',fn:metro,ghost:1,read:'Branches are lines and commits are stations. Large rings are interchanges, where a branch forks or merges. Click a “stops” pill to open the commits inside it.',good:'Reading the overall flow at a glance.',weak:'More than about 15 branches active at once.',key:['Large ring: fork or merge','Pill: collapsed run of commits']},
 {id:'tree',name:'Living tree',fn:tree,read:'Main is the trunk and time grows upward. Each leaf is a commit. Merged branches graft back into their parent, and stale ones turn brown.',good:'Showing repo health to people who don’t use git.',weak:'Following exact commit order.',key:['Bright green: recent commit','Pale green: older commit','Brown: no commits for 3 weeks','Thicker branch: more commits']},
 {id:'orbits',name:'Orbits',fn:orbits,read:'Main is the sun. The further a branch orbits from its parent, the more the two have diverged. Merged branches fall into their parent and disappear. Motion pauses while you point at it.',good:'Spotting open branches that need attention.',weak:'History. It shows one moment at a time.',key:['Small dots: commits not yet merged','Dashed orbit: 15 or more commits apart','Faded: stale']},
 {id:'rings',name:'Tree rings',fn:rings,read:'The first commit is at the center and time moves outward. Each branch has its own direction, and arcs show where it forked and merged. Wider means more code changed.',good:'Fitting a whole project into one picture.',weak:'Comparing dates across opposite sides.',key:SHAPES},
 {id:'terrain',name:'Terrain',fn:terrain,read:'Commits pile up into hills beside rivers. Each river is a branch that splits from its parent and rejoins it. Chevrons mark rapids, where a conflict is likely.',good:'Finding busy periods and risky merges.',weak:'Everyday use. It’s more striking than precise.',key:['Triangle: commit','Stronger green: more code changed','Chevrons: likely conflict']}
];
