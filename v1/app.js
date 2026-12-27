const $=id=>document.getElementById(id),svg=$('svg'),tip=$('tip');
const view=()=>VIEWS.find(v=>v.id===S.view);
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
let playing=false,hover=false,prev=0;

$('repo').textContent=`Six ways to draw the same made-up repository: ${B.length} branches, ${Object.keys(C).length} commits.`;
$('tabs').innerHTML=VIEWS.map(v=>`<button type="button" role="tab" data-v="${v.id}">${v.name}</button>`).join('');

function draw(){
  const key=svg.contains(document.activeElement)?document.activeElement.dataset.key:null;
  svg.innerHTML=view().fn();
  if(key)svg.querySelector(`[data-key="${key}"]`)?.focus();
}
function list(){
  const rows=[];const walk=(id,d)=>{rows.push([BY[id],d]);kids(id).forEach(c=>walk(c.id,d+1))};walk('main',0);
  const key=document.activeElement?.dataset?.pick;
  $('list').innerHTML=rows.map(([b,d])=>{const q=stats(b,S.t);
    const info=q.status==='none'?'not yet':q.status==='merged'?'merged':q.status==='stale'?'stale':b.parent?`+${q.ahead} −${q.behind}`:`${q.n} commits`;
    return`<li class="${related(b.id)&&q.status!=='none'?'':'off'}"><button type="button" data-pick="${b.id}" aria-pressed="${S.focus===b.id}" style="padding-left:${6+d*16}px"><i style="background:${b.color}"></i>${b.name}<small title="${b.parent?'Commits ahead of and behind its parent':''}">${info}</small></button></li>`}).join('');
  if(key)$('list').querySelector(`[data-pick="${key}"]`)?.focus();
  $('clear').hidden=!S.focus;
}
function update(){
  $('time').value=S.t;$('date').textContent=S.t>=NOW?'Today':fmt(S.t);
  $('play').textContent=playing?'Pause':'Replay history';
  draw();list();
}
function show(id){
  S.view=VIEWS.some(v=>v.id===id)?id:'ribbons';const v=view();
  document.querySelectorAll('#tabs button').forEach(b=>{const on=b.dataset.v===S.view;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});
  $('vname').textContent=v.name;$('vread').textContent=v.read;$('vgood').textContent=v.good;$('vweak').textContent=v.weak;
  $('key').innerHTML=v.key.map(k=>`<span>${k}</span>`).join('');
  $('ghostwrap').hidden=!v.ghost;svg.setAttribute('aria-label',v.name);tip.hidden=true;update();
}
const focusOn=id=>{S.focus=S.focus===id?null:id;update()};
const toggle=(set,id)=>{set.has(id)?set.delete(id):set.add(id);update()};

$('tabs').onclick=e=>{const b=e.target.closest('button');if(b)location.hash=b.dataset.v};
$('tabs').onkeydown=e=>{const n={ArrowRight:1,ArrowLeft:-1}[e.key];if(!n)return;const i=(VIEWS.findIndex(v=>v.id===S.view)+n+VIEWS.length)%VIEWS.length;location.hash=VIEWS[i].id;$('tabs').children[i].focus()};
addEventListener('hashchange',()=>show(location.hash.slice(1)));
$('list').onclick=e=>{const b=e.target.closest('button');if(b)focusOn(b.dataset.pick)};
$('clear').onclick=()=>focusOn(S.focus);
$('time').oninput=e=>{playing=false;S.t=+e.target.value;update()};
$('play').onclick=()=>{playing=!playing;if(playing&&S.t>=NOW)S.t=1;update()};
$('ghost').onchange=e=>{S.ghost=e.target.checked;update()};
$('theme').onclick=()=>{const r=document.documentElement;setTheme(r.dataset.theme==='dark'?'light':'dark');update()};
function setTheme(m){document.documentElement.dataset.theme=m}
function act(el){
  const fold=el.closest('[data-fold]'),exp=el.closest('[data-exp]'),b=el.closest('[data-b]');
  if(fold)toggle(S.folded,fold.dataset.fold);else if(exp)toggle(S.expanded,exp.dataset.exp);else if(b)focusOn(b.dataset.b);else if(S.focus)focusOn(S.focus);
}
svg.onclick=e=>act(e.target);
svg.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act(e.target)}};
svg.onpointerenter=()=>hover=true;
svg.onpointerleave=()=>{hover=false;tip.hidden=true};
svg.onpointermove=e=>{
  const c=e.target.closest('[data-c]'),r=e.target.closest('[data-rapid]'),b=e.target.closest('[data-b]');
  if(c){const m=C[c.dataset.c];tip.innerHTML=`<b>${m.msg}</b><span>${m.hash} on ${BY[m.b].name}<br>${m.author}, ${fmt(m.day)}${m.lines?`<br>${m.lines} lines changed`:''}</span>`}
  else if(r){const k=conflictOf(r.dataset.rapid);tip.innerHTML=`<b>Conflict likely</b><span>${BY[k.b].name} and ${BY[BY[k.b].parent].name} both changed<br>${k.files.join('<br>')}</span>`}
  else if(b){const x=BY[b.dataset.b],q=stats(x,S.t);tip.innerHTML=`<b>${x.name}</b><span>${x.parent?`From ${BY[x.parent].name}, ${fmt(x.fork)}<br>`:''}${q.n} commits${x.parent&&q.status!=='merged'?`<br>${q.ahead} ahead, ${q.behind} behind`:''}${x.end!==null&&x.end<=S.t?`<br>Merged ${fmt(x.end)}`:''}</span>`}
  else{tip.hidden=true;return}
  tip.hidden=false;const w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=Math.max(8,Math.min(innerWidth-w-8,e.clientX+14))+'px';
  tip.style.top=(e.clientY+16+h>innerHeight?e.clientY-h-12:e.clientY+16)+'px';
};
addEventListener('keydown',e=>{if(e.key==='Escape'&&S.focus)focusOn(S.focus)});
function tick(now){
  const dt=Math.min(.05,(now-prev)/1000);prev=now;
  const spin=S.view==='orbits'&&!hover&&!calm;
  if(spin)S.clock+=dt;
  if(playing){S.t=Math.min(NOW,S.t+dt*7);if(S.t>=NOW)playing=false;update()}
  else if(spin)draw();
  requestAnimationFrame(tick);
}
setTheme(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
show(location.hash.slice(1));requestAnimationFrame(tick);
