const LV=['Beginner','Intermediate','Expert'],XP=[100,150,200];
let G={name:'',level:0,done:[],now:null};
try{Object.assign(G,JSON.parse(localStorage.getItem('es2-game'))||{})}catch(e){}
const keep=()=>{try{localStorage.setItem('es2-game',JSON.stringify(G))}catch(e){}};
const all=t=>S.p.filter(p=>p.t==t),amps=p=>Math.abs(res.info[p.id].i),volts=p=>res.info[p.id].u;
const lit=()=>all('B').filter(p=>!p.broken&&amps(p)>.08);
/* true when the load stops after this part is changed: proves it really controls it */
function stops(p,key,val,load){const old=p[key];p[key]=val;const r=run(res.info[0].u);p[key]=old;return Math.abs(r.info[load.id].i)<.01}
const M=[
[0,'Light the bulb','Connect the supply to a bulb. 9 V or more works well.',()=>lit().length],
[0,'Add a switch','Make a switch turn the bulb on and off. Test with it on.',()=>lit().some(b=>all('S').some(s=>s.on&&stops(s,'on',false,b)))],
[0,'Protect an LED','Light an LED safely with a resistor in series.',()=>all('D').some(d=>amps(d)>.004&&!d.broken&&all('R').some(r=>stops(r,'out',true,d)))],
[1,'Bulbs in series','Two bulbs share the supply voltage on one path.',()=>lit().length>1&&lit().every(b=>volts(b)<.7*res.info[0].u&&lit().every(o=>o==b||stops(b,'out',true,o)))],
[1,'Bulbs in parallel','Two bulbs, each with the full supply voltage.',()=>lit().filter(b=>volts(b)>.9*res.info[0].u).length>1],
[1,'Fuse protection','Put a fuse in series so it guards the bulb.',()=>lit().some(b=>all('F').some(x=>stops(x,'out',true,b)))],
[2,'Motor starter','Contactor, stop (NC) and start (NO) buttons. The motor must stay on after you release start.',()=>all('O').some(o=>!o.on)&&all('N').length&&all('KM').some(k=>all('M').some(m=>amps(m)>.1&&stops(k,'out',true,m)))],
[2,'Step down voltage','AC source, transformer, and a bulb on the secondary side.',()=>S.p[0].k=='AC'&&lit().some(b=>all('T').some(t=>stops(t,'out',true,b)))],
[2,'Transistor switch','Use a transistor and base resistor to switch a bulb.',()=>lit().some(b=>all('Q').some(q=>stops(q,'out',true,b)))&&all('R').length]];
const xp=()=>G.done.reduce((n,i)=>n+XP[M[i][0]],0),rank=()=>['Apprentice','Technician','Engineer','Master engineer'][Math.min(3,Math.floor(xp()/350))];
const bar=(a,b)=>`<div class="bar" role="progressbar" aria-valuenow="${a}" aria-valuemax="${b}"><i style="width:${a/b*100}%"></i></div>`;
const ic=d=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const NAV=[['home','Home','M3 11l9-8 9 8M5 10v10h14V10'],['missions','Missions','M5 21V4h13l-3 4 3 4H5'],['lab','Lab','M13 2L5 14h6l-1 8 9-13h-6z'],['progress','Progress','M4 20V11M12 20V4M20 20v-6'],['profile','Profile','M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c1-8 15-8 16 0']];
const card=(m,i)=>`<button class="card${G.done.includes(i)?' done':''}" data-m="${i}"><b>${m[1]}</b><small>${G.done.includes(i)?'Completed':XP[m[0]]+' XP'}. ${m[2]}</small></button>`;
const esc=s=>s.replace(/[&<>"]/g,c=>'&#'+c.charCodeAt()+';');
let armed=false;
function page(){
 const v=NAV.some(n=>n[0]==location.hash.slice(1))?location.hash.slice(1):'home';
 document.querySelectorAll('section').forEach(s=>s.classList.toggle('show',s.id==v));
 document.querySelector('nav').innerHTML=NAV.map(n=>`<a href="#${n[0]}"${n[0]==v?' aria-current="page"':''}>${ic(n[2])}${n[1]}</a>`).join('');
 const next=M.findIndex((m,i)=>m[0]==G.level&&!G.done.includes(i));
 $('home').innerHTML=`<div class="hero"><h1>Electric Simulator</h1><p>${esc(G.name||'Welcome, engineer')}. ${rank()}, ${xp()} XP</p>${bar(G.done.length,9)}<p>${G.done.length} of 9 missions complete</p></div><h2>${next<0?LV[G.level]+' level complete':'Your next mission'}</h2>${next<0?'':card(M[next],next)}<a class="card" href="#lab">Open Circuit Laboratory<small>Build and test freely</small></a><h2>Levels</h2>`+LV.map((l,i)=>{const n=G.done.filter(d=>M[d][0]==i).length;return`<a class="card" href="#missions" data-l="${i}"><b>${l}</b><small>${n} of 3 complete</small>${bar(n,3)}</a>`}).join('');
 $('missions').innerHTML=`<h2>Missions</h2><div class="row">${LV.map((l,i)=>`<button data-l="${i}" class="${i==G.level?'on':''}" aria-pressed="${i==G.level}">${l}</button>`).join('')}</div>`+M.map((m,i)=>m[0]==G.level?card(m,i):'').join('');
 $('progress').innerHTML=`<h2>Progress</h2><p>${rank()}, ${xp()} XP</p>`+LV.map((l,i)=>{const n=G.done.filter(d=>M[d][0]==i).length;return`<div class="card">${l}: ${n} of 3${bar(n,3)}</div>`}).join('');
 $('profile').innerHTML=`<h2>Player profile</h2><label>Your name<input type="text" id="name" maxlength="24" value="${esc(G.name)}"></label><div class="row"><button id="theme">Switch light or dark theme</button><button id="reset">${armed?'Tap again to erase progress':'Reset progress'}</button></div>`;
 $('name').oninput=e=>{G.name=e.target.value;keep()};
 $('theme').onclick=()=>{const t=document.documentElement.dataset.theme=='dark'?'light':'dark';setTheme(t);try{localStorage.setItem('es2-theme',t)}catch(e){}};
 $('reset').onclick=()=>{if(armed){G.done=[];G.now=null;keep()}armed=!armed;page();draw()};
}
document.querySelector('main').addEventListener('click',e=>{
 const l=e.target.closest('[data-l]'),m=e.target.closest('[data-m]');
 if(l){G.level=+l.dataset.l;keep();page()}
 if(m){const i=+m.dataset.m;if(G.now!=i){push();stop();S=fresh();sel=pick=null;G.now=i;G.level=M[i][0];keep()}location.hash='lab';draw()}
 if(e.target.id=='leave'){G.now=null;keep();draw()}});
window.afterDraw=()=>{
 const i=G.now,box=$('mission');if(i==null){box.innerHTML='';return}
 let won=G.done.includes(i);
 if(!won&&running&&M[i][3]()){G.done.push(i);won=true;keep();page()}
 box.innerHTML=`<b>${won?'Mission complete: ':''}${M[i][1]}</b><br>${won?'+'+XP[M[i][0]]+' XP earned.':M[i][2]+' Tap Run test to check.'} <button id="leave">Free build</button>`;
};
addEventListener('hashchange',()=>{armed=false;page();scrollTo(0,0)});
page();draw();
