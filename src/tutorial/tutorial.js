// Guided tutorial: lessons -> steps. A step completes when done(env,ctx) is true. act() is what a perfect student would do (used by tests).
import {NM,toWorld} from '../sim/world.js';import {autoplay,autoplayGC,autoplayAPP} from '../sim/bot.js';
const IN=(a,...s)=>s.includes(a.st);
const stage=(e,c)=>{const w=e.w,a=e.a3;w.use('N');if(!a||!a.req)return;if(a.req===w.cxs.N.arrR){const b=w.mk('A','A320',{st:'FINAL',cl:1,s:-1.1*NM});b.v=69;b.y=-b.s*.0524+15;b.p=toWorld(w.cxs.N.fa,b.s,0);b.h=w.cxs.N.fa.d;w.ac.push(b);c.b=b}
  else{const d=w.mk('D','B738',{st:'LINEUP',rdy:1,s:0,l:0});d.p=toWorld(w.cxs.N.fd,0,0);d.h=w.cxs.N.fd.d;w.ac.push(d);c.b=d}};
const LC=[
{title:'Your position',steps:[
 {t:'Welcome',say:'You are Local Control at LAX (north complex). You own runway 24R for arrivals and 24L for departures, on Tower 133.900. AI controllers run Ground, SoCal Approach, SoCal Departure and Tower South. Click Next.',manual:1},
 {t:'Look out the window',say:'You are standing in the tower cab. Drag the 3D view to look around, scroll to zoom. Find runways 24R and 24L.',hi:['view'],done:e=>e.flags.looked,act:e=>e.flags.looked=1},
 {t:'Walk around the cab',say:'Use W A S D (or the arrow keys) to walk inside the tower cab. Go to the solid back wall: the left screen is the air radar, the centre the ground radar, the right a status board with weather and runway state.',done:e=>e.flags.walked,act:e=>e.flags.walked=1},
 
 {t:'Air radar',say:'Open the AIR RADAR tab on the right. It shows airborne traffic: arrivals coming in from the east and departures climbing west. Click an aircraft to select it.',hi:['tab-air'],done:e=>e.flags.tab=='air',act:e=>e.flags.tab='air'},
 {t:'Ground radar',say:'Open the GROUND RADAR tab. It shows every aircraft on the airport surface: gates, taxiways, runways. Scroll to zoom, drag to pan.',hi:['tab-ground'],done:e=>e.flags.tab=='ground',act:e=>e.flags.tab='ground'},
 {t:'Frequencies',say:'Each frequency has its own log in the RADIO panel. You are on Tower 133.900. Click the speaker icon on SoCal Dep 124.300 to listen: departures you hand off will talk there.',hi:['radio'],done:e=>e.radio.mon.has('DEP'),act:e=>e.radio.mon.add('DEP')},
 {t:'Weather',say:'The top bar shows wind, visibility and time. Headwind shortens rolls, rain lengthens landing rolls, and low visibility slows taxiing and widens spacing. Click Next.',manual:1}]},
{title:'Departures',setup:(e,c)=>{c.a=e.w.spawnDep()},steps:[
 {t:'Wait for the departure',say:'The aircraft in your list is at its gate. AI Ground (121.650) pushes it back and taxis it along real taxiways to runway 24L. Wait for it to call you ready (use 4x speed).',done:(e,c)=>c.a.st=='HOLD'&&c.a.rdy},
 {t:'Select it',say:'Click the aircraft in the Traffic list, on a radar, or in the 3D view.',done:(e,c)=>e.sel===c.a,act:(e,c)=>e.sel=c.a},
 {t:'Line up and wait',say:'Press LINE UP (L). The pilot reads it back and taxis onto 24L. Never line up if the runway is occupied.',hi:['L'],done:(e,c)=>IN(c.a,'TAXILU','LINEUP','ROLL','CLIMB','SOCAL'),act:(e,c)=>{if(c.a.st=='HOLD'&&c.a.rdy)e.w.cmd('L',c.a)}},
 {t:'Cleared for takeoff',say:'Press CLEARED FOR TAKEOFF (T). The wind is included in the clearance. You can also press T straight from the hold line: the aircraft lines up and takes off in one motion.',hi:['T'],done:(e,c)=>IN(c.a,'ROLL','CLIMB','SOCAL'),act:(e,c)=>{if(['LINEUP','TAXILU'].includes(c.a.st))e.w.cmd('T',c.a)}},
 {t:'Hand off to SoCal',say:'Once airborne (about 400 ft) press CONTACT SOCAL (F). Pressing too early gets "not airborne yet". Then listen on 124.300 if monitored.',hi:['S'],done:(e,c)=>c.a.st=='SOCAL',act:(e,c)=>{if(c.a.st=='CLIMB'&&c.a.y>130)e.w.cmd('S',c.a)}}]},
{title:'Arrivals',setup:(e,c)=>{c.a=e.a3=e.w.spawnArr(7)},steps:[
 {t:'Handoff from SoCal',say:'SoCal Approach (124.500) sends the arrival to you at about 9 miles. Wait until it checks in on Tower 133.900 ("on final").',done:(e,c)=>c.a.st=='FINAL'},
 {t:'Select it',say:'Select the arrival. Its distance to the runway shows in the list and on the air radar.',done:(e,c)=>e.sel===c.a,act:(e,c)=>e.sel=c.a},
 {t:'Cleared to land',say:'Press CLEARED TO LAND (C) before it reaches 0.5 nm. Without a clearance it goes around.',hi:['C'],done:(e,c)=>c.a.cl,act:(e,c)=>{if(c.a.st=='FINAL')e.w.cmd('C',c.a)}},
 {t:'Landing and exit',say:'Watch it land (use the 3D view or ground radar). Wait for "clear of runway".',done:(e,c)=>c.a.vac,act:()=>{}},
 {t:'Contact Ground',say:'Press CONTACT GROUND (H). AI Ground (121.650) takes it to the gate. You score points for each clean landing.',hi:['H'],done:(e,c)=>e.w.stat.land>c.base.land,act:(e,c)=>{if(c.a.st=='EXIT'&&c.a.vac)e.w.cmd('H',c.a)}}]},
{title:'Runway crossings',steps:[
 {t:'Crossing request',say:'Terminals are south of 24L, so arrivals on 24R must cross runways to reach gates. Your aircraft will stop short of a runway and ask to cross. Wait for the request (4x speed). If it never comes, press Skip.',done:e=>e.a3&&e.a3.req&&e.a3.req.player},
 {t:'Select the aircraft',say:'Select the aircraft that is holding short.',done:e=>e.sel===e.a3,act:e=>e.sel=e.a3},
 {t:'Unsafe crossing',setup:stage,say:'Traffic has just appeared on the runway or short final. Press CROSS (X) anyway to see the pilot refuse.',hi:['X'],done:(e,c)=>e.w.last.k=='X'&&!e.w.last.ok&&e.w.cmdN>c.n0,act:e=>e.w.cmd('X',e.a3),n0:1},
 {t:'Wait, then cross',say:'Clear the traffic: if a departure is lined up, select it and press CLEARED FOR TAKEOFF (T); if an arrival is landing, wait. When the runway is clear (it turns from red on the ground radar), select the crossing aircraft and press CROSS (X) again.',hi:['X','T'],done:e=>e.a3.xr,act:(e,c)=>{if(c.b&&c.b.st=='LINEUP')e.w.cmd('T',c.b);if(e.a3.req&&!e.w.busy(e.a3.req,e.a3)){e.sel=e.a3;e.w.cmd('X',e.a3)}}}]},
{title:'Go-arounds',setup:(e,c)=>{if(e.a3)e.a3.dead=1;c.a=e.w.spawnArr(4.5)},steps:[
 {t:'No clearance',say:'This arrival is NOT cleared. Do nothing and watch: at 0.5 nm it goes around by itself and you lose 100 points.',done:(e,c)=>c.a.st=='GA',act:()=>{}},
 {t:'Order a go-around',setup:(e,c)=>{c.b=e.w.spawnArr(4.5)},say:'Now select the next arrival and press GO AROUND (G). Use this when the runway is not safe. A tower-ordered go-around costs no points.',hi:['G'],done:(e,c)=>c.b.st=='GA',act:(e,c)=>{if(c.b.st=='FINAL'){e.sel=c.b;e.w.cmd('G',c.b)}}},
 {t:'Abort a takeoff',setup:(e,c)=>{c.d=e.w.stageRoll()},say:'A departure is rolling on 24L. If something is wrong, press ABORT TAKEOFF (Z) before it rotates. It stops, leaves the runway and calls Ground.',hi:['Z'],done:(e,c)=>['ABORT','ABEXIT','PUSHED'].includes(c.d.st),act:(e,c)=>{e.sel=c.d;e.w.cmd('Z',c.d)}}]},
{title:'Inspections and emergencies',setup:(e,c)=>{if(e.a3)e.a3.dead=1;e.w.events=false},steps:[
 {t:'Runway inspection',setup:e=>{e.w.spawnInspection(e.w.cxs.N.depR)},say:'Airport Operations asks to inspect runway 24L. They hold short until you approve. Press APPROVE INSPECTION (K) when the runway is clear.',hi:['K'],done:e=>e.w.veh.some(v=>v.st=='INSP'),act:e=>e.w.inspect()},
 {t:'Runway closed',say:'The truck is sweeping 24L. Takeoffs are refused and the ground radar shows the runway red. Wait for "clear of the runway".',done:e=>!e.w.veh.length,act:()=>{}},
 {t:'Mayday!',setup:(e,c)=>{c.d=e.w.stageClimb();e.w.declareEmergency(c.d)},say:'A departure declares an emergency and wants to return. Select it and press EMERGENCY RETURN (M). No new arrivals are sequenced ahead of it.',hi:['M'],done:(e,c)=>c.d.ack,act:(e,c)=>{e.sel=c.d;e.w.cmd('M',c.d)}},
 {t:'Land the emergency',say:'It flies a pattern back to the east. When it checks in on final, clear it to land (C), then send it to Ground (H) once it exits.',hi:['C','H'],done:(e,c)=>c.d.st=='GND'||c.d.dead||['TAXI','GATE'].includes(c.d.st),act:e=>autoplay(e.w)}]},
{title:'Weather and night',setup:(e)=>e.w.wx.set('rain',19),steps:[
 {t:'It is raining at dusk',say:'Weather is now rain, wind 230 at 16, visibility 3 miles, and it is getting dark. Landing rolls are longer and taxiing is slower. Runway and taxiway lights are on at night. Click Next.',manual:1},
 {t:'Land one in the rain',setup:(e,c)=>{c.a=e.w.spawnArr(6)},say:'Clear this arrival to land and send it to Ground, as before.',done:(e,c)=>e.w.stat.land>c.base.land,act:e=>autoplay(e.w)}]},
{title:'Checkride',setup:(e)=>{e.w.ta=35;e.w.td=30;e.w.events=true},steps:[
 {t:'Work live traffic',say:'Live traffic is on at your chosen difficulty. Land 2 arrivals and hand off 2 departures to SoCal. Keep go-arounds low. Check the NEXT ACTION box when unsure.',done:(e,c)=>e.w.stat.land>=c.base.land+2&&e.w.stat.ho>=c.base.ho+2,act:e=>autoplay(e.w)}]}];
export class Tutorial{
  constructor(env,L){this.env=env;this.L=L||LESSONS[env.w.role];env.w.events=false;this.li=0;this.si=0;this.finished=false;env.w.ta=env.w.td=1e9;this.enter(true)}
  get lesson(){return this.L[this.li]}get step(){return this.lesson&&this.lesson.steps[this.si]}
  enter(newLesson){const l=this.lesson;if(!l){this.finished=true;return}const e=this.env;
    if(newLesson){this.c={next:false,base:{...e.w.stat}};l.setup&&l.setup(e,this.c)}
    const s=this.step;this.c.next=false;if(s.n0)this.c.n0=e.w.cmdN;s.setup&&s.setup(e,this.c);if(s.n0)this.c.n0=e.w.cmdN}
  advance(){if(this.finished)return;this.si++;if(this.si>=this.lesson.steps.length){this.li++;this.si=0;this.enter(true)}else this.enter(false)}
  update(){const s=this.step;if(!s)return;if(s.manual?this.c.next:s.done(this.env,this.c))this.advance()}
  act(){const s=this.step;if(!s)return;if(s.manual)this.c.next=true;else s.act&&s.act(this.env,this.c)}}

const GC=[
{title:'Your position',steps:[
 {t:'Welcome',say:'You are Ground Control (121.650). You approve pushbacks, give taxi routes, coordinate runway crossings with Tower and send departures to Tower at the hold line. AI runs Tower, SoCal and everything else. Click Next.',manual:1},
 {t:'Look out the window',say:'Drag to look around the tower cab, scroll to zoom. Terminals and gates are south, runways 24R and 24L are north.',hi:['view'],done:e=>e.flags.looked,act:e=>e.flags.looked=1},
 {t:'Walk around the cab',say:'Use W A S D (or the arrow keys) to walk inside the tower cab. Go to the solid back wall: the left screen is the air radar, the centre the ground radar, the right a status board with weather and runway state.',done:e=>e.flags.walked,act:e=>e.flags.walked=1},
 
 {t:'Ground radar',say:'Open the GROUND RADAR tab. Triangles are aircraft, yellow squares gates, red bar the hold-short line. Selecting an aircraft shows its route.',hi:['tab-ground'],done:e=>e.flags.tab=='ground',act:e=>e.flags.tab='ground'},
 {t:'What you hear',say:'You only hear Ground 121.650. Tower is run by AI on 133.900: tune it with the speaker icon in the Radio panel if you want to listen in.',hi:['radio'],done:e=>e.radio.mon.has('TWR'),act:e=>e.radio.mon.add('TWR')}]},
{title:'Departures',setup:(e,c)=>{c.a=e.w.spawnDep()},steps:[
 {t:'Pushback request',say:'A departure at its gate asks for pushback. Select it in the list.',done:(e,c)=>e.sel===c.a,act:(e,c)=>e.sel=c.a},
 {t:'Approve pushback',say:'Press APPROVE PUSHBACK (P). It pushes back along its taxilane.',hi:['P'],done:(e,c)=>IN(c.a,'PUSH','PUSHED','TAXI'),act:(e,c)=>e.w.gcmd('P',c.a)},
 {t:'Taxi clearance',say:'When it reports ready to taxi, press TAXI (Y). The route over real taxiways is read back. Tick "Alternate route" first for a different path.',hi:['Y'],done:(e,c)=>c.a.st=='TAXI',act:(e,c)=>{if(c.a.st=='PUSHED')e.w.gcmd('Y',c.a)}},
 {t:'Follow it',say:'Watch it on the ground radar. Use HOLD POSITION (F) and CONTINUE (R) to stop and restart a taxiing aircraft. Wait until it holds short of 24L.',hi:['D','R'],done:(e,c)=>c.a.st=='HOLD',act:()=>{}},
 {t:'Contact Tower',say:'Press CONTACT TOWER (Q). AI Tower lines it up and clears it for takeoff.',hi:['W'],done:(e,c)=>c.a.rdy,act:(e,c)=>{if(c.a.st=='HOLD'&&!c.a.rdy)e.w.gcmd('W',c.a)}}]},
{title:'Arrivals',setup:(e,c)=>{c.a=e.a3=e.w.spawnArr(5)},steps:[
 {t:'Wait for the arrival',say:'AI Tower lands it. When it clears the runway it calls you for taxi. Use 4x speed.',done:(e,c)=>c.a.st=='GND'},
 {t:'Select it',say:'Select the arrival.',done:(e,c)=>e.sel===c.a,act:(e,c)=>e.sel=c.a},
 {t:'Taxi to the gate',say:'Press TAXI (Y). Its route is read back and it taxis toward its gate, stopping at any runway it must cross.',hi:['Y'],done:(e,c)=>c.a.st=='TAXI',act:(e,c)=>{if(c.a.st=='GND')e.w.gcmd('Y',c.a)}}]},
{title:'Runway crossings',steps:[
 {t:'Crossing request',say:'The aircraft stops at the runway line and calls you. Wait for the request (4x speed). If none comes, press Skip.',done:e=>e.a3&&e.a3.req},
 {t:'Select it',say:'Select the aircraft holding short.',done:e=>e.sel===e.a3,act:e=>e.sel=e.a3},
 {t:'Coordinate with Tower',say:'Press CROSS (X). Tower approves only if the runway is clear; otherwise the pilot keeps holding. Try again when it is free.',hi:['X'],done:e=>e.a3.xr,act:e=>{if(e.a3.req)e.w.gcmd('X',e.a3)}},
 {t:'To the gate',say:'It crosses and continues to its gate. If it must cross another runway, press CROSS (X) again. Wait until it parks.',done:e=>e.a3.st=='GATE'||e.a3.dead,act:e=>{if(e.a3.req)e.w.gcmd('X',e.a3)}}]},
{title:'Checkride',setup:(e)=>{e.w.ta=40;e.w.td=30},steps:[
 {t:'Run the ground',say:'Live traffic. Hand 2 departures to Tower and deliver 2 arrivals to their gates. Check NEXT ACTION when unsure.',done:(e,c)=>e.w.stat.gcDep>=c.base.gcDep+2&&e.w.stat.gcArr>=c.base.gcArr+2,act:e=>autoplayGC(e.w)}]}];
const APP=[
{title:'Your position',steps:[
 {t:'Welcome',say:'You are SoCal TRACON for LAX: approach (124.900) and departure (124.300). The big scope is your radar. You vector and descend arrivals to the ILS and hand them to Tower; you climb departures and hand them to Center. AI runs Tower and Ground. Click Next.',manual:1},
 {t:'Read a target',say:'Each target shows callsign, altitude (hundreds of feet) and ground speed. Blue means yours. Click one to select it.',done:e=>e.sel,act:e=>e.sel=e.w.ac[0]||{}},
 {t:'Radar range',say:'Change the range with the selector above the small radar, or just read the big scope. Click Next.',manual:1}]},
{title:'Arrivals',setup:(e,c)=>{c.a=e.a3=e.w.spawnArrFrame(32,5500,11000)},steps:[
 {t:'Select the arrival',say:'An arrival is 32 nm out at 11,000 ft, flying parallel to the runway 24R centerline but about 3 nm north of it. Select it.',done:(e,c)=>e.sel===c.a,act:(e,c)=>e.sel=c.a},
 {t:'Descend',say:'Type 5000 in the Alt box and press CLIMB/DESCEND (A).',hi:['A'],done:(e,c)=>c.a.tgt.alt<1700,act:(e,c)=>e.w.acmd('A',c.a,5000)},
 {t:'Vector to final',say:e=>{const c=Math.round(e.w.hdg(e.w.cxs.N.fa));return `The runway 24R course is ${c}°. Turn LEFT 25° toward the centerline: type heading ${c-25} and press TURN (V).`},hi:['V'],done:(e,c)=>{const r=e.w.hdg(e.w.cxs.N.fa),d=((c.a.tgt.hd-r+540)%360)-180;return d<-8&&d>-50},act:(e,c)=>e.w.acmd('V',c.a,Math.round(e.w.hdg(e.w.cxs.N.fa))-25)},
 {t:'Slow down',say:'Type 180 in the Speed box and press SPEED (E).',hi:['E'],done:(e,c)=>c.a.tgt.spd<=200,act:(e,c)=>e.w.acmd('E',c.a,180)},
 {t:'Cleared ILS',say:'When it is aligned inside about 20 nm and below the glideslope, press CLEARED ILS (I). It captures the localizer on its own.',hi:['I'],done:(e,c)=>c.a.cl_ils,act:(e,c)=>{if(c.a.st=='ENR'&&Math.abs(((c.a.hd-e.w.hdg(e.w.cxs.N.fa)+540)%360)-180)<45)e.w.acmd('I',c.a)}},
 {t:'Established',say:'Wait until it reports established on the localizer.',done:(e,c)=>c.a.st=='INBOUND',act:()=>{}},
 {t:'Contact Tower',say:'Inside 14 nm press CONTACT TOWER (T). AI Tower lands it.',hi:['T'],done:(e,c)=>IN(c.a,'FINAL','LANDROLL','EXIT','GND','TAXI','GATE')||c.a.dead,act:(e,c)=>{if(c.a.st=='INBOUND'&&c.a.s>-14*NM)e.w.acmd('T',c.a)}}]},
{title:'Departures',setup:(e,c)=>{c.a=e.w.stageDepF()},steps:[
 {t:'Select the departure',say:'A departure checks in on 124.300 climbing to 3,000 ft. Select it.',done:(e,c)=>e.sel===c.a,act:(e,c)=>e.sel=c.a},
 {t:'Climb it',say:'Type 12000 in Alt and press CLIMB/DESCEND (A).',hi:['A'],done:(e,c)=>c.a.tgt.alt>3500,act:(e,c)=>e.w.acmd('A',c.a,12000)},
 {t:'Turn it',say:'Type heading 230 and press TURN (V) to turn it away from the arrival course.',hi:['V'],done:(e,c)=>Math.abs(((c.a.tgt.hd-c.a.hd0||0)))>-1&&Math.abs(((c.a.tgt.hd-250+540)%360)-180)>8,act:(e,c)=>e.w.acmd('V',c.a,230)},
 {t:'Hand to Center',say:'Above 9,500 ft press CONTACT CENTER (O).',hi:['O'],done:(e,c)=>c.a.st=='CTR'||c.a.dead,act:(e,c)=>{if(c.a.y*3.281>9500)e.w.acmd('O',c.a)}}]},
{title:'Separation',setup:(e,c)=>{c.a=e.w.spawnArrF(90,30,9000);c.b=e.w.spawnArrF(95,29,9000)},steps:[
 {t:'Two at the same altitude',say:'Two arrivals are at 9,000 ft and close together. Keep 3 nm lateral or 1,000 ft vertical. Select one and descend it to 7,000 ft.',done:(e,c)=>Math.abs(c.a.tgt.alt-c.b.tgt.alt)>=305,act:(e,c)=>e.w.acmd('A',c.b,7000)}]},
{title:'Emergency',setup:(e,c)=>{c.a=e.w.stageDepF();e.w.declareEmergency(c.a)},steps:[
 {t:'Mayday',say:'A departure declares an emergency. Select it and press EMERGENCY RETURN (M). The pilot flies the return pattern; you keep traffic clear and hand it to Tower when established.',hi:['M'],done:(e,c)=>c.a.ack,act:(e,c)=>{e.sel=c.a;e.w.acmd('M',c.a)}},
 {t:'Hand it to Tower',say:'When it is established on the localizer inside 14 nm, press CONTACT TOWER (T).',hi:['T'],done:(e,c)=>IN(c.a,'FINAL','LANDROLL','EXIT','GND','TAXI','GATE')||c.a.dead,act:(e,c)=>{if(c.a.st=='INBOUND'&&c.a.s>-14*NM)e.w.acmd('T',c.a);else autoplayAPP(e.w)}}]},
{title:'Checkride',setup:(e)=>{e.w.ta=70;e.w.td=60;e.w.events=true},steps:[
 {t:'Work live traffic',say:'Land 2 arrivals and hand off 2 departures with no loss of separation.',done:(e,c)=>e.w.stat.land>=c.base.land+2&&e.w.stat.ho>=c.base.ho+2,act:e=>autoplayAPP(e.w)}]}];
export const LESSONS={LC,GC,APP};
