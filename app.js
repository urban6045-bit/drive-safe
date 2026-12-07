const $=i=>document.getElementById(i),C={g:'#22c55e',y:'#facc15',r:'#ef4444'},N={g:'Safe driving',y:'Moderate risk',r:'Unsafe driving'},rt=s=>s>=80?'g':s>=60?'y':'r',rad=Math.PI/180;
let T=null,LP=[],trips=[],wl=null;
try{trips=JSON.parse(localStorage.getItem('ds_trips')||'[]')}catch(e){}
const save=()=>{try{localStorage.setItem('ds_trips',JSON.stringify(trips))}catch(e){}};
const toast=m=>{const t=$('toast');t.textContent=m;t.className='show';clearTimeout(toast.h);toast.h=setTimeout(()=>t.className='',4000)};
const fmt=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const fd=d=>d<1000?Math.round(d)+' m':(d/1000).toFixed(1)+' km';
const hav=(a,b)=>6371000*Math.hypot((b.lon-a.lon)*rad*Math.cos(a.lat*rad),(b.lat-a.lat)*rad);
const brg=(a,b)=>{const y=Math.sin((b.lon-a.lon)*rad)*Math.cos(b.lat*rad),x=Math.cos(a.lat*rad)*Math.sin(b.lat*rad)-Math.sin(a.lat*rad)*Math.cos(b.lat*rad)*Math.cos((b.lon-a.lon)*rad);return(Math.atan2(y,x)/rad+360)%360};
const dh=(a,b)=>((b-a+540)%360)-180;

async function startTrip(demo){
  if(T)return;
  if(!demo){
    if(!navigator.geolocation){toast('Location is not available here. Try the simulated drive.');return}
    try{if(window.DeviceMotionEvent&&DeviceMotionEvent.requestPermission)await DeviceMotionEvent.requestPermission()}catch(e){}
  }
  T={start:Date.now(),demo,calMs:demo?10000:30000,evs:[],last:null,dist:0,pts:[],hist:[],ev:{brake:0,accel:0,turn:0,jolt:0,speed:0},cd:{},mot:0,v:0,c:'g'};
  addEventListener('devicemotion',onMot);
  try{wl=await navigator.wakeLock.request('screen')}catch(e){}
  if(demo)T.sim=setInterval(simTick,1000);
  else T.w=navigator.geolocation.watchPosition(p=>fix({lat:p.coords.latitude,lon:p.coords.longitude,v:p.coords.speed,h:p.coords.heading,acc:p.coords.accuracy,t:p.timestamp}),e=>toast('Location problem: '+e.message+'. Allow location access or try the simulated drive.'),{enableHighAccuracy:true,maximumAge:0,timeout:20000});
  T.tick=setInterval(tick,1000);tick();
}
function onMot(e){
  if(!T)return;let m=0;const a=e.acceleration,g=e.accelerationIncludingGravity;
  if(a&&a.x!=null)m=Math.hypot(a.x,a.y,a.z);else if(g&&g.x!=null)m=Math.abs(Math.hypot(g.x,g.y,g.z)-9.81);
  T.mot=Math.max(T.mot,m);
}
function ev(type,val,thr,base,now){
  if(val>thr&&now-(T.cd[type]||0)>4000){T.cd[type]=now;T.ev[type]++;T.evs.push({t:now,p:Math.min(25,base+(val-thr)*5)})}
}
function fix(f){
  const L=T.last;let v=(f.v!=null&&!isNaN(f.v)&&f.v>=0)?f.v:null;
  if(!L){T.last={lat:f.lat,lon:f.lon,t:f.t,v:v||0,h:f.h||0};addPt(f);return}
  if(f.acc>60)return;
  const dt=(f.t-L.t)/1000;if(dt<0.5)return;
  const d=hav(L,f);if(v==null)v=d/dt;
  const h=(f.h!=null&&!isNaN(f.h)&&v>2)?f.h:(d>3?brg(L,f):L.h),now=Date.now();
  if(dt<=6&&v>2.5&&now-T.start>T.calMs){
    const a=(v-L.v)/dt,lat=v>4?Math.abs(dh(L.h,h)*rad/dt)*v:0;
    ev('brake',-a,2.9,10,now);ev('accel',a,2.5,8,now);ev('turn',lat,2.8,9,now);ev('jolt',T.mot,7,4,now);ev('speed',v*0.36,11,3,now);
  }
  T.mot=0;if(d>2)T.dist+=d;
  T.last={lat:f.lat,lon:f.lon,t:f.t,v,h};T.v=v;addPt(f);ui();
}
function addPt(f){
  if(!T.o)T.o={lat:f.lat,lon:f.lon};
  T.pts.push({x:(f.lon-T.o.lon)*111320*Math.cos(T.o.lat*rad),y:(f.lat-T.o.lat)*110540,c:T.c});
}
function scores(now){
  const cl=x=>Math.max(0,Math.min(100,x));let live=100,l5=100,sum=0;
  for(const e of T.evs){sum+=e.p;live-=e.p*Math.max(0,1-(now-e.t)/120000);if(now-e.t<300000)l5-=e.p}
  const sec=Math.max(0,(now-T.start-T.calMs)/1000);
  return{live:cl(live),l5:cl(l5),trip:cl(100-sum*300/Math.max(sec,300))};
}
function tick(){
  const now=Date.now(),S=scores(now),cal=now-T.start<T.calMs;
  T.hist.push(cal?null:S.live);T.c=rt(S.live);
  if(T.demo&&!T.last)return ui();
  ui();
}
function ui(){
  const g=$('gauge'),arc=$('arc'),btn=$('btn'),pill=$('pill');
  if(!T){
    g.style.setProperty('--c','var(--b)');arc.style.strokeDashoffset=528;
    $('sc').textContent='--';$('lab').textContent='Ready to drive';$('spd').textContent=0;$('l5').textContent=$('ta').textContent='--';
    btn.textContent='Start Trip';btn.className='go';pill.textContent='Ready';pill.className='pill';$('demo').style.display='';
    ['brake','accel','turn','jolt'].forEach(k=>$('e_'+k).textContent=0);
  }else{
    const now=Date.now(),el=(now-T.start)/1000,cal=now-T.start<T.calMs,S=scores(now);
    $('demo').style.display='none';btn.textContent='End Trip';btn.className='go stop';
    pill.textContent=T.demo?'Simulated':'Live';pill.className='pill on';
    if(cal){g.style.setProperty('--c','var(--b)');arc.style.strokeDashoffset=528*(1-el*1000/T.calMs);$('sc').textContent='--';$('lab').textContent='Calibrating '+fmt((T.calMs/1000)-el);$('l5').textContent=$('ta').textContent='--'}
    else{const k=rt(S.live);g.style.setProperty('--c','var(--'+k+')');arc.style.strokeDashoffset=528*(1-S.live/100);$('sc').textContent=Math.round(S.live);$('lab').textContent=N[k]+' · '+fmt(el);$('l5').textContent=Math.round(S.l5);$('ta').textContent=Math.round(S.trip)}
    $('spd').textContent=Math.round(T.v*3.6);
    for(const k of['brake','accel','turn','jolt'])$('e_'+k).textContent=T.ev[k];
  }
  drawChart();drawMap();
}
function fit(c,h){const d=devicePixelRatio||1,w=c.clientWidth;c.width=w*d;c.height=h*d;const x=c.getContext('2d');x.scale(d,d);return[x,w]}
function drawChart(){
  const[x,w]=fit($('ch'),90),h=90;
  const css=getComputedStyle(document.documentElement);x.strokeStyle=css.getPropertyValue('--bd');x.setLineDash([3,4]);
  for(const s of[80,60]){const y=h-s/100*h;x.beginPath();x.moveTo(0,y);x.lineTo(w,y);x.stroke()}x.setLineDash([]);
  if(!T)return;
  const H=T.hist.slice(-300),n=60,bw=w/n;
  for(let i=0;i<n;i++){
    const seg=H.slice(Math.max(0,H.length-300)+i*5,Math.max(0,H.length-300)+i*5+5).filter(v=>v!=null);
    if(H.length<300){const off=300-H.length;const a=i*5-off;if(a<0&&a+5<=0)continue;const s2=H.slice(Math.max(0,a),a+5).filter(v=>v!=null);if(!s2.length)continue;const v=s2.reduce((p,q)=>p+q)/s2.length;x.fillStyle=C[rt(v)];x.fillRect(i*bw+1,h-v/100*h,bw-2,v/100*h);continue}
    if(!seg.length)continue;const v=seg.reduce((p,q)=>p+q)/seg.length;x.fillStyle=C[rt(v)];x.fillRect(i*bw+1,h-v/100*h,bw-2,v/100*h);
  }
}
function drawMap(){
  const[x,w]=fit($('map'),240),h=240,R=T?T.pts:LP;
  x.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--bd');x.lineWidth=1;
  for(let i=0;i<w;i+=30){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke()}
  for(let i=0;i<h;i+=30){x.beginPath();x.moveTo(0,i);x.lineTo(w,i);x.stroke()}
  if(R.length<1){x.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--mut');x.font='13px system-ui';x.textAlign='center';x.fillText('Your route appears here once you start driving',w/2,h/2);return}
  const xs=R.map(p=>p.x),ys=R.map(p=>p.y),mx=Math.min(...xs),Mx=Math.max(...xs),my=Math.min(...ys),My=Math.max(...ys);
  const s=Math.min((w-40)/Math.max(150,Mx-mx),(h-40)/Math.max(150,My-my)),ox=(w-(Mx-mx)*s)/2,oy=(h-(My-my)*s)/2;
  const P=p=>[ox+(p.x-mx)*s,h-oy-(p.y-my)*s];
  x.lineWidth=5;x.lineCap='round';x.lineJoin='round';
  for(let i=1;i<R.length;i++){x.strokeStyle=C[R[i].c||'g'];x.beginPath();x.moveTo(...P(R[i-1]));x.lineTo(...P(R[i]));x.stroke()}
  const a=P(R[0]),b=P(R[R.length-1]);
  x.fillStyle='#fff';x.beginPath();x.arc(a[0],a[1],5,0,7);x.fill();
  x.fillStyle='#38bdf8';x.strokeStyle='#fff';x.lineWidth=3;x.beginPath();x.arc(b[0],b[1],7,0,7);x.fill();x.stroke();
}
function endTrip(){
  if(!T)return;const t=T,now=Date.now(),S=scores(now),dur=(now-t.start)/1000;
  clearInterval(t.tick);clearInterval(t.sim);if(t.w!=null)navigator.geolocation.clearWatch(t.w);
  removeEventListener('devicemotion',onMot);try{wl&&wl.release()}catch(e){}
  LP=t.pts;T=null;
  if(dur<15){toast('Trip too short to save.');ui();return}
  const n=trips.reduce((m,r)=>Math.max(m,r.n),0)+1;
  trips.unshift({n,score:Math.round(S.trip),dist:t.dist,dur,ts:t.start,ev:t.ev,demo:t.demo});save();
  ui();hist();toast('Trip '+String(n).padStart(2,'0')+' saved to history');
  $('hist').scrollIntoView({behavior:'smooth'});
}
function hist(){
  $('clr').style.display=trips.length?'':'none';
  $('hist').innerHTML=trips.length?trips.map(t=>{const k=rt(t.score),c=Object.values(t.ev).reduce((a,b)=>a+b,0);
    return`<div class="trip" style="--c:${C[k]}"><div class="badge">${t.score}</div><div class="info"><b>Trip ${String(t.n).padStart(2,'0')}${t.demo?' (simulated)':''}</b><span>${new Date(t.ts).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})}</span><div class="chips">${fd(t.dist)} · ${fmt(t.dur)} · ${c} event${c==1?'':'s'}</div></div><div class="rate">${N[k].split(' ')[0]}</div></div>`}).join(''):'<div class="empty">No trips yet. Press Start Trip and your first scorecard will appear here.</div>';
}
let sim=null;
function simTick(){
  const S=T.s||(T.s={lat:10,lon:76,v:10,tv:14,h:90,tr:0,n:0,ag:false});S.n++;
  if(S.n%12==0){S.tv=4+Math.random()*22;S.ag=Math.random()<.3}
  const m=S.ag?4:1.2;S.v+=Math.max(-m,Math.min(m,S.tv-S.v));
  if(S.n%9==0)S.tr=Math.random()<.2?(Math.random()<.5?-14:14):(Math.random()-.5)*4;
  S.h=(S.h+S.tr+360)%360;
  S.lat+=Math.cos(S.h*rad)*S.v/110540;S.lon+=Math.sin(S.h*rad)*S.v/(111320*Math.cos(S.lat*rad));
  T.mot=Math.random()<.04?8:Math.random()*2;
  fix({lat:S.lat,lon:S.lon,v:S.v,h:S.h,acc:5,t:Date.now()});
}
$('btn').onclick=()=>T?endTrip():startTrip(false);
$('demo').onclick=()=>startTrip(true);
let cf=0;$('clr').onclick=()=>{if(!cf){cf=1;$('clr').textContent='Tap again to clear all trips';setTimeout(()=>{cf=0;$('clr').textContent='Clear history'},3000)}else{trips=[];save();cf=0;$('clr').textContent='Clear history';hist()}};
addEventListener('resize',ui);
hist();ui();
