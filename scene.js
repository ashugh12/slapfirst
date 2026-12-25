'use strict';
const cast = [
 {name:'Donald Trump',role:'US President',region:'UNITED STATES',flag:'🇺🇸',short:'USA',skin:'#d99b73',hair:'#e5b750',suit:'#29384c',tie:'#c94236',style:0},
 {name:'Xi Jinping',role:'Chinese President',region:'CHINA',flag:'🇨🇳',short:'CHN',skin:'#dca080',hair:'#292623',suit:'#293344',tie:'#b83c35',style:1},
 {name:'Narendra Modi',role:'Prime Minister of India',region:'INDIA',flag:'🇮🇳',short:'IND',skin:'#c78d66',hair:'#e2dfd5',suit:'#334c5c',tie:'#e6b465',style:2},
 {name:'Vladimir Putin',role:'Russian President',region:'RUSSIA',flag:'🇷🇺',short:'RUS',skin:'#dca27e',hair:'#a48b71',suit:'#293448',tie:'#75475a',style:3},
 {name:'Emmanuel Macron',role:'French President',region:'FRANCE',flag:'🇫🇷',short:'FRA',skin:'#d9a080',hair:'#42352b',suit:'#28374a',tie:'#416592',style:4},
 {name:'Andy Burnham',role:'UK Prime Minister',region:'UNITED KINGDOM',flag:'🇬🇧',short:'GBR',skin:'#d99e7b',hair:'#66584a',suit:'#29374b',tie:'#476b91',style:5},
 {name:'Friedrich Merz',role:'German Chancellor',region:'GERMANY',flag:'🇩🇪',short:'DEU',skin:'#d9a587',hair:'#a29b8e',suit:'#303c4e',tie:'#79546a',style:6}
];
const canvas=document.querySelector('#scene');
let selected=0, sound=true, hitAt=-10000, audioContext, country='';
const $=s=>document.querySelector(s);
const codes='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
const names=new Intl.DisplayNames(['en'],{type:'region'});
let countries=codes.map(code=>({code,name:names.of(code)})).sort((a,b)=>a.name.localeCompare(b.name));
const select=$('#country');
countries.forEach(c=>{const o=document.createElement('option');o.value=c.code;o.textContent=c.name;select.append(o);});
try{country=localStorage.getItem('slapfirst-country')||'';if(!codes.includes(country))country='';select.value=country;}catch{}
select.onchange=()=>{country=select.value;try{localStorage.setItem('slapfirst-country',country)}catch{};update();refreshMetrics();};
function update(){
 const c=cast[selected];
 $('#flag').textContent=c.flag; $('#region').textContent=c.region; $('#name').textContent=c.name; $('#bio').textContent=c.role;
 $('#stageNum').textContent=String(selected+1).padStart(2,'0')+' / 07';
 $('#slap').disabled=!country;
 document.querySelectorAll('.choice').forEach((b,i)=>{b.classList.toggle('active',i===selected);b.setAttribute('aria-pressed',String(i===selected));});
}
let metricRequest=0;
async function refreshMetrics(){
 const request=++metricRequest, leader=cast[selected].short;
 $('#sameCount').textContent='…';$('#otherCount').textContent='…';
 try{const res=await SlapData.request('/api/metrics?leader='+leader);if(!res.ok)throw Error();const data=await res.json();if(request!==metricRequest)return;
 $('#sameCount').textContent=data.same.toLocaleString();$('#otherCount').textContent=data.other.toLocaleString();$('#metricStatus').textContent=(SlapData.shared?'Global counts for ':'This browser’s counts for ')+cast[selected].name;
 }catch{if(request!==metricRequest)return;$('#sameCount').textContent='—';$('#otherCount').textContent='—';$('#metricStatus').textContent='Shared counts unavailable. Start server.py.';}
}
cast.forEach((c,i)=>{let b=document.createElement('button');b.className='choice';b.innerHTML=c.flag+'<small>'+c.short+'</small>';b.title=c.name;b.setAttribute('aria-label','Select '+c.name);b.onclick=()=>{selected=i;hitAt=-10000;update();refreshMetrics()};$('#choices').append(b)});
function thump(){
 if(!sound)return;
 try{audioContext ||= new (window.AudioContext||window.webkitAudioContext)(); if(audioContext.state==='suspended')audioContext.resume();
 const t=audioContext.currentTime, osc=audioContext.createOscillator(), gain=audioContext.createGain();
 osc.type='triangle';osc.frequency.setValueAtTime(210,t);osc.frequency.exponentialRampToValueAtTime(52,t+.13);
 gain.gain.setValueAtTime(.19,t);gain.gain.exponentialRampToValueAtTime(.001,t+.17);osc.connect(gain);gain.connect(audioContext.destination);osc.start(t);osc.stop(t+.18);
 }catch{}
}
async function slap(){
 if(!country){select.focus();$('#metricStatus').textContent='Select your country to record a slap.';return;}
 const leader=cast[selected].short, reportedCountry=country;
 hitAt=performance.now();globalThis.SlapMilestones?.hit(leader,sound);thump();const p=$('#impact');p.textContent=['POW!','WHAP!','BAP!'][Math.floor(hitAt)%3];p.classList.remove('hit');void p.offsetWidth;p.classList.add('hit');
 try{const res=await SlapData.request('/api/slap',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({leader,country:reportedCountry})});if(!res.ok)throw Error();await refreshMetrics();}
 catch{$('#metricStatus').textContent='Could not save this slap. Check the server connection.';}
}
$('#slap').onclick=slap;canvas.onclick=slap;
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!$('#modal').open&&!['BUTTON','A'].includes(document.activeElement.tagName)){e.preventDefault();if(!e.repeat)slap();}});
$('#sound').onclick=()=>{sound=!sound;if(!sound)globalThis.SlapMilestones?.stop();$('#sound').setAttribute('aria-pressed',String(sound));$('#sound').innerHTML=sound?'◖)) <span>Sound on</span>':'◖× <span>Sound off</span>';};
function modal(title,html){$('#modalTitle').textContent=title;$('#modalBody').innerHTML=html;$('#modal').showModal();}
$('#scoresNav').onclick=async()=>{
 try{const res=await SlapData.request('/api/leaderboard');if(!res.ok)throw Error();const rows=await res.json();
 modal(SlapData.shared?'Global leaderboard':'Local leaderboard','<p>Self-reported country counts.</p>'+rows.map(r=>'<div class="score-row"><b>'+cast.find(c=>c.short===r.leader).name+'</b><span>'+r.total.toLocaleString()+'</span></div>').join(''));
 }catch{modal('Leaderboard','<p>Shared counts are currently unavailable.</p>');}
};
$('#aboutNav').onclick=()=>modal('About SlapFirst','<p>Political satire featuring stylized polygon caricatures of seven world leaders.</p><p>Select your country and a leader. Each virtual slap is counted as same-country or other-country based on your self-reported country.</p>');
$('#close').onclick=()=>$('#modal').close();$('#modal').onclick=e=>{if(e.target===$('#modal'))$('#modal').close()};
update();refreshMetrics();
// Flat-shaded polygon meshes, projected in software for a dependency-free arena.
let faces=[];
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function tri(a,b,c,col){faces.push({p:[a,b,c],col});}
function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col);}
function ell(cx,cy,cz,rx,ry,rz,col,n=12,m=7){
 const pt=(j,i)=>{let v=-Math.PI/2+Math.PI*j/m,u=2*Math.PI*i/n;return [cx+rx*Math.cos(v)*Math.sin(u),cy+ry*Math.sin(v),cz+rz*Math.cos(v)*Math.cos(u)];};
 for(let j=0;j<m;j++)for(let i=0;i<n;i++)quad(pt(j,i),pt(j,i+1),pt(j+1,i+1),pt(j+1,i),col);
}
function poly(points,col){for(let i=1;i<points.length-1;i++)tri(points[0],points[i],points[i+1],col);}
function head(c){
 const start=faces.length;
 // Jacket, neck, shirt and lapels
 ell(0,1.65,-.15,1.55,.85,.72,c.suit,14,5);
 ell(0,.88,-.05,.36,.48,.37,c.skin,10,4);
 poly([[-.46,.94,.38],[.46,.94,.38],[.28,1.91,.55],[-.25,1.91,.55]],'#eee7d4');
 poly([[-.14,1.02,.49],[.14,1.02,.49],[.09,1.23,.58],[-.09,1.23,.58]],c.tie);
 poly([[-.09,1.22,.58],[.09,1.22,.58],[.17,1.78,.63],[0,1.96,.62],[-.16,1.78,.63]],c.tie);
 poly([[-.48,.93,.36],[-.86,1.13,.45],[-.62,1.38,.56],[-.74,1.48,.57],[-.24,1.93,.6]],'#46556a');
 poly([[.48,.93,.36],[.86,1.13,.45],[.62,1.38,.56],[.74,1.48,.57],[.24,1.93,.6]],'#46556a');
 // Contoured rings form the angular face.
 const rings=[[-1.52,.29,.36],[-1.39,.59,.53],[-1.12,.73,.64],[-.79,.77,.66],[-.43,.78,.67],[-.08,.74,.63],[.25,.66,.59],[.55,.53,.49],[.73,.31,.34],[.78,.08,.12]];
 const point=(j,i)=>{let [y,w,d]=rings[j],a=2*Math.PI*i/16;let x=w*Math.sin(a),z=d*Math.cos(a);if(z>0)z+=.05*Math.cos(a);return [x,y,z];};
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<16;i++)quad(point(j,i),point(j,i+1),point(j+1,i+1),point(j+1,i),c.skin);
 ell(-.77,-.32,0,.16,.27,.19,c.skin,8,4);ell(.77,-.32,0,.16,.27,.19,c.skin,8,4);
 // Eyes, brows and cheek planes
 for(const s of [-1,1]){
  ell(s*.32,-.47,.62,.22,.095,.085,'#e7d9bd',8,4);
  ell(s*.31,-.47,.699,.075,.08,.035,'#33312b',8,4);
  poly([[s*.10,-.63,.69],[s*.46,-.72,.62],[s*.59,-.63,.54],[s*.19,-.55,.71]],c.hair);
  poly([[s*.17,-.25,.69],[s*.59,-.31,.56],[s*.55,-.07,.58]],c.skin);
 }
 const tip=[0,-.12,.98],bridge=[0,-.59,.72],l=[-.18,-.15,.69],r=[.18,-.15,.69];
 tri(bridge,l,tip,c.skin);tri(bridge,tip,r,c.skin);tri(l,[0,-.03,.77],tip,c.skin);tri(tip,[0,-.03,.77],r,c.skin);
 poly([[-.28,.22,.60],[0,.17,.68],[.27,.21,.60],[.12,.27,.65],[-.13,.27,.65]],'#713e36');
 poly([[-.17,.29,.62],[.17,.29,.62],[0,.37,.59]],'#bb775e');
 // Sculpted hair cap with an asymmetric hairline.
 const hairpt=(j,i)=>{let a=2*Math.PI*i/16,t=j/4;let front=Math.max(0,Math.cos(a));let base=-.64-.43*front+(c.style===0?.12*Math.sin(a*3):0);let rad=Math.cos(t*Math.PI/2);return [(.79*rad)*Math.sin(a)+(c.style===0?-.13*t:0),base*(1-t)+(-1.65)*t-.08*Math.sin(t*Math.PI),(.70*rad)*Math.cos(a)-.025];};
 if(c.style!==3 && c.style!==6) for(let j=0;j<4;j++)for(let i=0;i<16;i++)quad(hairpt(j,i),hairpt(j,i+1),hairpt(j+1,i+1),hairpt(j+1,i),c.hair);
 if(c.style===3 || c.style===6) for(const side of [-1,1]){
   ell(side*.65,-.84,-.12,.12,.35,.43,c.hair,8,4);
 }
 if(c.style===2){
   // White beard and moustache, built from flat triangular planes.
   poly([[-.62,.00,.52],[-.42,.38,.58],[-.23,.69,.53],[0,.81,.52],[.24,.69,.53],[.43,.38,.58],[.62,0,.52],[.29,.20,.65],[0,.31,.69],[-.29,.20,.65]],'#dedbd0');
   ell(0,.13,.69,.30,.065,.075,'#e9e5d9',10,4);
 }
 if(c.style===1 || c.style===4 || c.style===5){
   ell(-.12,-1.31,.33,.50,.20,.34,c.hair,10,4);
 }
 if(c.style===0){ell(-.17,-1.27,.37,.56,.24,.38,c.hair,10,4);}
 if(c.style===1){ell(.07,-1.25,.32,.58,.23,.39,c.hair,10,4);}
 if(c.style===6){ // angular spectacles
 for(const s of [-1,1]){
 const x=s*.32,z=.727;
 const a=[x-.23,-.59,z-.035],b=[x+.23,-.59,z-.035],d=[x-.23,-.35,z-.035],e=[x+.23,-.35,z-.035];
 quad(a,b,[b[0],-.55,z],[a[0],-.55,z],'#343739');quad(d,e,[e[0],-.39,z],[d[0],-.39,z],'#343739');
 quad(a,d,[d[0]+.035,d[1],z],[a[0]+.035,a[1],z],'#343739');quad(b,e,[e[0]-.035,e[1],z],[b[0]-.035,b[1],z],'#343739');
 }quad([-.1,-.53,.73],[.1,-.53,.73],[.1,-.49,.73],[-.1,-.49,.73],'#343739');
 }
 // Individual proportions for each caricature, blended into the neck.
 const proportions=[
  [1.10,.95,1.12], [1.08,.96,.94], [.93,1.06,1.03],
  [.91,1.01,1.05], [.96,1.03,.97], [.98,1.02,1.00], [.90,1.08,1.02]
 ][c.style];
 for(let i=start;i<faces.length;i++)faces[i].p=faces[i].p.map(([x,y,z])=>{
   const weight=Math.max(0,Math.min(1,(1.12-y)/.35));
   return [x*(1+(proportions[0]-1)*weight),y*(1+(proportions[1]-1)*weight),z*(1+(proportions[2]-1)*weight)];
 });
}
globalThis.SlapArena = {
 canvas, cast,
 get selected(){return selected;},
 get hitAt(){return hitAt;},
 startCanvasFallback
};
function startCanvasFallback(){
 const ctx=canvas.getContext('2d');
function rotate(p,ax,ay,az){let [x,y,z]=p;let a=y*Math.cos(ax)-z*Math.sin(ax),b=y*Math.sin(ax)+z*Math.cos(ax);y=a;z=b;a=x*Math.cos(ay)+z*Math.sin(ay);b=-x*Math.sin(ay)+z*Math.cos(ay);x=a;z=b;return [x*Math.cos(az)-y*Math.sin(az),x*Math.sin(az)+y*Math.cos(az),z];}
function frame(t){
 const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=rect.width,h=rect.height;
 if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 let age=t-hitAt, kick=age<700?Math.sin(age*.032)*Math.exp(-age/220):0;
 let ax=-.025+kick*.35,ay=.10*Math.sin(t*.00065)+kick*1.05,az=kick*.27;
 if(globalThis.SLAP_MESHES) faces=globalThis.SLAP_MESHES[selected].faces; else {faces=[];head(cast[selected]);}
 let scale=Math.min(h/4.25,w/3.5),cx=w*.5,cy=h*.48;
 // soft ground shadow
 ctx.fillStyle='#713d2d35';ctx.beginPath();ctx.ellipse(cx,h*.91,scale*1.22,scale*.13,0,0,Math.PI*2);ctx.fill();
 let projected=faces.map(f=>{let p=f.p.map(v=>rotate(v,ax,ay,az));let [a,b,c]=p;let u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];let len=Math.hypot(...n)||1;n=n.map(q=>q/len);if(n[2]<0)n=n.map(q=>-q);
 let light=Math.max(.48,Math.min(1.22,.67+ .42*(n[0]*-.45+n[1]*-.6+n[2]*.65)));
 let col=rgb(f.col).map(q=>Math.min(255,Math.round(q*light)));return {p,z:p.reduce((s,q)=>s+q[2],0)/3,col};}).sort((a,b)=>a.z-b.z);
 for(const f of projected){ctx.beginPath();f.p.forEach(([x,y,z],i)=>{let k=4.8/(4.8-z*.32);let X=cx+x*scale*k,Y=cy+y*scale*k;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)});ctx.closePath();ctx.fillStyle='rgb('+f.col.join(',')+')';ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.65;ctx.stroke();}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

}
