import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {buildAirport} from './geo/airport.js';import {TaxiGraph} from './geo/graph.js';
import {World,toWorld,NM} from './sim/world.js';import {Weather} from './sim/weather.js';
import {attachAI} from './atc/ai.js';import {Radio,CH} from './atc/comms.js';
import {buildMap,buildLights,makeAircraft} from './render/scene.js';import {buildCab,CAB} from './render/cab.js';import {Sky} from './render/sky.js';
import {AirRadar,GroundRadar} from './ui/radar.js';import {advice,can,onFreq,STATE,ASK} from './ui/advice.js';
import {Tutorial} from './tutorial/tutorial.js';import {fl,AL,TYPES} from './data/traffic.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const cfg=await (await fetch('config/klax.json')).json(),F=cfg.freqs;
const INFO={LC:'You clear arrivals to land, line up and clear departures, approve runway crossings, runway inspections and emergency returns. You hear only Tower 133.900.',GC:'You approve pushbacks, give taxi routes, hold and release aircraft, coordinate crossings and send departures to Tower. You hear only Ground 121.650.',APP:'You vector and descend arrivals, clear the ILS and hand to Tower; you climb and turn departures and hand them to Center. You hear only SoCal 124.900 and 124.300.'};
$('#role').onchange=()=>{$('#roleinfo').textContent=INFO[$('#role').value];$('#cxrow').style.display=$('#role').value=='APP'?'none':'flex'};$('#role').onchange();
async function loadAirport(){try{const r=await fetch('data/klax.json');if(r.ok){const j=await r.json();if(j.ends)return j}}catch(e){}
  $('#status').textContent='No prebuilt data/klax.json found: decoding live OpenFreeMap tiles (slower)…';
  const {loadLive}=await import('./data/live.js');const ap=buildAirport(await loadLive(cfg.center[0],cfg.center[1]),cfg);
  if(!ap.ends[cfg.arr]||!ap.ends[cfg.dep])throw new Error('Runways '+cfg.arr+' / '+cfg.dep+' not found in map data (found: '+Object.keys(ap.ends).join(', ')+').');
  if(!ap.gates.length)throw new Error('No gates found in map data.');return ap}
const apP=loadAirport();apP.catch(e=>{$('#err').textContent='Could not load LAX: '+e.message});
const mode=await new Promise(res=>{$('#goTut').onclick=()=>res('tut');$('#goFree').onclick=()=>res('free');$('#goLoad').onclick=()=>{$('#fi').click();$('#fi').addEventListener('change',()=>res('load'),{once:true})}});
$('#status').textContent='Loading LAX…';const ap=await apP,role=$('#role').value;
const graph=new TaxiGraph(ap.taxi,ap.rwys),world=new World(ap,graph,cfg,+$('#dif').value,new Weather($('#wxp').value,+$('#hr').value),role,mode=='tut'||role=='APP'?'N':$('#cxs').value),X=world.cxs[world.pc],ownCh={LC:[X.chT],GC:[X.chG],APP:['APP','DEP']}[role],radio=new Radio(F,ownCh);attachAI(world);world.onMsg=m=>radio.push(m);
const OWN={[role]:ownCh},XF=X.cfg.freqs,CXN=world.pc=='N'?'North':'South';
try{Object.assign(radio.set,JSON.parse(localStorage.getItem('laxAudio')||'{}'))}catch(e){}
$('#menu').remove();$('#app').hidden=false;
// ---------- role definitions: footer buttons ----------
const B=(k,t,hk)=>[k,t,hk];const ROLE={
  LC:{name:'Local Control '+CXN,freq:XF.twr.toFixed(3),groups:[['Arrivals',[B('C','Cleared to land'),B('G','Go around')]],['Departures',[B('L','Line up & wait'),B('T','Cleared for takeoff'),B('Z','Abort takeoff'),B('S','Contact SoCal','F')]],['Runway',[B('X','Cross runway'),B('H','Contact Ground'),B('K','Approve inspection'),B('M','Emergency return')]]]},
  GC:{name:'Ground Control '+CXN,freq:XF.gnd.toFixed(3),groups:[['Departures',[B('P','Approve pushback'),B('W','Contact Tower','Q')]],['Taxi',[B('Y','Taxi (route)'),B('D','Hold position','F'),B('R','Continue')]],['Runways',[B('X','Cross (Tower OK)')]]],extra:'<label><input type="checkbox" id="alt"> Alternate route</label>'},
  APP:{name:'SoCal TRACON',freq:'124.900 / 124.300',groups:[['Instruction',[B('V','Turn to heading'),B('A','Climb / descend'),B('E','Speed')]],['Arrivals',[B('I','Cleared ILS'),B('T','Contact Tower')]],['Departures',[B('O','Contact Center')]],['Emergency',[B('M','Emergency return')]]],extra:'<label>Hdg <input type="number" id="inV" min="0" max="360" value="260"></label><label>Alt <input type="number" id="inA" step="100" value="5000"></label><label>Spd <input type="number" id="inE" step="10" value="200"></label>'}}[role];
$('#rolepill').innerHTML=`${ROLE.name} · <b>${ROLE.freq}</b>`;
$('#cmd').innerHTML=ROLE.groups.map(([n,bs])=>`<div class="grpc"><span>${n}</span>${bs.map(([k,t,hk])=>`<button data-k="${k}" data-hl="${k}">${t}<kbd>${hk||k}</kbd></button>`).join('')}</div>`).join('')+(ROLE.extra?`<div class="grpc">${ROLE.extra}</div>`:'');
// ---------- 3D scene ----------
const R=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'high-performance'});R.setPixelRatio(Math.min(devicePixelRatio,1.5));
const S=new THREE.Scene(),sky=new Sky(S),cam=new THREE.PerspectiveCamera(42,1,.5,40000);
S.add(buildMap(ap,graph));const lights=buildLights(ap);S.add(lights);
// Tower: centrally located between the north and south complexes (inner runways 24L and 25R)
const mid=id=>{const e=ap.ends[id];return e?[e.T[0]+e.dir[0]*e.len*.5,e.T[1]+e.dir[1]*e.len*.5]:null},mN=mid(world.cxs.N.cfg.dep),mS=world.cxs.S?mid(world.cxs.S.cfg.dep):null,
  tp=mN?(mS?[(mN[0]+mS[0])/2,(mN[1]+mS[1])/2]:toWorld(world.cxs.N.fd,world.cxs.N.fd.len*.5,cfg.holdSide*700)):[0,0];
// live in-tower screens: offscreen canvases drawn by the same radar code as the HUD
const mkC=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},cAir=mkC(1024,768),cGnd=mkC(1024,768),cSt=mkC(1024,768);
const scrAir=new AirRadar(cAir,world,()=>{}),scrGnd=new GroundRadar(cGnd,world,()=>{});scrAir.fixed=scrGnd.fixed=true;scrAir.rng=25;
const T3=c=>{const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t},tex={air:T3(cAir),gnd:T3(cGnd),status:T3(cSt)};
const cab=buildCab(tex);cab.position.set(tp[0],cfg.tower.height,tp[1]);{const d=X.fa.d;cab.rotation.y=Math.atan2(d[1],-d[0])}S.add(cab);
const walk=[0,0],held=new Set();let eyeY=cfg.tower.height+CAB.eye;let yaw=Math.atan2(-X.fa.d[0],-X.fa.d[1]),pitch=-.05,free=false;const orbit=new OrbitControls(cam,R.domElement);orbit.enabled=false;
function drawStatus(){const g=cSt.getContext('2d'),w=world,x=w.wx.wind;g.fillStyle='#050d14';g.fillRect(0,0,1024,768);g.fillStyle='#2fe38a';g.font='bold 44px monospace';g.fillText('LAX TOWER STATUS',30,60);g.font='34px monospace';g.fillStyle='#d7e2ea';
  const L=[`TIME   ${w.clock()} local`,`WIND   ${String(x.dir).padStart(3,'0')} / ${x.spd}${x.gust?' G'+(x.spd+x.gust):''} KT`,`VIS    ${w.wx.vis<1?'1/2':w.wx.vis} SM   ${wxName[w.wx.preset].toUpperCase()}`,`ATIS   ${String.fromCharCode(65+Math.floor(w.t/600)%26)}  133.800 / 135.650`];
  L.forEach((t,i)=>g.fillText(t,30,120+i*46));g.fillStyle='#8fb4cf';g.font='bold 30px monospace';g.fillText('RUNWAYS',30,350);g.font='32px monospace';let y=392;
  for(const r of w.ap.rwys){const v=w.veh.find(v=>v.r===r&&v.st!='REQ'),busy=w.busy(r,{k:'D'}),st=v?'INSPECTION':busy?'OCCUPIED':'OPEN';g.fillStyle=v?'#ffd400':busy?'#ff6b5e':'#5fe39b';g.fillText(`${r.ids.join('/')}  ${st}`,30,y);y+=40}
  g.fillStyle=w.emg?'#ff6b5e':'#5fe39b';g.font='bold 34px monospace';g.fillText(w.emg?'EMERGENCY: '+fl(w.emg):'NO EMERGENCY',30,y+30);g.fillStyle='#d7e2ea';g.font='30px monospace';
  g.fillText(`NORTH  ${w.tot.N.land} LANDED  ${w.tot.N.ho} DEPARTED`,30,y+80);g.fillText(`SOUTH  ${w.tot.S.land} LANDED  ${w.tot.S.ho} DEPARTED`,30,y+120);tex.status.needsUpdate=true}
const resize=()=>{R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};resize();addEventListener('resize',resize);
const meshes=new Map(),vmeshes=new Map(),env={w:world,radio,flags:{},sel:null};let sel=null,paused=false,speed=2;
const select=a=>{sel=a;env.sel=a;if(a&&a.tgt&&role=='APP'){$('#inV').value=Math.round(a.tgt.hd);$('#inA').value=Math.round(a.tgt.alt*3.281/100)*100;$('#inE').value=Math.round(a.tgt.spd)}};
let dr=null;const cv=$('#c');cv.addEventListener('pointerdown',e=>{dr={x:e.clientX,y:e.clientY,m:0};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!dr)return;const dx=e.clientX-dr.x,dy=e.clientY-dr.y;dr.x=e.clientX;dr.y=e.clientY;dr.m+=Math.abs(dx)+Math.abs(dy);if(!free){const f=cam.fov/42;yaw+=dx*.0035*f;pitch=Math.max(-.9,Math.min(.7,pitch+dy*.0035*f));if(dr.m>12)env.flags.looked=1}});
cv.addEventListener('pointerup',e=>{if(dr&&dr.m<6){const v=new THREE.Vector3();let b=null,m=42;for(const a of world.ac){v.set(a.p[0],a.y+3,a.p[1]).project(cam);if(v.z>1)continue;const x=(v.x+1)/2*innerWidth,y=(1-v.y)/2*innerHeight,d=Math.hypot(x-e.clientX,y-e.clientY);if(d<m){m=d;b=a}}select(b)}dr=null});
cv.addEventListener('wheel',e=>{e.preventDefault();if(!free){cam.fov=Math.max(4,Math.min(70,cam.fov*(e.deltaY>0?1.12:.89)));cam.updateProjectionMatrix();env.flags.looked=env.flags.looked||0}},{passive:false});
// view button: free cam (3D roles) / radar<->tower (TRACON)
let big=null;if(role=='APP'){big=new AirRadar($('#rBig'),world,select);big.rng=40;$('#rBig').style.display='block';$('#hint3d').style.display='none';$('#cam').textContent='Tower view'}
$('#cam').onclick=()=>{if(role=='APP'){const on=$('#rBig').style.display!='none';$('#rBig').style.display=on?'none':'block';$('#cam').textContent=on?'Radar view':'Tower view';return}
  free=!free;orbit.enabled=free;$('#cam').textContent=free?'Tower cab':'Free cam';$('#cam').classList.toggle('on',free);if(free){cam.position.set(tp[0]+500,300,tp[1]+500);orbit.target.set(tp[0],0,tp[1])}};
// ---------- radars ----------
const air=new AirRadar($('#rAir'),world,select),gnd=new GroundRadar($('#rGnd'),world,select);let tab=role=='GC'?'ground':'air';
const setTab=t=>{tab=t;env.flags.tab=t;$('#rAir').hidden=t!='air';$('#rGnd').hidden=t!='ground';$('#tab-air').classList.toggle('on',t=='air');$('#tab-ground').classList.toggle('on',t=='ground');$('#rng').hidden=t!='air'};setTab(tab);
$('#tab-air').onclick=()=>setTab('air');$('#tab-ground').onclick=()=>setTab('ground');$('#rng').onchange=e=>air.rng=+e.target.value;
// ---------- radio: only tuned channels are heard or logged ----------
let view=OWN[role][0];const keys=Object.keys(CH),unread=new Set(),FQ=k=>F[CH[k].k].toFixed(3);
function chips(){$('#chips').innerHTML=keys.map(k=>{const own=OWN[role].includes(k),t=radio.mon.has(k);return `<div class="chip ${view==k?'on':''} ${t?'tuned':''} ${unread.has(k)?'un':''}" data-v="${k}"><span class="dot"></span><b>${CH[k].n}${own?' ★':''}</b><span class="f">${FQ(k)}</span>${own?'':`<button class="spk" data-m="${k}" title="${t?'Stop listening':'Tune in to listen'}">${t?'🔊':'🔇'}</button>`}</div>`}).join('')}
const line=m=>`<div class="${m.who}"><span class="tag">${m.clock} ${m.who=='ctl'?'▸':''}</span> ${m.disp}</div>`;
function relog(){const t=radio.mon.has(view);$('#log').innerHTML=t?radio.logs[view].map(line).join(''):'<div class="mu">Not tuned. Click the speaker icon on this frequency to listen. You cannot hear what you are not tuned to.</div>';$('#log').scrollTop=1e9}
$('#chips').onclick=e=>{const m=e.target.dataset.m;if(m){radio.tune(m,!radio.mon.has(m));chips();relog();return}const c=e.target.closest('.chip');if(c){view=c.dataset.v;unread.delete(view);chips();relog()}};
radio.sub=m=>{m.clock=world.clock();if(view==m.ch){const l=$('#log'),stick=l.scrollTop+l.clientHeight>=l.scrollHeight-30;l.insertAdjacentHTML('beforeend',line(m));while(l.children.length>80)l.firstChild.remove();if(stick)l.scrollTop=1e9}else{unread.add(m.ch);chips()}};chips();relog();
// ---------- panels ----------
const wxName={clear:'Clear',overcast:'Overcast',rain:'Rain',fog:'Fog'};let last={};const setHTML=(k,el,h)=>{if(last[k]!==h){last[k]=h;el.innerHTML=h}};
const argFor=k=>k=='V'||k=='A'||k=='E'?+$('#in'+k).value:undefined;
const issue=k=>{if(role=='LC')world.cmd(k,sel);else if(role=='GC')world.gcmd(k,sel,{alt:$('#alt')&&$('#alt').checked});else world.acmd(k,sel,argFor(k))};
function ui(){const w=world,x=w.wx.wind;$('#sc').textContent=w.score;$('#clk').textContent=w.clock()+' local';$('#wx').textContent=`Wind ${String(x.dir).padStart(3,'0')}°/${x.spd}${x.gust?'G'+(x.spd+x.gust):''} kt · Vis ${w.wx.vis<1?'½':w.wx.vis} sm · ${wxName[w.wx.preset]}`;
  const ad=advice(w);$('#nextTxt').textContent=ad.text;$('#next').onclick=()=>ad.a&&select(ad.a);
  const mine=a=>onFreq(a,role,world.pc),rows=[...w.ac].sort((p,q)=>(mine(q)?1:0)-(mine(p)?1:0)||(p.k=='A'&&q.k=='A'?q.s-p.s:0));let h='',g=null;
  for(const v of w.veh){h+=`<div class="grp">Airport operations</div><div class="s"><b>OPS 1</b> <span class="badge">${v.st=='REQ'?'Requests inspection':v.st=='INSP'?'On runway':'Clear'}</span></div>`}
  let others=0;for(const a of rows){const o=mine(a);if(!o&&++others>9)continue;const gg=o?'Under your control':'Other controllers';if(gg!=g){h+=`<div class="grp">${gg}</div>`;g=gg}
    h+=`<div class="s ${a===sel?'sel':''} ${o?'':'off'} ${a.emg?'em':''}" data-id="${a.id}"><div><b>${fl(a)}</b> <span class="mu">${a.type}</span><span class="badge ${a.emg?'bad':o?'you':''}">${a.emg?'EMERGENCY':(STATE[a.st]||a.st)}</span>${a.k=='A'&&a.s<0&&a.y>0&&a.st!='ENR'?` <span class="mu">${(-a.s/NM).toFixed(1)} nm</span>`:''}</div>${ASK(a,role)?`<div class="ask">${ASK(a,role)}</div>`:''}</div>`}
  h+=`<div class="mu" style="margin-top:.4rem;font-size:.8rem">You: landed ${w.stat.land} · handoffs ${w.stat.ho+w.stat.gcDep} · go-arounds ${w.stat.ga} · conflicts ${w.stat.los}<br>AI ${world.pc=='N'?'South':'North'} complex running itself: ${w.tot[world.pc=='N'?'S':'N'].land} landed · ${w.tot[world.pc=='N'?'S':'N'].ho} departed</div>`;setHTML('strips',$('#strips'),h);
  const a=sel;setHTML('sel',$('#sel'),a?`<div class="big">${fl(a)}</div><div class="mu">${AL[a.al][0]} · ${a.type}</div><table><tr><td>Status</td><td>${a.emg?'EMERGENCY':(STATE[a.st]||a.st)}</td></tr><tr><td>Altitude</td><td>${Math.round(a.y*3.281)} ft</td></tr><tr><td>Speed</td><td>${Math.round(a.v*1.944)} kt</td></tr>${a.hd!=null?`<tr><td>Heading</td><td>${Math.round(a.hd)}°</td></tr>`:''}${a.k=='A'&&a.s<0&&a.st!='ENR'?`<tr><td>To threshold</td><td>${(-a.s/NM).toFixed(1)} nm</td></tr>`:''}${a.gate?`<tr><td>Gate</td><td>${a.gate.ref}</td></tr>`:''}</table>${ASK(a,role)?`<div class="ask">${ASK(a,role)}</div>`:''}`:'<span class="mu">Click an aircraft in the list, on a radar, or in the 3D view.</span>');
  $$('#cmd button[data-k]').forEach(b=>b.disabled=!can(b.dataset.k,sel,w));tutUI()}
$('#strips').onclick=e=>{const s=e.target.closest('.s[data-id]');if(s)select(world.ac.find(a=>a.id==+s.dataset.id)||null)};
$$('#cmd button[data-k]').forEach(b=>b.onclick=()=>issue(b.dataset.k));
['V','A','E'].forEach(k=>{const i=$('#in'+k);i&&i.addEventListener('keydown',e=>{if(e.key=='Enter')issue(k)})});
const KM={};ROLE.groups.forEach(([n,bs])=>bs.forEach(([k,t,hk])=>KM[(hk||k).toUpperCase()]=k));
addEventListener('keyup',e=>held.delete(e.key.toLowerCase()));
addEventListener('keydown',e=>{if(['SELECT','INPUT'].includes(e.target.tagName))return;const kk=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(kk)){held.add(kk);e.preventDefault();return}
  const k=e.key.toUpperCase();if(KM[k]&&k.length==1&&!e.ctrlKey&&!e.metaKey)issue(KM[k])});
const aud=()=>{try{localStorage.setItem('laxAudio',JSON.stringify(radio.set))}catch(e){}};
$('#aud').onclick=()=>$('#audio').hidden=!$('#audio').hidden;$('#aCtl').checked=radio.set.ctl;$('#aPil').checked=radio.set.pil;$('#aSt').checked=radio.set.static;$('#aVol').value=radio.set.vol;
$('#aCtl').onchange=e=>{radio.set.ctl=e.target.checked;aud()};$('#aPil').onchange=e=>{radio.set.pil=e.target.checked;aud()};$('#aSt').onchange=e=>{radio.set.static=e.target.checked;aud()};$('#aVol').oninput=e=>{radio.set.vol=+e.target.value;aud()};$('#aTest').onclick=()=>{radio.test()};
addEventListener('pointerdown',()=>{if(typeof speechSynthesis!='undefined')speechSynthesis.getVoices();radio.squelch()},{once:true});
$$('.seg button').forEach(b=>b.onclick=()=>{speed=+b.dataset.sp;$$('.seg button').forEach(x=>x.classList.toggle('on',x===b))});
$('#pz').onclick=()=>{paused=!paused;$('#pz').textContent=paused?'Resume':'Pause';if(paused)radio.stop()};
$('#sv').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({v:5,role,pc:world.pc,w:world.save()})],{type:'application/json'}));a.download='lax-save.json';a.click()};
$('#ld').onclick=()=>$('#fi').click();
$('#fi').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());if(d.v!=5||d.role!=role||d.pc!=world.pc)throw new Error('role');meshes.forEach(m=>S.remove(m));meshes.clear();world.restore(d.w);select(null)}catch(x){alert('This save does not match the position you chose ('+ROLE.name+').')}};
// ---------- start ----------
let tut=null;const free0=()=>{world.ta=world.D.a*.6;world.td=world.D.d*.5;world.events=true};
if(mode=='tut'){tut=new Tutorial(env);speed=2}else if(mode=='free'){world.spawnDep();role=='APP'?world.spawnArrF():world.spawnArr(6);free0()}
if(mode=='load'){try{world.restore(JSON.parse(await $('#fi').files[0].text()).w)}catch(e){world.spawnDep()}free0()}
function tutUI(){const P=$('#tut');$$('.hl').forEach(e=>e.classList.remove('hl'));if(!tut){P.hidden=true;return}P.hidden=false;
  if(tut.finished){setHTML('tut',P,`<h4>Tutorial complete</h4><div class="t">Nice work, controller.</div>Free play continues with live traffic, runway inspections and emergencies.<div class="b"><button id="tx">Continue in free play</button></div>`);$('#tx').onclick=()=>{tut=null;free0()};return}
  const s=tut.step,l=tut.lesson,txt=typeof s.say=='function'?s.say(env):s.say,mn=P.classList.contains('min');
  setHTML('tut',P,`<h4>Lesson ${tut.li+1}/${tut.L.length} · ${l.title} · step ${tut.si+1}/${l.steps.length}</h4><div class="t">${s.t}</div><div class="body">${txt}<div class="b">${s.manual?'<button id="tn" class="on">Next</button>':''}<button id="ts">Skip step</button><button id="te">Exit tutorial</button></div></div><div class="b"><button id="tm">${mn?'Show':'Hide'} text</button></div>`);
  const q=id=>document.getElementById(id);if(q('tn'))q('tn').onclick=()=>tut.act();q('ts').onclick=()=>tut.advance();q('te').onclick=()=>{tut=null;free0()};q('tm').onclick=()=>{P.classList.toggle('min');last.tut=null};
  (s.hi||[]).forEach(k=>$$(`[data-hl="${k}"]`).forEach(e=>e.classList.add('hl')))}
// ---------- main loop: fixed 20 Hz sim, UI 5 Hz, radars 10 Hz ----------
const STEP=.05;let acc=0,tLast=performance.now(),uiT=0,rdT=0,scT=0;
const vbox=new THREE.BoxGeometry(5,2.4,2.2),vmat=new THREE.MeshStandardMaterial({color:0xffd400});
// soft blob shadows under aircraft (cheap, no shadow maps); fade with altitude
const shGeo=new THREE.PlaneGeometry(1,1),shTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,3,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.65)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})(),shadows=new Map();
(function loop(now){requestAnimationFrame(loop);const dt=Math.min(.1,(now-tLast)/1000);tLast=now;
  if(!paused){acc+=dt*speed;let n=0;while(acc>=STEP&&n<12){world.step(STEP);n++;acc-=STEP}if(n==12)acc=0;if(tut)tut.update()}
  for(const a of world.ac){let m=meshes.get(a.id);if(!m){m=makeAircraft(a);S.add(m);meshes.set(a.id,m)}m.position.set(a.p[0],a.y+TYPES[a.type].r*1.5+.7,a.p[1]);m.userData.gear.visible=a.y<30||(a.k=='A'&&!['ENR','GA'].includes(a.st)&&a.y<700);m.rotation.y=Math.atan2(-a.h[1],a.h[0]);m.rotation.z=a.y>3&&['ROLL','CLIMB','SOCAL','GA','DEPF','CTR'].includes(a.st)?.13:0;m.userData.strobe.visible=(now%1300)<90;
    let sh=shadows.get(a.id);if(!sh){sh=new THREE.Mesh(shGeo,new THREE.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8}));sh.rotation.order='YXZ';sh.rotation.x=-Math.PI/2;S.add(sh);shadows.set(a.id,sh)}
    const T=TYPES[a.type],op=Math.max(0,.85-a.y/450)*Math.min(1,world.wx.daylight*3+.1);sh.visible=op>.03;sh.material.opacity=op;sh.position.set(a.p[0]+a.y*.12,1.3,a.p[1]+a.y*.08);sh.rotation.y=Math.atan2(-a.h[1],a.h[0]);sh.scale.set(T.L*1.25,T.s*.95,1)}
  if(meshes.size!=world.ac.length){const ids=new Set(world.ac.map(a=>a.id));for(const [id,m] of meshes)if(!ids.has(id)){S.remove(m);meshes.delete(id);const sh=shadows.get(id);if(sh){S.remove(sh);shadows.delete(id)}}}
  for(const v of world.veh){let m=vmeshes.get(v.id);if(!m){m=new THREE.Mesh(vbox,vmat);S.add(m);vmeshes.set(v.id,m)}m.position.set(v.p[0],1.5,v.p[1]);m.rotation.y=Math.atan2(-v.h[1],v.h[0])}
  for(const [id,m] of vmeshes)if(!world.veh.some(v=>v.id==id)){S.remove(m);vmeshes.delete(id)}
  if(sel&&!world.ac.includes(sel))select(null);
  if(!free){const mv=(held.has('w')||held.has('arrowup')?1:0)-(held.has('s')||held.has('arrowdown')?1:0),st=(held.has('d')||held.has('arrowright')?1:0)-(held.has('a')||held.has('arrowleft')?1:0);
    if(mv||st){const sp=2.4*dt,fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);walk[0]+=(fx*mv+rx*st)*sp;walk[1]+=(fz*mv+rz*st)*sp;const d=Math.hypot(walk[0],walk[1]);if(d>CAB.walk){walk[0]*=CAB.walk/d;walk[1]*=CAB.walk/d}if(d>1.2)env.flags.walked=1}
    cam.position.set(tp[0]+walk[0],eyeY,tp[1]+walk[1]);cam.rotation.set(pitch,yaw,0,'YXZ')}else orbit.update();
  sky.update(world.wx,dt,cam);lights.visible=world.wx.daylight<.55;R.render(S,cam);
  if(now-scT>250){scT=now;scrAir.draw(sel,now/1000);scrGnd.draw(sel,now/1000);tex.air.needsUpdate=tex.gnd.needsUpdate=true;drawStatus()}
  if(now-uiT>200){uiT=now;ui()}if(now-rdT>100){rdT=now;(tab=='air'?air:gnd).draw(sel,now/1000);if(big&&$('#rBig').style.display!='none')big.draw(sel,now/1000)}})(tLast);
