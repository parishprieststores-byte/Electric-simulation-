const $=i=>document.getElementById(i),NAME={V:'Supply',R:'Resistor',B:'Bulb',D:'LED',S:'Switch',F:'Fuse',I:'Diode',M:'Motor',C:'Breaker',O:'Push button (NO)',N:'Push button (NC)',P:'Capacitor',T:'Transformer 2:1',Q:'Transistor (NPN)',K:'Relay 12 V',KM:'Contactor 12 V'},SUP={BAT:'Battery',DC:'DC source',AC:'AC source'},
CATS={'Power supply':['BAT','DC','AC'],'Protection':['F','C'],'Switches and buttons':['S','O','N'],'Loads':['B','D','M'],'Electronics':['R','P','I','Q'],'Relays and transformers':['K','KM','T']},COL=['red','blue','green'],LED=t=>t=='D'||t=='I',KEY='es2-lab';
const fresh=()=>({n:1,V:9,L:1,p:[{id:0,t:'V',x:180,y:490,a:0}],w:[]});
let running=false,report='',color='red',S=fresh(),hist=[],pick=null,sel=null,res,flows=[],electron=false;
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.p&&d.w)S=d}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const push=()=>{hist.push(JSON.stringify(S));if(hist.length>50)hist.shift()};
const part=id=>S.p.find(p=>p.id==id);
const PINS={Q:[[-46,0,'B'],[34,-34,'C'],[34,34,'E']],T:[[-46,-24,'P1'],[-46,24,'P2'],[46,-24,'S1'],[46,24,'S2']],
 K:[[-50,-40,'A1'],[50,-40,'A2'],[-50,40,'COM'],[0,40,'NO'],[50,40,'NC']],
 KM:[[-75,0,'A1'],[75,0,'A2'],[-48,-44,'L1'],[0,-44,'L2'],[48,-44,'L3'],[-48,44,'T1'],[0,44,'T2'],[48,44,'T3']]};
const pins=p=>PINS[p.t]||[[-40,0,''],[40,0,'']];
function term(k){const[id,i]=k.split(':'),p=part(id),[x,y]=pins(p)[i],r=p.a*Math.PI/180,c=Math.cos(r),n=Math.sin(r);return[Math.round(p.x+x*c-y*n),Math.round(p.y+x*n+y*c)]}

/* complex nodal analysis (imaginary parts are zero on DC) */
const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],div=(a,b)=>{const d=b[0]*b[0]+b[1]*b[1];return[(a[0]*b[0]+a[1]*b[1])/d,(a[1]*b[0]-a[0]*b[1])/d]},add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mag=a=>Math.hypot(a[0],a[1]);
function nodal(E){
 const ac=S.p[0].k=='AC',W=314.16,ix={};let N=0;S.p.forEach(p=>pins(p).forEach((_,i)=>ix[p.id+':'+i]=N++));
 const st={};S.p.forEach(p=>st[p.id]=!!p.en);let v,br,flips=0;
 for(;flips<12;flips++){
  const M=[...Array(N)].map((_,r)=>[...Array(N+1)].map((_,c)=>[r==c?1e-9:0,0]));br=[];
  const inc=(r,c,y)=>M[r][c]=add(M[r][c],y);
  const two=(p,i,j,y,src=0)=>{const a=ix[p.id+':'+i],b=ix[p.id+':'+j];inc(a,a,y);inc(b,b,y);inc(a,b,[-y[0],-y[1]]);inc(b,a,[-y[0],-y[1]]);inc(a,N,[src,0]);inc(b,N,[-src,0]);br.push({p,m:i,n:j,a,b,y,src})};
  const R=(p,i,j,r)=>two(p,i,j,[1/r,0]);
  S.w.forEach(w=>{const a=ix[w[0]],b=ix[w[1]];inc(a,a,[1000,0]);inc(b,b,[1000,0]);inc(a,b,[-1000,0]);inc(b,a,[-1000,0])});
  S.p.forEach(p=>{const t=p.t,on=st[p.id];
   if(p.out)return;
   if(t=='V')two(p,0,1,[20,0],E*20);
   else if(t=='R')R(p,0,1,p.r);
   else if(t=='P'){if(ac)two(p,0,1,[0,W*p.c/1e6])}
   else if(t=='K'){R(p,0,1,200);R(p,2,on?3:4,.02)}
   else if(t=='KM'){R(p,0,1,200);if(on)[2,3,4].forEach(i=>R(p,i,i+3,.02))}
   else if(t=='Q'){if(on){two(p,0,2,[.001,0],.0007);R(p,1,2,1)}}
   else if(t=='T'){if(!ac){R(p,0,1,10);R(p,2,3,3)}else{
     const L1=4,L2=1,m=.999*2,d=W*(L1*L2-m*m),port=[[0,1],[2,3]],Y=[[L2,-m],[-m,L1]];
     port.forEach(([i,j],x)=>{port.forEach(([k,l],z)=>{const y=[0,-Y[x][z]/d],n=q=>ix[p.id+':'+q];[[i,k,1],[i,l,-1],[j,k,-1],[j,l,1]].forEach(([r,c,g])=>inc(n(r),n(c),[0,g*y[1]]))});br.push({p,m:i,n:j,a:ix[p.id+':'+i],b:ix[p.id+':'+j],Y:Y[x].map(q=>[0,-q/d]),port})})}}
   else if(LED(t)){if(on&&!p.broken){const[g,f]=t=='D'?[.1,2]:[2,.7];two(p,0,1,[g,0],g*f)}}
   else{const r=p.broken?0:t=='B'?24:t=='M'?40:t=='F'?.05:t=='C'?(p.on?.02:0):t=='N'?(p.on?0:.001):p.on?.001:0;if(r)R(p,0,1,r)}});
  for(let c=0;c<N;c++)for(let r=0;r<N;r++)if(r!=c&&(M[r][c][0]||M[r][c][1])){const f=div(M[r][c],M[c][c]);for(let k=c;k<=N;k++)M[r][k]=sub(M[r][k],mul(f,M[c][k]))}
  v=M.map((r,i)=>div(r[N],r[i]));
  const d=(p,i,j)=>sub(v[ix[p.id+':'+i]],v[ix[p.id+':'+j]]);
  let changed=false;S.p.forEach(p=>{let x;if(LED(p.t))x=d(p,0,1)[0]>(p.t=='D'?2:.7);else if(p.t=='Q')x=d(p,0,2)[0]>.7;else if(p.t=='K'||p.t=='KM')x=mag(d(p,0,1))>=7;else return;if(x!=st[p.id]){st[p.id]=x;changed=true}});
  if(!changed)break}
 br.forEach(e=>{const u=sub(v[e.a],v[e.b]);e.u=mag(u);
  const c=e.Y?e.port.reduce((s,[k,l],z)=>add(s,mul(e.Y[z],sub(v[ix[e.p.id+':'+k]],v[ix[e.p.id+':'+l]]))),[0,0]):sub(mul(e.y,u),[e.src,0]);
  e.i=ac?mag(c):e.p.t=='V'?-c[0]:c[0]});
 return{br,st,chatter:flips>=12,w:S.w.map(w=>mul(sub(v[ix[w[0]]],v[ix[w[1]]]),[1000,0]))}
}
function run(E){
 const a=nodal(E),ac=S.p[0].k=='AC',info={};
 a.br.forEach(e=>{const q=info[e.p.id]||(info[e.p.id]={u:0,i:0});if(e.p.t=='V'){q.u=e.u;q.i=e.i}else{q.u=Math.max(q.u,e.u);q.i=Math.abs(e.i)>Math.abs(q.i)?e.i:q.i}});
 S.p.forEach(p=>info[p.id]=info[p.id]||{u:0,i:0});
 return{br:a.br,st:a.st,chatter:a.chatter,info,w:a.w.map(c=>ac?mag(c):c[0]),I:Math.abs(info[0].i)}
}
function solve(){
 if(!running){res={br:[],st:{},info:Object.fromEntries(S.p.map(p=>[p.id,{u:0,i:0}])),w:S.w.map(()=>0),I:0};report='';
  $('st').textContent='Power is off. Tap one terminal, then another. Then tap Run test.';$('st').className='';return}
 let note='';
 for(let n=0;n<=S.p.length;n++){
  res=run(S.V);
  if(res.I>S.L+1e-6){let lo=0,hi=S.V;for(let k=0;k<25;k++){const m=(lo+hi)/2;run(m).I>S.L?hi=m:lo=m}res=run(lo);res.limited=true}
  const x=S.p.find(p=>{const q=res.info[p.id],i=Math.abs(q.i);return!p.broken&&(p.t=='F'&&i>1||p.t=='C'&&p.on&&i>2||p.t=='D'&&i>.03||p.t=='I'&&i>1||p.t=='B'&&q.u>15||p.t=='M'&&q.u>18)});
  if(!x)break;x.broken=true;note=x.t=='F'?'Fuse blown.':x.t=='C'?'Breaker tripped.':NAME[x.t]+' burnt out: over its rating.'}
 S.p.forEach(p=>p.en=res.st[p.id]);
 const u=res.info[0].u,I=res.I,short=res.limited&&u<.5,bad=note||(res.chatter?'Relay is chattering: its own contact keeps breaking the coil.':short?'Short circuit!':'');
 $('st').textContent=bad||(res.limited?'Current limit reached: output '+u.toFixed(2)+' V.':I>1e-5?'Test running: current is flowing.':'Open circuit: no complete path.');$('st').className=bad?'bad':'';
 const lines=S.p.filter(p=>['B','D','M','K','KM','T','Q'].includes(p.t)).map(p=>{const q=res.info[p.id],ok=!p.broken&&(p.t=='K'||p.t=='KM'||p.t=='Q'?res.st[p.id]:Math.abs(q.i)>.002);return`${NAME[p.t]}: ${p.broken?'burnt':ok?'working':'not working'} (${q.u.toFixed(1)} V)`});
 const free=S.p.reduce((n,p)=>n+pins(p).filter((_,i)=>!S.w.some(w=>w[0]==p.id+':'+i||w[1]==p.id+':'+i)).length,0);
 report=[...lines,free?free+' terminal(s) not connected':'All terminals connected'].join('\n');
}
const fmt=(x,u)=>Math.abs(x)<1&&x?(x*1000).toFixed(Math.abs(x)<.01?1:0)+' m'+u:x.toFixed(2)+' '+u;

/* right-angle route: stub out of each terminal, then across on a shared lane */
function route(w,k){
 const end=t=>{const[x,y]=term(t),p=part(t.split(':')[0]),ox=x-p.x,oy=y-p.y,h=Math.abs(ox)>=Math.abs(oy),dx=h?Math.sign(ox):0,dy=h?0:Math.sign(oy);return[x,y,x+dx*14,y+dy*14]};
 const[x,y,sx,sy]=end(w[0]),[X,Y,tx,ty]=end(w[1]),lane=(Math.abs(sy-ty)<40?Math.max(sy,ty)+44:(sy+ty)/2)+(k%3)*7;
 return`M${x} ${y}L${sx} ${sy}V${lane}H${tx}V${ty}L${X} ${Y}`;
}
/* keep every part inside the bench and centred on a dot (dots are 20 units apart) */
function snap(p){
 const r=p.a*Math.PI/180,c=Math.abs(Math.cos(r)),n=Math.abs(Math.sin(r)),P=pins(p),w=Math.max(31,...P.map(q=>Math.abs(q[0]))),h=Math.max(22,...P.map(q=>Math.abs(q[1])));
 const fit=(v,e,max)=>{const lo=Math.ceil((e+10)/20)*20,hi=Math.floor((max-e-10)/20)*20;return Math.max(lo,Math.min(hi,Math.round(v/20)*20))};
 p.x=fit(p.x,w*c+h*n,360);p.y=fit(p.y,w*n+h*c,560)}
function draw(){S.p.forEach(snap);
 solve();const{info,I}=res,u=info[0].u;
 const bat=S.p[0].k=='BAT';$('V').disabled=bat;
 $('run').textContent=running?'Stop test':'Run test';$('run').classList.toggle('on',running);$('report').textContent=report;
 $('mv').textContent=u.toFixed(2)+' V';$('mi').textContent=fmt(I>1e-5?I:0,'A');$('mr').textContent=I>1e-5?(u/I).toFixed(1)+' Ω':'open';$('mp').textContent=fmt(I>1e-5?u*I:0,'W');
 $('V').value=S.V;$('L').value=S.L;$('ov').textContent=S.V+' V';$('oi').textContent=fmt(S.L,'A');
 let h='<pattern id="g" x="-10" y="-10" width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="1.4" fill="var(--grid)"/></pattern><rect width="360" height="560" fill="url(#g)" pointer-events="none"/>';
 const flow=(d,i)=>Math.abs(i)>1e-4?`<path class="dots" d="${d}" data-i="${i}"/>`:'';
 S.w.forEach((w,k)=>{const d=route(w,k);
  h+=`<g data-w="${k}"><path class="wire ${w[2]||'red'}${sel=='w'+k?' sel':''}" d="${d}"/><path class="hit" d="${d}"/></g>`+flow(d,res.w[k])});
 S.p.forEach(p=>{const q=info[p.id],c=sel=='p'+p.id?' sel':'',big=p.t=='K'||p.t=='KM',hw=p.t=='KM'?62:big?40:31,hh=big||p.t=='T'?30:22;let g=`<rect class="body${c}" x="${-hw}" y="${-hh}" width="${2*hw}" height="${2*hh}" rx="9"/>`+pins(p).map(([x,y,n])=>`<path class="wire" d="M${x} ${y}L${Math.max(-hw,Math.min(hw,x))} ${Math.max(-hh,Math.min(hh,y))}"/><text x="${x*.62}" y="${y*.55+4}">${n}</text>`).join(''),label=NAME[p.t];
  if(p.t=='P'){label=p.c+' µF';g+=`<path class="wire" d="M-22 0H-5M5 0H22M-5-14V14M5-14V14"/>`}
  if(p.t=='T')g+=`<path class="wire" d="M-9-18q10 6 0 12t0 12t0 12M9-18q-10 6 0 12t0 12t0 12"/>`;
  if(big)label+=res.st[p.id]?': pulled in':'';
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
  h+=`<g transform="translate(${p.x} ${p.y})"><g data-p="${p.id}" transform="rotate(${p.a})">${g}</g><text y="${big?58:p.t=='T'||p.t=='Q'?50:36}">${label}</text></g>`});
 res.br.forEach(e=>{const a=term(e.p.id+':'+e.m),b=term(e.p.id+':'+e.n);h+=flow(e.p.t=='V'?`M${b}L${a}`:`M${a}L${b}`,e.p.broken?0:e.i)});
 S.p.forEach(p=>pins(p).forEach((_,i)=>{const k=p.id+':'+i,[x,y]=term(k);h+=`<g data-t="${k}" tabindex="0" role="button" aria-label="${NAME[p.t]} terminal ${pins(p)[i][2]||i+1}"><circle cx="${x}" cy="${y}" r="20" fill="transparent"/><circle class="${pick==k?'pick':'term'}" cx="${x}" cy="${y}" r="8"/></g>`}));
 $('s').innerHTML=h;flows=[...document.querySelectorAll('.dots')];
 tools();save();window.afterDraw?.();
}
function tools(){
 const t=$('tools');t.innerHTML='';
 const btn=(n,f)=>{const b=document.createElement('button');b.textContent=n;b.onclick=()=>{push();f();draw()};t.append(b)};
 if(!sel)return;
 if(sel[0]=='w'){COL.forEach(c=>btn('Make '+c,()=>S.w[+sel.slice(1)][2]=c));btn('Delete wire',()=>{S.w.splice(+sel.slice(1),1);sel=null;stop()});return}
 const p=part(sel.slice(1));if(!p){sel=null;return}const q=res.info[p.id];
 const s=document.createElement('p');s.style.width='100%';s.textContent=`${p.k?SUP[p.k]+(p.k=='AC'?' (RMS)':''):NAME[p.t]}: ${fmt(Math.abs(q.u),'V')}, ${fmt(Math.abs(q.i),'A')}, ${fmt(Math.abs(q.u*q.i),'W')}`;t.append(s);
 btn('Rotate',()=>p.a=(p.a+90)%360);
 if(p.t=='P')[10,100,1000].forEach(c=>btn(c+' µF',()=>p.c=c));
 if(p.t=='R')[10,47,100,220,470,1000].forEach(r=>btn(r+' Ω',()=>p.r=r));
 if(p.k=='BAT')[1.5,3,9,12].forEach(v=>btn(v+' V',()=>S.V=v));
 if(p.t=='C')btn(p.on?'Switch off':'Switch on',()=>p.on=!p.on);
 if(p.t=='O'||p.t=='N')btn(p.on?'Release':'Press',()=>p.on=!p.on);
 if(p.t=='S')btn(p.on?'Switch off':'Switch on',()=>p.on=!p.on);
 if(p.broken)btn('Replace part',()=>p.broken=false);
 if(p.t!='V')btn('Delete part',()=>{S.p=S.p.filter(x=>x!=p);S.w=S.w.filter(w=>!w.some(k=>k.split(':')[0]==p.id));sel=pick=null;stop()});
}
function tapTerm(k){
 if(!pick){pick=k;draw();$('st').textContent='Now tap the second terminal, or tap this one again to cancel.';return}
 if(pick!=k&&!S.w.some(w=>w.includes(k)&&w.includes(pick))){push();S.w.push([pick,k,color]);stop()}
 pick=null;draw();
}
let drag=null;
const at=e=>{const r=$('s').getBoundingClientRect();return[(e.clientX-r.left)*360/r.width,(e.clientY-r.top)*560/r.height]};
$('s').onpointerdown=e=>{
 const t=e.target.closest('[data-t]'),p=e.target.closest('[data-p]'),w=e.target.closest('[data-w]');
 if(t)return tapTerm(t.dataset.t);
 if(p){const o=part(p.dataset.p),[x,y]=at(e);drag={o,dx:o.x-x,dy:o.y-y,sx:x,sy:y,moved:false};sel='p'+o.id;$('s').setPointerCapture(e.pointerId)}
 else sel=w?'w'+w.dataset.w:null;
 pick=null;draw()};
$('s').onpointermove=e=>{if(!drag)return;const[x,y]=at(e);if(!drag.moved){if(Math.hypot(x-drag.sx,y-drag.sy)<6)return;push();drag.moved=true}
 drag.o.x=x+drag.dx;drag.o.y=y+drag.dy;draw()};
$('s').onpointerup=$('s').onpointercancel=()=>drag=null;
$('s').onkeydown=e=>{const t=e.target.closest('[data-t]');if(t&&(e.key=='Enter'||e.key==' ')){e.preventDefault();tapTerm(t.dataset.t)}};
const drawer=$('drawer'),openDrawer=o=>{drawer.classList.toggle('open',o);drawer.inert=!o;$('addBtn').setAttribute('aria-expanded',o);$('addBtn').classList.toggle('on',o);['run','undo','clear'].forEach(i=>$(i).hidden=o)};
function addPart(t){stop();
 if(SUP[t]){push();const p=S.p[0];p.k=t;if(t=='BAT')S.V=9;sel='p0'}
 else{if(S.p.length>=10){$('st').textContent='The bench is full. Delete a part first.';return openDrawer(false)}
  push();const k=S.p.length-1,p={id:S.n++,t,x:100+(k%2)*160,y:70+Math.floor(k/2)%4*105,a:0};if(t=='R')p.r=470;if(t=='P')p.c=100;if('SCON'.includes(t))p.on=false;S.p.push(p);sel='p'+p.id}
 pick=null;openDrawer(false);draw()}
for(const[c,list]of Object.entries(CATS)){const h=document.createElement('h2'),r=document.createElement('div');h.textContent=c;r.className='row';
 list.forEach(t=>{const b=document.createElement('button');b.textContent=SUP[t]||NAME[t];b.dataset.add=t;b.onclick=()=>addPart(t);r.append(b)});drawer.firstElementChild.append(h,r)}
$('addBtn').onclick=()=>openDrawer(!drawer.classList.contains('open'));
addEventListener('keydown',e=>{if(e.key=='Escape')openDrawer(false)});
const paint=()=>[...$('colors').children].forEach(b=>{b.classList.toggle('on',b.dataset.c==color);b.setAttribute('aria-pressed',b.dataset.c==color)});
COL.forEach(c=>{const b=document.createElement('button');b.dataset.c=c;b.textContent=c[0].toUpperCase()+c.slice(1)+' wire';b.onclick=()=>{color=c;paint()};$('colors').append(b)});paint();
const stop=()=>{running=false;S.p.forEach(p=>p.en=false)};
$('run').onclick=()=>{if(running)stop();else running=true;pick=null;draw()};
$('undo').onclick=()=>{stop();if(hist.length){S=JSON.parse(hist.pop());sel=pick=null;draw()}};
$('clear').onclick=()=>{push();stop();S=fresh();sel=pick=null;draw();$('st').textContent='Bench cleared. Tap Undo to bring it back.'};
for(const k of['V','L']){$(k).onpointerdown=$(k).onkeydown=push;$(k).oninput=e=>{S[k]=+e.target.value;draw()}}
$('dir').onclick=e=>{electron=!electron;e.target.textContent=electron?'Electron flow':'Conventional flow'};
const setTheme=t=>{document.documentElement.dataset.theme=t};
let th;try{th=localStorage.getItem('es2-theme')}catch(e){}
setTheme(th||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'));
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;let last=0,off=0;
requestAnimationFrame(function step(ms){off+=Math.min(50,ms-last)/1000;last=ms;
 if(!still)flows.forEach(f=>{const i=+f.dataset.i,speed=Math.min(140,8+Math.sqrt(Math.abs(i))*120);f.style.strokeDashoffset=S.p[0].k=='AC'?Math.sin(off*6)*speed/6:-((off*speed*Math.sign(i)*(electron?-1:1))%16)});
 if(!still)document.querySelectorAll('.spin').forEach(e=>e.setAttribute('transform',`rotate(${off*360%360})`));
 requestAnimationFrame(step)});
draw();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
