// Role-aware helpers: which aircraft are "yours", what to do next, which command buttons are valid.
import {NM,rn} from '../sim/world.js';import {fl} from '../data/traffic.js';
const OWN={LC:a=>(a.k=='A'&&['FINAL','LANDROLL','EXIT'].includes(a.st))||(a.k=='D'&&['HOLD','LINEUP','TAXILU','ROLL','ABORT','ABEXIT','CLIMB'].includes(a.st)&&(a.st!='HOLD'||a.rdy)),
  GC:a=>['PARK','PUSH','PUSHED','TAXI','GND','GATE'].includes(a.st)||(a.st=='HOLD'&&!a.rdy),
  APP:a=>['ENR','DEPF','CTR'].includes(a.st)||(a.st=='INBOUND'&&a.capt!==0)};
export const onFreq=(a,role='LC',pc='N')=>!!((role=='APP'||a.cx===pc)&&(OWN[role](a)||(role=='LC'&&a.req&&a.req.player)));
export const FREQNAME={LC:'Tower 133.900',GC:'Ground 121.650',APP:'SoCal 124.900 / 124.300'};
export const STATE={PARK:'At gate',PUSH:'Pushback',PUSHED:'Ready to taxi',TAXI:'Taxiing',HOLD:'Holding short',LINEUP:'Lined up',TAXILU:'Lining up',ABORT:'Rejected takeoff',ABEXIT:'Leaving runway',ROLL:'Takeoff roll',CLIMB:'Airborne',SOCAL:'With SoCal',INBOUND:'Established',HAND:'Handoff to Tower',FINAL:'On final',LANDROLL:'Landing roll',EXIT:'Exiting runway',GND:'Needs taxi',GATE:'At gate',GA:'Going around',ENR:'Inbound',DEPF:'Departing',CTR:'To Center'};
export const ASK=(a,role='LC')=>{if(a.emg&&!a.ack)return 'MAYDAY: '+a.why+', wants to return';if(a.emg)return 'Emergency: priority return';
  if(role=='LC')return a.req&&a.req.player?`Holding short of runway ${rn(a.req.ids[1])}: requests crossing`:a.st=='FINAL'&&!a.cl?'Needs landing clearance':a.st=='HOLD'&&a.rdy?'Ready for departure':a.st=='LINEUP'?'In position: needs takeoff clearance':a.st=='TAXILU'?(a.cleared?'Lining up: cleared for takeoff':'Lining up'):a.st=='ABEXIT'?'Rejected takeoff: leaving the runway':a.st=='EXIT'&&a.vac?'Clear of runway: send to Ground':a.st=='CLIMB'&&a.y>120?'Airborne: hand to SoCal Departure':'';
  if(role=='GC')return a.st=='PARK'?'Requests pushback':a.st=='PUSHED'?'Ready to taxi: needs taxi route':a.st=='GND'?'Clear of runway: needs taxi to gate':a.st=='HOLD'&&!a.rdy?'Holding short: contact Tower':a.req?`Holding short of runway ${rn(a.req.ids[1])}: needs crossing`:'';
  return a.st=='ENR'?(a.cl_ils?'Cleared ILS: waiting to intercept':'Needs vectors / descent'):a.st=='INBOUND'?'Established: hand to Tower inside 14 nm':a.st=='DEPF'?'Departing: climb, turn, hand to Center':''};
export function can(k,a,w){const role=w.role;if(role=='LC'&&k=='K')return w.veh.some(v=>v.st=='REQ'&&v.r.cx===w.pc);if(!a)return false;if(role!='APP'&&a.cx!==w.pc)return false;
  if(role=='LC')return{L:a.st=='HOLD'&&a.rdy,T:(a.st=='HOLD'&&a.rdy)||a.st=='LINEUP'||(a.st=='TAXILU'&&!a.cleared),Z:a.st=='ROLL'&&!a.rot,C:a.k=='A'&&a.st=='FINAL'&&!a.cl,G:a.k=='A'&&a.st=='FINAL',X:a.st=='TAXI'&&!!a.req&&a.req.player,H:a.st=='EXIT'&&!!a.vac,S:a.st=='CLIMB'&&a.y>120&&!a.emg,M:!!a.emg&&a.st=='CLIMB'&&!a.ack}[k];
  if(role=='GC')return{P:a.k=='D'&&a.st=='PARK',Y:(a.k=='D'&&a.st=='PUSHED')||(a.k=='A'&&a.st=='GND'),D:a.st=='TAXI'&&!a.hold,R:a.st=='TAXI'&&!!a.hold,W:a.k=='D'&&a.st=='HOLD'&&!a.rdy,X:a.st=='TAXI'&&!!a.req}[k];
  return{V:['ENR','DEPF'].includes(a.st),A:['ENR','DEPF'].includes(a.st),E:['ENR','DEPF'].includes(a.st),I:a.st=='ENR'&&!a.cl_ils,T:a.st=='INBOUND'&&a.s>-14*NM,O:a.st=='DEPF'&&!a.emg,M:a.st=='DEPF'&&!!a.emg&&!a.ack}[k]}
export function advice(w){const role=w.role,A=w.ac.filter(a=>role=='APP'||a.cx===w.pc);const pr={LC:[
  [a=>a.emg&&a.st=='CLIMB'&&!a.ack,a=>`MAYDAY from ${fl(a)} (${a.why}). Select it and press Emergency return (M).`],
  [a=>a.st=='TAXI'&&a.req&&a.req.player,a=>`${fl(a)} is holding short of runway ${rn(a.req.ids[1])} and wants to cross. Check the runway is clear, then press Cross (X).`],
  [a=>a.st=='LINEUP',a=>`${fl(a)} is lined up. Press Cleared for takeoff (T) if the runway is clear.`],
  [a=>a.st=='EXIT'&&a.vac,a=>`${fl(a)} has cleared the runway. Select it and press Contact Ground (H).`],
  [a=>a.st=='CLIMB'&&a.y>120&&!a.emg,a=>`${fl(a)} is airborne. Select it and press Contact SoCal (S).`],
  [a=>a.k=='A'&&a.st=='FINAL'&&!a.cl,a=>`${fl(a)} is ${Math.max(0,-a.s/NM).toFixed(1)} nm out. Press Cleared to land (C) before 0.5 nm.`],
  [a=>a.st=='HOLD'&&a.rdy,a=>`${fl(a)} is holding short and ready. Press Line up and wait (L), or clear it for takeoff (T) straight from the hold line.`]],
 GC:[[a=>a.st=='TAXI'&&a.req,a=>`${fl(a)} is holding short of runway ${rn(a.req.ids[1])}. Press Cross (X) to coordinate with Tower.`],
  [a=>a.st=='PARK',a=>`${fl(a)} requests pushback. Press Approve pushback (P).`],[a=>a.st=='PUSHED',a=>`${fl(a)} is ready to taxi. Press Taxi (Y) to give it a route to the runway.`],
  [a=>a.k=='A'&&a.st=='GND',a=>`${fl(a)} is clear of the runway. Press Taxi (Y) to send it to its gate.`],[a=>a.k=='D'&&a.st=='HOLD'&&!a.rdy,a=>`${fl(a)} is holding short. Press Contact Tower (W).`]],
 APP:[[a=>a.emg&&a.st=='DEPF'&&!a.ack,a=>`MAYDAY from ${fl(a)} (${a.why}). Select it and press Emergency return (M).`],
  [a=>a.st=='INBOUND'&&a.s>-14*NM,a=>`${fl(a)} is established. Press Contact Tower (T).`],
  [a=>a.st=='ENR'&&!a.cl_ils,a=>`${fl(a)} is ${(Math.hypot(a.p[0],a.p[1])/NM).toFixed(0)} nm out at ${Math.round(a.y*3.281/100)*100} ft. Descend it, vector it toward the runway 24R course (~263°), then clear the ILS.`],
  [a=>a.st=='DEPF'&&a.y*3.281>9500,a=>`${fl(a)} is climbing through ${Math.round(a.y*3.281/100)*100} ft. Press Contact Center (O).`],
  [a=>a.st=='DEPF',a=>`${fl(a)} is departing at ${Math.round(a.y*3.281/100)*100} ft. Climb it (A) and turn it (V), then hand to Center when high enough.`]]}[role];
  if(role=='LC'){const v=w.veh.find(v=>v.st=='REQ'&&v.r.cx===w.pc);if(v&&!A.some(a=>a.emg&&a.st=='CLIMB'&&!a.ack))return{a:null,text:`Airport Operations requests an inspection of runway ${rn(v.r.ids[1])}. Press Approve inspection (K) when the runway is clear.`}}
  if(role=='APP'){const c=A.find(a=>a.conf>w.t-2);if(c)return{a:c,text:`TRAFFIC ALERT: ${fl(c)} is within 3 nm and 1000 ft of another aircraft. Change altitude or heading now.`}}
  for(const [t,f] of pr){const m=A.filter(a=>t(a)).sort((p,q)=>(q.s||0)-(p.s||0))[0];if(m)return{a:m,text:f(m)}}
  return{a:null,text:'Nothing needs action right now. Watch the radar for traffic.'}}
