// Sample repository. Days run 0..100, where day 100 is NOW. Fork days match a commit on the parent.
const NOW=100, DAY0=Date.UTC(2026,8,18);
const AUTH=['Mina','Theo','Ravi','Lea'];
const B=[
 {id:'main',name:'main',parent:null,fork:0,end:null,merges:[],log:`0|chore|0|120|Initial commit
4|chore|1|60|Add CI pipeline
52|chore|0|8|Start 1.0.1
96|docs|3|40|Publish 2.0 release notes`},
 {id:'develop',name:'develop',parent:'main',fork:4,end:null,merges:[46,90],log:`7|feature|0|210|Scaffold app shell
10|feature|1|140|Add user model
16|refactor|2|95|Split config by environment
22|feature|0|160|Add settings page
30|fix|3|22|Correct timezone handling
44|chore|1|35|Freeze 1.0 scope
54|refactor|2|240|Extract API client
60|feature|0|130|Add activity feed
68|fix|1|18|Stop duplicate feed items
74|docs|3|50|Document API client
88|chore|0|30|Prepare 2.0
95|feature|2|110|Add keyboard shortcuts`},
 {id:'auth',name:'feature/auth',parent:'develop',fork:10,end:40,merges:[40],log:`13|feature|1|180|Add session store
16|feature|1|220|Add sign-in form
20|feature|2|150|Add OAuth callback
24|refactor|1|90|Move guards to middleware
37|docs|1|45|Document auth flow`},
 {id:'fix',name:'fix/login-loop',parent:'auth',fork:20,end:34,merges:[34],log:`23|fix|3|30|Reproduce redirect loop
26|fix|3|65|Preserve return URL
30|chore|3|80|Add redirect tests`},
 {id:'payments',name:'feature/payments',parent:'develop',fork:60,end:84,merges:[84],log:`63|feature|3|260|Add checkout page
65|feature|3|190|Connect payment provider
67|fix|1|25|Round totals correctly
70|feature|3|170|Add invoices
73|refactor|1|120|Share price formatter
76|feature|3|200|Handle webhooks
78|fix|3|40|Retry failed webhooks
81|docs|1|30|Add billing guide`},
 {id:'search',name:'feature/search',parent:'develop',fork:44,end:null,merges:[],log:`49|feature|2|230|Add search index
52|feature|2|140|Add query parser
55|feature|0|110|Add results page
58|refactor|2|160|Stream indexing jobs
63|feature|2|90|Highlight matches
69|fix|0|28|Escape query input
76|feature|2|180|Add filters
83|refactor|2|75|Cache recent queries
89|feature|0|120|Add saved searches
94|fix|2|20|Fix empty state`},
 {id:'vector',name:'spike/vectors',parent:'search',fork:63,end:null,merges:[],log:`66|feature|0|250|Try embedding search
68|feature|0|130|Compare ranking
71|refactor|0|60|Batch embeddings
74|docs|0|35|Write up results`},
 {id:'hotfix',name:'hotfix/csp',parent:'main',fork:52,end:62,merges:[62],log:`55|fix|1|12|Tighten CSP header
58|fix|1|18|Allow font host`}
];
const BY=Object.fromEntries(B.map(b=>[b.id,b]));
const TAGS={46:'v1.0',62:'v1.0.1',90:'v2.0'};
// Predicted conflicts: a branch and its parent changed the same files.
const CONFLICTS=[{b:'fix',day:31,files:['auth/guards.ts']},{b:'payments',day:79,files:['api/client.ts','routes.ts']},{b:'search',day:90,files:['api/client.ts','shell/nav.tsx','routes.ts']}];
let k=0;
for(const b of B){
  b.color=`var(--${b.id})`;
  b.commits=b.log.split('\n').map(l=>{const [d,type,a,n,msg]=l.split('|');return{day:+d,type,author:AUTH[a],lines:+n,msg}});
}
for(const b of B)for(const m of b.merges)BY[b.parent].commits.push({day:m,type:'merge',author:AUTH[1],lines:0,msg:`Merge ${b.name}`,from:b.id});
for(const b of B){b.commits.sort((x,y)=>x.day-y.day);for(const c of b.commits){c.b=b.id;c.id='c'+k;c.hash=((k*2654435761+0x9e3779b9)>>>0).toString(16).padStart(8,'0').slice(0,7);k++}}
const C=Object.fromEntries(B.flatMap(b=>b.commits).map(c=>[c.id,c]));
const kids=id=>B.filter(b=>b.parent===id);
const ancestors=id=>{const r=[];for(let p=BY[id].parent;p;p=BY[p].parent)r.push(p);return r};
const descendants=id=>kids(id).flatMap(c=>[c.id,...descendants(c.id)]);
const born=(b,t)=>b.fork<=t, tipDay=(b,t)=>Math.min(t,b.end??t);
const upto=(b,t)=>b.commits.filter(c=>c.day<=t);
const alive=(b,t)=>born(b,t)&&!(b.end!==null&&b.end<=t);
function stats(b,t){
  const own=upto(b,t);
  const last=own.length?own[own.length-1].day:b.fork;
  const status=!born(b,t)?'none':!alive(b,t)?'merged':b.parent&&t-last>21?'stale':'active';
  if(!b.parent)return{status,ahead:0,behind:0,n:own.length,last};
  const sync=Math.max(b.fork,...b.merges.filter(m=>m<=t));
  return{status,n:own.length,last,ahead:own.filter(c=>c.day>sync).length,
    behind:upto(BY[b.parent],t).filter(c=>c.day>b.fork&&c.from!==b.id).length};
}
const fmt=d=>new Date(DAY0+Math.floor(d)*864e5).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
