/* realistic part drawings, centred on 0,0 */
const R=(x,y,w,h,f,r=3,s='#2b333a')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${s}"/>`,
C=(x,y,r,f,s='#2b333a')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}"/>`,
L=(d,s,w=2)=>`<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`,
T=(x,y,t,f='#222',z=8)=>`<text x="${x}" y="${y}" style="fill:${f};font-size:${z}px;font-weight:700">${t}</text>`;
const grad=(id,a,b,c,v)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${v?0:1}" y2="${v?1:0}"><stop stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
const DEFS=`<defs>${grad('white','#cfd5da','#fff','#b9c1c8')}${grad('metal','#6d7880','#e8edf0','#5d666d',1)}${grad('black','#161b20','#46525c','#101418')}${grad('blue','#174a9c','#4d93f0','#12377a',1)}${grad('copper','#8a4a16','#f2a75c','#7a3f10',1)}</defs>`;
/* photo cut-outs: [file, width, height]; AC source has no photo and stays drawn */
const PH={V:['psu',70,66],BAT:['bat',42,70],B:['bulb',52,72],D:['led',24,72],S:['sw',52,66],O:['no',48,68],N:['nc',48,68],M:['mot',68,64],C:['brk',38,70],F:['fuse',60,58],R:['res',66,30],I:['dio',62,54],P:['cap',42,68],Q:['q',34,66],T:['tr',72,66],K:['relay',62,70],KM:['km',84,76]};
function art(p,q,on){
 const key=p.t=='V'?(p.k=='BAT'?'BAT':p.k=='AC'?null:'V'):p.t;
 if(PH[key]){const[n,w,h]=PH[key],live=!p.broken,o=p.t=='B'?q.u/12:p.t=='D'?q.i/.015:0;
  return(live&&o>.02?`<circle cy="-14" r="30" fill="${p.t=='B'?'#ffd23a':'#ff4a3d'}" opacity="${Math.min(.6,o*.6)}"/>`:'')+`<image href="ph-${n}.png" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}"${p.broken?' opacity=".35"':''}/>`+(p.t=='M'&&live&&Math.abs(q.i)>.02?'<path class="spin" d="M-9 0H9M0-9V9" stroke="#ffd04a" stroke-width="3"/>':'')}
 const t=p.t,live=!p.broken,glow=(y,r,f,o)=>`<circle cy="${y}" r="${r}" fill="${f}" opacity="${live?Math.min(.65,o):0}"/>`;
 if(t=='V'){
  if(p.k=='BAT')return R(-28,-20,50,40,'url(#black)',5)+R(-28,-20,16,40,'url(#copper)',5)+R(22,-7,7,14,'url(#metal)',1)+T(-20,4,'+','#fff',12)+T(13,4,'−','#fff',12);
  const ac=p.k=='AC';return R(-30,-28,60,54,'url(#white)',6)+R(-23,-23,46,20,'#0d2a22',2)+T(0,-9,S.V.toFixed(1)+' V','#59f0a8',11)+C(-13,11,8,'url(#black)')+C(13,11,8,'url(#black)')+L('M-13 11V5M13 11l4-4','#fff')+(ac?L('M-6 24q3-6 6 0t6 0','#1c5fc0'):T(0,24,'+  DC  −'))}
 if(t=='B')return R(-22,8,44,18,'url(#white)',7)+R(-11,1,22,10,'url(#metal)')+`<circle cy="-12" r="18" fill="#eef4f7" stroke="#8d9ba5"/>`+glow(-12,26,'#ffd23a',q.u/12)+glow(-12,16,'#fff3a0',q.u/12)+L('M-6 2v-14l3 4 3-6 3 6 3-4V2','#a8763c',1.5)+L('M-10-22q4-5 9-5','#fff',3);
 if(t=='D')return L('M-31 0H31','#98a2a8',3)+glow(-10,24,'#ff4a3d',q.i/.015)+`<path d="M-13 8V-10a13 13 0 0126 0V8z" fill="#e23a32" fill-opacity=".85" stroke="#8d1d18"/>`+R(-15,7,30,7,'#b9241d',2)+L('M-7-10q1-8 8-9','#ffb3ad',3);
 if(t=='R')return L('M-31 0H31','#98a2a8',3)+R(-23,-10,46,20,'#e2c28d',9)+[['-14','#b0302a'],['-5','#6a3fa0'],['4','#7a4a22'],['13','#c8a02c']].map(([x,f])=>R(x,-10,5,20,f,0,'none')).join('');
 if(t=='I')return L('M-31 0H31','#98a2a8',3)+R(-21,-11,42,22,'url(#black)',4)+R(9,-11,6,22,'#d5dbdf',0,'none');
 if(t=='F')return R(-25,-12,50,24,'#e8f6fb',8,'#7d99a6')+R(-27,-13,11,26,'url(#metal)')+R(16,-13,11,26,'url(#metal)')+L(p.broken?'M-16 0H-6M6 2H16':'M-16 0q8-7 16 0t16 0','#555',1.5);
 if(t=='S')return R(-27,-29,54,57,'url(#white)',5)+R(-13,-19,26,37,'#f4f6f7',3,'#98a2a8')+R(-11,p.on?-17:0,22,16,'url(#white)',2,'#7e8990')+C(0,-25,2,'#aab')+C(0,24,2,'#aab')+T(0,p.on?11:-6,p.on?'ON':'OFF');
 if(t=='O'||t=='N'){const f=t=='O'?['#1d8f46','#4fd07c']:['#b3231d','#f4645c'],d=p.on?5:0;return R(-24,-6,48,34,'url(#black)',4)+R(-14,-15+d,28,10,'url(#metal)',2)+`<ellipse cy="${-18+d}" rx="19" ry="10" fill="${f[0]}"/><ellipse cy="${-21+d}" rx="15" ry="7" fill="${f[1]}"/>`+T(0,17,t=='O'?'NO':'NC','#fff',10)}
 if(t=='M')return R(-24,-22,46,44,'url(#blue)',7)+[-15,-8,8,15].map(y=>L(`M-22 ${y}H20`,'#0f2f66')).join('')+R(22,-5,9,10,'url(#metal)',1)+R(-18,22,34,6,'url(#black)',1)+C(0,0,11,'url(#metal)')+`<path class="${Math.abs(q.i)>.02&&live?'spin':''}" d="M-8 0H8M0-8V8" stroke="#222" stroke-width="3"/>`;
 if(t=='C')return R(-21,-30,42,60,'url(#white)')+R(-12,-11,24,23,'#39444d',2)+R(-9,p.on?-10:1,18,10,'url(#blue)',2)+T(0,-19,'C2 MCB')+T(0,23,p.on?'I  ON':'O  OFF');
 if(t=='P')return R(-18,-27,36,54,'url(#black)',8)+R(-18,-27,36,9,'url(#metal)',5)+R(8,-18,7,42,'#d5dbdf',0,'none')+T(-5,4,p.c+'µF','#fff');
 if(t=='Q')return `<path d="M-19 14V-6a19 19 0 0138 0V14z" fill="url(#black)" stroke="#000"/>`+T(0,2,'NPN','#fff',9);
 if(t=='T')return R(-29,-29,58,58,'url(#metal)')+R(-19,-22,38,44,'url(#copper)')+[-14,-7,0,7,14].map(y=>L(`M-18 ${y}H18`,'#6b3408',1)).join('')+R(-3,-29,6,58,'url(#metal)',0);
 if(t=='K')return R(-38,-28,76,56,'#cfe7f2',5,'#5f7d8c')+R(-24,-18,26,36,'url(#copper)')+R(-24,-23,26,6,'url(#black)',1)+L(`M10 18L${on?22:14}-14`,'#8a949b',4)+T(20,22,'12 V RELAY','#12313f',6);
 return R(-60,-30,120,60,'url(#white)')+R(-54,-22,108,44,'url(#black)',4)+R(-31,-13,62,26,'#0b0f13',2)+R(-25,on?-6:-10,14,16,'url(#blue)',2)+R(-7,on?-6:-10,14,16,'url(#blue)',2)+R(11,on?-6:-10,14,16,'url(#blue)',2);
}
