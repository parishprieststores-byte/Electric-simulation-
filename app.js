const $=i=>document.getElementById(i),NAME={V:'Supply',R:'Resistor',B:'Bulb',D:'LED',S:'Switch',F:'Fuse',I:'Diode',M:'Motor',C:'Breaker',O:'Push button (NO)',N:'Push button (NC)'},SUP={BAT:'Battery',DC:'DC source',AC:'AC source'},
CATS={'Power supply':['BAT','DC','AC'],'Protection':['F','C'],'Switches and buttons':['S','O','N'],'Loads':['B','D','M'],'Electronics':['R','I']},COL=['red','blue','green'],LED=t=>t=='D'||t=='I',KEY='es2-lab';
const fresh=()=>({n:1,V:9,L:1,p:[{id:0,t:'V',x:180,y:370,a:0}],w:[]});
let color='red',S=fresh(),hist=[],pick=null,sel=null,res,flows=[],electron=false;
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.p&&d.w)S=d}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const push=()=>{hist.push(JSON.stringify(S));if(hist.length>50)hist.shift()};
const part=id=>S.p.find(p=>p.id==id);
/* terminal 0 is left (supply: +), terminal 1 is right */
function term(k){const[id,i]=k.split(':'),p=part(id),d=(+i?1:-1)*46,r=p.a*Math.PI/180;return[p.x+d*Math.cos(r),p.y+d*Math.sin(r)]}

/* nodal analysis: wires and parts are conductances between terminal nodes */
function nodal(E){
 const node=k=>{const[id,i]=k.split(':');return id*2+ +i},N=S.n*2,A=[...Array(N)].map(()=>Array(N+1).fill(0));
 for(let i=0;i<N;i++)A[i][i]=1e-9;
 const G=(a,b,g,j=0)=>{A[a][a]+=g;A[b][b]+=g;A[a][b]-=g;A[b][a]-=g;A[a][N]+=j;A[b][N]-=j};
 const ohms=p=>p.t=='R'?p.r:p.broken?0:p.t=='B'?24:p.t=='M'?40:p.t=='C'?(p.on?.02:0):p.t=='O'?(p.on?.001:0):p.t=='N'?(p.on?0:.001):p.t=='F'?.05:p.t=='S'&&p.on?.001:0;
 let on={},v;
 for(let it=0;it<8;it++){
  const M=A.map(r=>r.slice()),add=(a,b,g,j=0)=>{M[a][a]+=g;M[b][b]+=g;M[a][b]-=g;M[b][a]-=g;M[a][N]+=j;M[b][N]-=j};
  S.w.forEach(w=>add(node(w[0]),node(w[1]),1000));
  S.p.forEach(p=>{const a=p.id*2,b=a+1;
   if(p.t=='V')add(a,b,20,E*20);
   else if(LED(p.t)){if(on[p.id]&&!p.broken){const[g,f]=p.t=='D'?[.1,2]:[2,.7];add(a,b,g,g*f)}}
   else if(ohms(p))add(a,b,1/ohms(p))});
  for(let c=0;c<N;c++)for(let r=0;r<N;r++)if(r!=c&&M[r][c]){const f=M[r][c]/M[c][c];for(let k=c;k<=N;k++)M[r][k]-=f*M[c][k]}
  v=M.map((r,i)=>r[N]/r[i]);
  let changed=false;S.p.filter(p=>LED(p.t)).forEach(p=>{const x=v[p.id*2]-v[p.id*2+1]>(p.t=='D'?2:.7);if(x!=!!on[p.id]){on[p.id]=x;changed=true}});
  if(!changed)break}
 const info={};
 S.p.forEach(p=>{const u=v[p.id*2]-v[p.id*2+1];let i=0;
  if(p.t=='V')i=(E-u)*20;else if(LED(p.t))i=on[p.id]&&!p.broken?(p.t=='D'?(u-2)/10:(u-.7)*2):0;else if(ohms(p))i=u/ohms(p);
  info[p.id]={u,i}});
 return{info,w:S.w.map(w=>(v[node(w[0])]-v[node(w[1])])*1000),I:info[0].i}
}
function run(E){
 if(S.p[0].k!='AC')return nodal(E);
 const a=nodal(E),b=nodal(-E),rms=(x,y)=>Math.sqrt((x*x+y*y)/2),info={};
 for(const id in a.info){const x=a.info[id],y=b.info[id];info[id]={u:rms(x.u,y.u),i:rms(x.i,y.i),peak:Math.max(x.i,-y.i,0)}}
 return{info,w:a.w.map((x,n)=>rms(x,b.w[n])),I:rms(a.I,b.I)}
}
function solve(){
 let note='';
 for(let n=0;n<S.p.length+1;n++){
  res=run(S.V);res.limited=res.I>S.L+1e-6;
  if(res.limited){let lo=0,hi=S.V;for(let k=0;k<30;k++){const m=(lo+hi)/2;run(m).I>S.L?hi=m:lo=m}res=run(lo);res.limited=true}
  const x=S.p.find(p=>!p.broken&&(p.t=='F'&&Math.abs(res.info[p.id].i)>1||p.t=='D'&&res.info[p.id].i>.03||p.t=='C'&&Math.abs(res.info[p.id].i)>2||p.t=='I'&&res.info[p.id].i>1||p.t=='M'&&Math.abs(res.info[p.id].u)>18||p.t=='B'&&Math.abs(res.info[p.id].u)>15));
  if(!x)break;x.broken=true;
  note=x.t=='C'?'Breaker tripped: current passed 2 A.':x.t=='I'?'Diode burnt out: over 1 A.':x.t=='M'?'Motor burnt out: over 18 V.':x.t=='F'?'Fuse blown: current passed 1 A.':x.t=='D'?'LED burnt out: it passed over 30 mA. Add a series resistor.':'Bulb burnt out: over 15 V across a 12 V bulb.'}
 const u=res.info[0].u,I=res.I;
 const bad=note||(res.limited&&u<.5?'Short circuit! The supply is holding current at your limit.':'');
 const rev=S.p[0].k!='AC'&&S.p.some(p=>LED(p.t)&&res.info[p.id].u<-.5);
 $('st').textContent=bad||(res.limited?'Current limit reached: output lowered to '+u.toFixed(2)+' V.':I>1e-5?'Circuit complete. Current is flowing.':rev?'A diode or LED is reversed. Its + side is the left terminal at 0°.':'Open circuit. Tap one terminal, then another, to complete a path.');
 $('st').className=bad?'bad':'';
}
const fmt=(x,u)=>Math.abs(x)<1&&x?(x*1000).toFixed(Math.abs(x)<.01?1:0)+' m'+u:x.toFixed(2)+' '+u;

/* right-angle route: stub out of each terminal, then across on a shared lane */
function route(w,k){
 const end=t=>{const[x,y]=term(t),p=part(t.split(':')[0]),dx=Math.sign(Math.round(x-p.x)),dy=Math.sign(Math.round(y-p.y));return[x,y,x+dx*14,y+dy*14]};
 const[x,y,sx,sy]=end(w[0]),[X,Y,tx,ty]=end(w[1]),lane=(Math.abs(sy-ty)<40?Math.max(sy,ty)+44:(sy+ty)/2)+(k%3)*7;
 return`M${x} ${y}L${sx} ${sy}V${lane}H${tx}V${ty}L${X} ${Y}`;
}
function draw(){
 solve();const{info,I}=res,u=info[0].u;
 const bat=S.p[0].k=='BAT';$('V').disabled=bat;
 $('mv').textContent=u.toFixed(2)+' V';$('mi').textContent=fmt(I>1e-5?I:0,'A');$('mr').textContent=I>1e-5?(u/I).toFixed(1)+' Ω':'open';$('mp').textContent=fmt(I>1e-5?u*I:0,'W');
 $('V').value=S.V;$('L').value=S.L;$('ov').textContent=S.V+' V';$('oi').textContent=fmt(S.L,'A');
 let h='';
 const flow=(d,i)=>Math.abs(i)>1e-4?`<path class="dots" d="${d}" data-i="${i}"/>`:'';
 S.w.forEach((w,k)=>{const d=route(w,k);
  h+=`<g data-w="${k}"><path class="wire ${w[2]||'red'}${sel=='w'+k?' sel':''}" d="${d}"/><path class="hit" d="${d}"/></g>`+flow(d,res.w[k])});
 S.p.forEach(p=>{const q=info[p.id],c=sel=='p'+p.id?' sel':'';let g=`<rect class="body${c}" x="-31" y="-22" width="62" height="44" rx="9"/><path class="wire" d="M-46 0H-31M31 0H46"/>`,label=NAME[p.t];
  if(p.t=='V'){label=SUP[p.k||'DC'];g+=p.k=='AC'?`<path class="wire" d="M-16 0q8-18 16 0t16 0"/>`:`<text x="-17" y="5">+</text><text x="17" y="5">−</text>`+(p.k=='BAT'?`<path d="M-4-13V13M5-7V7" stroke="var(--ink)" stroke-width="3"/>`:'')}
  if(p.t=='I')g+=`<path d="M-9-11L9 0-9 11Z M9-11V11" fill="var(--mute)" stroke="var(--ink)" stroke-width="3"/>`;
  if(p.t=='M')g+=`<circle r="17" fill="none" stroke="var(--ink)"/><path class="wire${Math.abs(q.i)>.02&&!p.broken?' spin':''}" d="M-11 0H11M0-11V11"/>`;
  if(p.t=='C'){label=p.on?'Breaker on':'Breaker off';g+=`<rect x="-13" y="-16" width="26" height="32" fill="none" stroke="var(--ink)"/><rect x="-7" y="${p.on?-13:1}" width="14" height="12" fill="#2777d8"/>`}
  if(p.t=='O'||p.t=='N'){label=(p.t=='O'?'NO':'NC')+(p.on?' pressed':' button');g+=`<circle r="${p.on?11:15}" fill="${p.t=='O'?'#269350':'#d63a32'}" stroke="var(--ink)" stroke-width="2"/>`}
  if(p.t=='R'){label=p.r+' Ω';g+=`<path class="wire" d="M-22 0l5-9 9 18 9-18 9 18 9-18 3 9"/>`}
  if(p.t=='B'){const lit=Math.min(1,Math.abs(q.u)/12);g+=`<circle r="17" fill="var(--flow)" opacity="${p.broken?0:lit}"/><circle r="17" fill="none" stroke="var(--ink)"/><path class="wire" d="M-10 6Q-5-12 0 4T10 6"/>`}
  if(p.t=='D'){g+=`<circle r="18" fill="var(--bad)" opacity="${p.broken?0:Math.min(1,q.i/.015)}"/><path d="M-9-11L9 0-9 11Z M9-11V11" fill="var(--mute)" stroke="var(--ink)" stroke-width="3"/>`}
  if(p.t=='S'){label=p.on?'Switch on':'Switch off';g+=`<path class="wire" d="M-18 0L${p.on?'18 0':'12 -16'}"/><circle cx="-18" r="4"/><circle cx="18" r="4"/>`}
  if(p.t=='F')g+=`<path class="wire" d="${p.broken?'M-22 0H-6M6 0H22':'M-22 0Q-11-10 0 0T22 0'}"/>`;
  if(p.broken)label+=' (burnt)';
  h+=`<g transform="translate(${p.x} ${p.y})"><g data-p="${p.id}" transform="rotate(${p.a})">${g}</g><text y="${p.a%180?5:36}" x="${p.a%180?58:0}">${label}</text></g>`;
  const a=term(p.id+':0'),b=term(p.id+':1');h+=flow(p.t=='V'?`M${b}L${a}`:`M${a}L${b}`,p.broken?0:q.i)});
 S.p.forEach(p=>[0,1].forEach(i=>{const k=p.id+':'+i,[x,y]=term(k);h+=`<g data-t="${k}" tabindex="0" role="button" aria-label="${NAME[p.t]} terminal ${i+1}"><circle cx="${x}" cy="${y}" r="21" fill="transparent"/><circle class="${pick==k?'pick':'term'}" cx="${x}" cy="${y}" r="9"/></g>`}));
 $('s').innerHTML=h;flows=[...document.querySelectorAll('.dots')];
 tools();save();
}
function tools(){
 const t=$('tools');t.innerHTML='';
 const btn=(n,f)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{push();f();draw()};t.append(b)};
 if(!sel)return;
 if(sel[0]=='w'){COL.forEach(c=>btn('Make '+c,()=>S.w[+sel.slice(1)][2]=c));btn('Delete wire',()=>{S.w.splice(+sel.slice(1),1);sel=null});return}
 const p=part(sel.slice(1));if(!p){sel=null;return}const q=res.info[p.id];
 const s=document.createElement('p');s.style.width='100%';s.textContent=`${p.k?SUP[p.k]+(p.k=='AC'?' (RMS)':''):NAME[p.t]}: ${fmt(Math.abs(q.u),'V')}, ${fmt(Math.abs(q.i),'A')}, ${fmt(Math.abs(q.u*q.i),'W')}`;t.append(s);
 btn('Rotate',()=>p.a=(p.a+90)%360);
 if(p.t=='R')[10,47,100,220,470,1000].forEach(r=>btn(r+' Ω',()=>p.r=r));
 if(p.k=='BAT')[1.5,3,9,12].forEach(v=>btn(v+' V',()=>S.V=v));
 if(p.t=='C')btn(p.on?'Switch off':'Switch on',()=>p.on=!p.on);
 if(p.t=='O'||p.t=='N')btn(p.on?'Release':'Press',()=>p.on=!p.on);
 if(p.t=='S')btn(p.on?'Switch off':'Switch on',()=>p.on=!p.on);
 if(p.broken)btn('Replace part',()=>p.broken=false);
 if(p.t!='V')btn('Delete part',()=>{S.p=S.p.filter(x=>x!=p);S.w=S.w.filter(w=>!w.some(k=>k.split(':')[0]==p.id));sel=pick=null});
}
function tapTerm(k){
 if(!pick){pick=k;draw();$('st').textContent='Now tap the second terminal, or tap this one again to cancel.';return}
 if(pick!=k&&!S.w.some(w=>w.includes(k)&&w.includes(pick))){push();S.w.push([pick,k,color])}
 pick=null;draw();
}
let drag=null;
const at=e=>{const r=$('s').getBoundingClientRect();return[(e.clientX-r.left)*360/r.width,(e.clientY-r.top)*440/r.height]};
$('s').onpointerdown=e=>{
 const t=e.target.closest('[data-t]'),p=e.target.closest('[data-p]'),w=e.target.closest('[data-w]');
 if(t)return tapTerm(t.dataset.t);
 if(p){const o=part(p.dataset.p),[x,y]=at(e);drag={o,dx:o.x-x,dy:o.y-y,sx:x,sy:y,moved:false};sel='p'+o.id;$('s').setPointerCapture(e.pointerId)}
 else sel=w?'w'+w.dataset.w:null;
 pick=null;draw()};
$('s').onpointermove=e=>{if(!drag)return;const[x,y]=at(e);if(!drag.moved){if(Math.hypot(x-drag.sx,y-drag.sy)<6)return;push();drag.moved=true}
 drag.o.x=Math.max(56,Math.min(304,x+drag.dx));drag.o.y=Math.max(56,Math.min(384,y+drag.dy));draw()};
$('s').onpointerup=$('s').onpointercancel=()=>drag=null;
$('s').onkeydown=e=>{const t=e.target.closest('[data-t]');if(t&&(e.key=='Enter'||e.key==' ')){e.preventDefault();tapTerm(t.dataset.t)}};
const drawer=$('drawer'),openDrawer=o=>{drawer.classList.toggle('open',o);drawer.inert=!o;$('addBtn').setAttribute('aria-expanded',o)};
function addPart(t){
 if(SUP[t]){push();const p=S.p[0];p.k=t;if(t=='BAT')S.V=9;sel='p0'}
 else{if(S.p.length>=12){$('st').textContent='The bench is full. Delete a part first.';return openDrawer(false)}
  push();const k=S.p.length-1,p={id:S.n++,t,x:100+(k%2)*160,y:60+Math.floor(k/2)%4*75,a:0};if(t=='R')p.r=470;if('SCON'.includes(t))p.on=false;S.p.push(p);sel='p'+p.id}
 pick=null;openDrawer(false);draw()}
for(const[c,list]of Object.entries(CATS)){const h=document.createElement('h2'),r=document.createElement('div');h.textContent=c;r.className='row';
 list.forEach(t=>{const b=document.createElement('button');b.textContent=SUP[t]||NAME[t];b.dataset.add=t;b.onclick=()=>addPart(t);r.append(b)});drawer.firstElementChild.append(h,r)}
$('addBtn').onclick=()=>openDrawer(!drawer.classList.contains('open'));
addEventListener('keydown',e=>{if(e.key=='Escape')openDrawer(false)});
const paint=()=>[...$('colors').children].forEach(b=>{b.classList.toggle('on',b.dataset.c==color);b.setAttribute('aria-pressed',b.dataset.c==color)});
COL.forEach(c=>{const b=document.createElement('button');b.dataset.c=c;b.textContent=c[0].toUpperCase()+c.slice(1)+' wire';b.onclick=()=>{color=c;paint()};$('colors').append(b)});paint();
$('undo').onclick=()=>{if(hist.length){S=JSON.parse(hist.pop());sel=pick=null;draw()}};
$('clear').onclick=()=>{push();S=fresh();sel=pick=null;draw();$('st').textContent='Bench cleared. Tap Undo to bring it back.'};
for(const k of['V','L']){$(k).onpointerdown=$(k).onkeydown=push;$(k).oninput=e=>{S[k]=+e.target.value;draw()}}
$('dir').onclick=e=>{electron=!electron;e.target.textContent=electron?'Electron flow':'Conventional flow'};
const setTheme=t=>{document.documentElement.dataset.theme=t};
let th;try{th=localStorage.getItem('es2-theme')}catch(e){}
setTheme(th||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));
$('theme').onclick=()=>{const t=document.documentElement.dataset.theme=='dark'?'light':'dark';setTheme(t);try{localStorage.setItem('es2-theme',t)}catch(e){}};
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;let last=0,off=0;
requestAnimationFrame(function step(ms){off+=Math.min(50,ms-last)/1000;last=ms;
 if(!still)flows.forEach(f=>{const i=+f.dataset.i,speed=Math.min(140,8+Math.sqrt(Math.abs(i))*120);f.style.strokeDashoffset=S.p[0].k=='AC'?Math.sin(off*6)*speed/6:-((off*speed*Math.sign(i)*(electron?-1:1))%16)});
 if(!still)document.querySelectorAll('.spin').forEach(e=>e.setAttribute('transform',`rotate(${off*360%360})`));
 requestAnimationFrame(step)});
draw();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
