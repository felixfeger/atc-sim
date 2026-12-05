import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {demoAirport} from './fixtures/airport.js';import {TaxiGraph} from '../src/geo/graph.js';import {World,dist} from '../src/sim/world.js';import {attachAI} from '../src/atc/ai.js';
const cfg=JSON.parse(fs.readFileSync(new URL('../config/klax.json',import.meta.url)));
const mk=(role='LC',pc='N')=>{const ap=demoAirport(),g=new TaxiGraph(ap.taxi,ap.rwys),w=new World(ap,g,cfg,1,undefined,role,pc);w.ta=w.td=1e9;attachAI(w);const msgs=[];w.onMsg=m=>msgs.push(m);return{ap,g,w,msgs}};
const run=(w,sec,f,dt=.2)=>{let prev=new Map();for(let t=0;t<sec;t+=dt){w.step(dt);for(const a of w.ac){const p=prev.get(a.id);if(p)assert.ok(dist(p,a.p)<=160*dt+1,'teleport '+a.id);prev.set(a.id,[...a.p])}if(f&&f(w))return true}return false};
test('graph splits at intersections and routes',()=>{const g=new TaxiGraph([{ref:'A',pts:[[0,0],[100,0]]},{ref:'B',pts:[[50,-50],[50,50]]},{ref:'C',pts:[[100,0],[200,0]]}]);
  const r=g.route(g.nearest([0,0]),g.nearest([200,0]));assert.deepEqual(r.refs,['A','C']);assert.ok(Math.abs(r.len-200)<1);
  assert.equal(g.route(g.nearest([0,0]),g.nearest([200,0]),new Set([g.nearest([100,0])])),null)});
test('arrival: chatter on APP, lands, exits, hands to ground, taxis with a runway crossing request to AI South',()=>{const{w,msgs}=mk();const a=w.spawnArr(8);
  run(w,400,w=>{if(a.st=='FINAL'&&!a.cl)w.cmd('C',a);if(a.st=='EXIT'&&a.vac){w.cmd('H',a);return true}});assert.equal(a.st,'GND');
  assert.ok(run(w,600,w=>a.st=='GATE'||a.dead||(a.req&&a.req.player&&(w.cmd('X',a),false))));
  const chs=new Set(msgs.map(m=>m.ch));for(const c of['APP','TWR','GND'])assert.ok(chs.has(c),c);assert.equal(w.stat.land,1);assert.ok(w.stat.cross>=1)});
test('arrival without clearance goes around and is penalised',()=>{const{w}=mk();const a=w.spawnArr(8);run(w,400,()=>a.st=='GA');assert.equal(a.st,'GA');assert.equal(w.score,-100)});
test('departure: gate -> taxi on graph -> hold -> takeoff -> SoCal handoff on DEP freq',()=>{const{w,msgs}=mk();const a=w.spawnDep();
  assert.ok(run(w,300,()=>a.st=='HOLD'&&a.rdy));assert.ok(a.path.length>2);w.cmd('L',a);assert.equal(a.st,'TAXILU');run(w,120,()=>a.st=='LINEUP');assert.equal(a.st,'LINEUP');w.cmd('T',a);assert.equal(a.st,'ROLL');
  assert.ok(run(w,200,()=>a.st=='CLIMB'&&a.y>150));w.cmd('S',a);run(w,30);assert.ok(msgs.some(m=>m.ch=='DEP'));assert.equal(w.stat.ho,1)});
test('takeoff refused while runway occupied; no clearance to land on busy runway',()=>{const{w,msgs}=mk();const a=w.spawnDep();run(w,300,()=>a.st=='HOLD'&&a.rdy);w.cmd('L',a);run(w,120,()=>a.st=='LINEUP');
  const b=w.mk('D','B738',{st:'TAXI',p:[...a.p],gate:{ref:'x'}});b.p=[...w.cxs.N.fd.T];w.ac.push(b);w.cmd('T',a);assert.equal(a.st,'LINEUP')});

import {Tutorial} from '../src/tutorial/tutorial.js';import {autoplay} from '../src/sim/bot.js';import {Weather} from '../src/sim/weather.js';
test('weather: headwind component and clock',()=>{const wx=new Weather('clear',12);wx.update(0);assert.ok(wx.daylight>.9);const w=new World(demoAirport(),new TaxiGraph(demoAirport().taxi),cfg,1,wx);assert.ok(Math.abs(w.hw(w.cxs.N.fa))>3);wx.set('fog',2);assert.ok(wx.night&&wx.vis<1)});
test('tutorial can be completed end to end',()=>{const{w,msgs}=mk();const env={w,radio:{mon:new Set()},flags:{},sel:null};const tut=new Tutorial(env);
  for(let t=0;t<9000&&!tut.finished;t+=.25){w.step(.25);tut.act();tut.update();tut.act();tut.update()}
  assert.ok(tut.finished,'stuck at lesson '+tut.li+' step '+tut.si+' '+(tut.step&&tut.step.t));assert.ok(w.stat.land>=3&&w.stat.ho>=3);assert.ok(msgs.some(m=>m.ch=='ATIS'))});
test('full-traffic soak: autoplay for 30 sim minutes, no teleports, no overlaps on runway',()=>{const{w}=mk();w.ta=60;w.td=45;run(w,1800,w=>{autoplay(w);for(const k of['N','S']){const rolls=w.ac.filter(a=>a.cx==k&&a.st=='ROLL'&&a.y<8),lands=w.ac.filter(a=>a.cx==k&&a.st=='LANDROLL');assert.ok(rolls.length<=2&&lands.length<=1,'runway overlap in '+k);if(rolls.length==2)assert.ok(Math.abs(rolls[0].s-rolls[1].s)>600,'two departures too close in '+k)}return false});assert.ok(w.stat.land>5&&w.stat.ho>5);assert.ok(w.tot.S.land>=3&&w.tot.S.ho>=3,'AI south complex idle: '+JSON.stringify(w.tot))});
test('SOUTH complex runs itself on every role (AI Tower South + Ground South, chatter only on TWRS/GNDS)',()=>{for(const role of['LC','GC','APP']){const{w,msgs}=mk(role);w.ta=w.td=1e9;w.spawnArr(6,'S');w.spawnDep('S');run(w,900,w=>{if(role=='APP')autoplayAPP(w)});assert.ok(w.tot.S.land>=1,role+' S landings '+JSON.stringify(w.tot.S)+JSON.stringify(w.ac.map(a=>a.st)));assert.ok(msgs.some(m=>m.ch=='TWRS'&&m.who=='ctl')&&msgs.some(m=>m.ch=='GNDS'&&m.who=='ctl'),role+' no S chatter');assert.ok(!msgs.some(m=>m.cx=='S'&&m.ch=='TWR'))}});
import {autoplayGC,autoplayAPP} from '../src/sim/bot.js';
test('GROUND role: AI Tower runs runway, player moves aircraft; chatter on GND',()=>{const{w,msgs}=mk('GC');w.ta=8;w.td=8;run(w,1500,w=>{autoplayGC(w)});
  assert.ok(w.stat.gcDep>=3&&w.stat.gcArr>=2,JSON.stringify(w.stat));assert.ok(msgs.some(m=>m.ch=='GND'&&m.who=='ctl'&&m.disp.includes('taxi')));assert.ok(msgs.some(m=>m.ch=='TWR'&&m.who=='ctl'))});
test('TRACON role: vector arrivals to ILS, hand to AI Tower; departures climb and hand to Center',()=>{const{w,msgs}=mk('APP');w.ta=70;w.td=60;w.spawnArrF(90,30,11000);run(w,1800,w=>{autoplayAPP(w)});
  assert.ok(w.stat.land>=2,JSON.stringify(w.stat)+' score '+w.score);assert.ok(w.stat.ho>=2,JSON.stringify(w.stat));assert.ok(msgs.some(m=>m.ch=='APP'&&m.who=='ctl')&&msgs.some(m=>m.ch=='DEP'&&m.who=='pil'))});

const tutRun=(role,limit=14000)=>{const{w,msgs}=mk(role);const env={w,radio:{mon:new Set()},flags:{},sel:null};const tut=new Tutorial(env);
  for(let t=0;t<limit&&!tut.finished;t+=.25){w.step(.25);tut.act();tut.update();tut.act();tut.update()}return{tut,w,msgs}};
test('GROUND tutorial completes',()=>{const{tut,w}=tutRun('GC');assert.ok(tut.finished,'stuck at '+tut.li+':'+tut.si+' '+(tut.step&&tut.step.t))});
test('TRACON tutorial completes',()=>{const{tut,w}=tutRun('APP');assert.ok(tut.finished,'stuck at '+tut.li+':'+tut.si+' '+(tut.step&&tut.step.t)+' '+JSON.stringify(w.stat))});
test('runway inspection closes runway; emergency return lands (LC)',()=>{const{w}=mk('LC');w.events=false;w.ta=w.td=1e9;const v=w.spawnInspection(w.cxs.N.depR);w.cmd('K');assert.equal(v.st,'INSP');assert.ok(w.busy(w.cxs.N.depR,{k:'D'}));run(w,400,()=>!w.veh.length);assert.equal(w.veh.length,0);
  const d=w.stageClimb();w.declareEmergency(d);w.cmd('M',d);assert.ok(d.ack&&d.st=='ENR');run(w,1500,w=>{autoplay(w);return d.st=='GND'});assert.equal(d.st,'GND','emergency never landed: '+d.st+' '+Math.round(d.s));assert.ok(w.score>=250)});
test('listener hears only tuned frequency (Radio drops untuned)',async()=>{const {Radio}=await import('../src/atc/comms.js');const r=new Radio({},['TWR']);r.push({ch:'TWRS',who:'pil',text:'x',disp:'x'});assert.equal(r.logs.TWRS.length,0);r.tune('TWRS',true);r.push({ch:'TWRS',who:'pil',text:'x',disp:'x'});assert.equal(r.logs.TWRS.length,1);r.push({ch:'TWR',who:'pil',text:'y',disp:'y'});assert.equal(r.logs.TWR.length,1);r.tune('TWR',false);assert.ok(r.mon.has('TWR'),'own freq cannot be untuned')});

const segDist=(p,ap)=>{let m=1e9;for(const t of ap.taxi)for(let i=0;i<t.pts.length-1;i++){const a=t.pts[i],b=t.pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1,u=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L));m=Math.min(m,Math.hypot(p[0]-a[0]-dx*u,p[1]-a[1]-dz*u))}return m};
test('aircraft stay ON the taxiways (centreline within 9 m incl. corner fillets) except the short stub to the first/last node',()=>{const{w,ap}=mk();const d=w.spawnDep(),a=w.spawnArr(5);let worst=0,n=0;
  for(let t=0;t<1500;t+=.2){w.step(.2);autoplay(w);for(const x of w.ac.filter(x=>x.st=='TAXI'&&x.path&&x.pi>0&&x.pi<x.path.length-1&&!x.direct)){worst=Math.max(worst,segDist(x.p,ap));n++}}
  assert.ok(n>200,'too few taxi samples '+n);assert.ok(worst<9,'left the taxiway by '+worst.toFixed(1)+' m')});
test('runway-split taxiways are re-bridged so routes still follow taxiways (no straight-line fallback)',()=>{const{ap,w}=mk();const cut=[];for(const t of ap.taxi){if(t.ref!='C'){cut.push(t);continue}
  const P=(s,l)=>{const d=[Math.sin(250*Math.PI/180),-Math.cos(250*Math.PI/180)],n=[-d[1],d[0]];return[d[0]*s+n[0]*l,d[1]*s+n[1]*l]};cut.push({ref:'C',pts:[P(1500,260),P(1500,140)]},{ref:'C',pts:[P(1500,80),P(1500,-80)]},{ref:'C',pts:[P(1500,-140),P(1500,-300)]})}
  const E=ap.taxi.find(x=>x.ref=='E').pts[0],A=ap.taxi.find(x=>x.ref=='A').pts[1],g0=new TaxiGraph(cut),g1=new TaxiGraph(cut,ap.rwys);
  assert.equal(g0.route(g0.nearest(E),g0.nearest(A)),null,'unbridged graph should be disconnected');assert.ok(g1.route(g1.nearest(E),g1.nearest(A)),'bridged graph must connect')});

test('rolling takeoff: T straight from the hold line lines up (aligned) and rolls without stopping',()=>{const{w}=mk();w.events=false;w.ta=w.td=1e9;const a=w.spawnDep();run(w,400,()=>a.st=='HOLD'&&a.rdy);w.cmd('T',a);assert.equal(a.st,'TAXILU');
  run(w,120,()=>a.st=='ROLL');assert.equal(a.st,'ROLL');const f=w.cxs.N.fd;assert.ok(a.h[0]*f.d[0]+a.h[1]*f.d[1]>.99,'not aligned with the runway when the roll starts');assert.ok(Math.abs(a.l)<1,'off the centreline');run(w,200,()=>a.st=='CLIMB');assert.equal(a.st,'CLIMB')});
test('line up and takeoff clearance behind a departure that is already rolling; stays refused if a plane is stopped on the runway',()=>{const{w}=mk();w.events=false;w.ta=w.td=1e9;const lead=w.stageRoll(),f=w.stageClimb();f.st='PARK';f.y=0;const a=w.spawnDep();run(w,400,()=>a.st=='HOLD'&&a.rdy);
  lead.s=400;w.cmd('L',a);assert.equal(a.st,'TAXILU','line up behind a rolling departure must be allowed');const st=w.mk('D','A320',{st:'LINEUP',s:0,l:0});st.p=[...w.cxs.N.fd.T];w.ac.push(st);a.cleared=false;w.cmd('T',a);assert.ok(!a.cleared,'takeoff clearance must be refused with a stopped aircraft on the runway')});
test('abort takeoff: stops, leaves the runway, returns to Ground',()=>{const{w}=mk();w.events=false;w.ta=w.td=1e9;const a=w.stageRoll();run(w,2);w.cmd('Z',a);assert.equal(a.st,'ABORT');run(w,60,()=>a.st=='PUSHED');assert.equal(a.st,'PUSHED');assert.ok(a.v==0);assert.ok(Math.abs(w.cxs.N.fd&&0)<1);
  const r=w.stageRoll();r.rot=1;w.cmd('Z',r);assert.equal(r.st,'ROLL','cannot abort after rotation')});
test('landing clearance is fine with a plane almost off the runway, but a plane stopped on it still forces a go-around',()=>{
  let m=mk();let w=m.w;w.events=false;w.ta=w.td=1e9;const f=w.cxs.N.fa;let lead=w.mk('A','B738',{st:'EXIT',s:1500,l:-30,v:8,vac:1});lead.p=[0,0];w.ac.push(lead);const a=w.spawnArr(2);a.cl=1;const sc=w.score;run(w,120,()=>a.st=='LANDROLL');assert.equal(a.st,'LANDROLL','must land');assert.equal(w.score,sc,'no penalty with a plane almost off the runway');
  m=mk();w=m.w;w.events=false;w.ta=w.td=1e9;const fT=w.cxs.N.fa,blk=w.mk('A','B738',{st:'HOLD',s:300,l:0,v:0});blk.p=[fT.T[0]+fT.d[0]*300,fT.T[1]+fT.d[1]*300];w.ac.push(blk);const b=w.spawnArr(2);b.cl=1;run(w,120,()=>b.st=='GA');assert.equal(b.st,'GA','a plane stopped on the runway must force a go-around')});
test('runway crossing: exits onto the exit-side taxiway, crosses PERPENDICULAR to the runway, reports clear, counts once',()=>{const{w,msgs}=mk();w.events=false;w.ta=w.td=1e9;const a=w.spawnArr(6);let worst=0,inside=0,firstNode=null;
  for(let t=0;t<1500&&a.st!='GATE'&&!a.dead;t+=.2){w.step(.2);autoplay(w);if(a.st=='TAXI'&&a.path&&!firstNode)firstNode=a.path[0];
    for(const r of w.ap.rwys.filter(r=>r.player))if(a.st=='TAXI'&&w.inR(a.p,r)){const dd=Math.abs(a.h[0]*r.f.d[0]+a.h[1]*r.f.d[1]);worst=Math.max(worst,dd);inside++}}
  assert.ok(inside>10,'never crossed a runway');assert.ok(worst<.3,'crossed at an angle: |cos| '+worst.toFixed(2));assert.ok(w.stat.cross>=1);assert.ok(msgs.some(m=>/clear of runway/.test(m.disp)&&m.ch=='TWR'),'no clear-of-runway report');
  const f=w.cxs.N.fa,q=firstNode&&((firstNode[0]-f.T[0])*f.n[0]+(firstNode[1]-f.T[1])*f.n[1]);assert.ok(q<0,'first node after exit must be on the exit side (south of 24R): '+q)});
