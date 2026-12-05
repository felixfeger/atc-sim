// Rule-based "perfect controller": used by tests and tutorial checkrides. Only touches aircraft in the player's complex (the AI runs the rest).
import {NM} from './world.js';
export function autoplay(w){for(const a of w.ac){if(a.cx!==w.pc||a.bt2>w.t)continue;let k=null;const X=w.cxs[a.cx];
  if(a.k=='A'&&a.st=='FINAL'&&!a.cl&&a.s>-3*NM&&!w.busy(X.arrR,a))k='C';else if(a.st=='EXIT'&&a.vac)k='H';else if(a.k=='D'&&a.st=='HOLD'&&a.rdy)k=Math.random()<.5?'T':'L';else if(a.st=='LINEUP')k='T';
  else if(a.k=='D'&&a.st=='CLIMB'&&a.emg&&!a.ack)k='M';else if(a.k=='D'&&a.st=='CLIMB'&&a.y>150&&!a.emg)k='S';else if(a.st=='TAXI'&&a.req&&a.req.player)k='X';
  if(k){w.cmd(k,a);a.bt2=w.t+6}}
  if(w.veh.some(v=>v.st=='REQ'&&v.r.cx===w.pc))w.cmd('K')}
export function autoplayGC(w){for(const a of w.ac){if(a.cx!==w.pc||a.bt2>w.t)continue;let k=null;
  if(a.k=='D'&&a.st=='PARK')k='P';else if((a.k=='D'&&a.st=='PUSHED')||(a.k=='A'&&a.st=='GND'))k='Y';else if(a.k=='D'&&a.st=='HOLD'&&!a.rdy)k='W';else if(a.st=='TAXI'&&a.req&&a.req.player)k='X';
  if(k){w.gcmd(k,a);a.bt2=w.t+6}}}
export function autoplayAPP(w){for(const a of w.ac){if(a.bt2>w.t)continue;let did=true;const X=w.cxs[a.cx];
  if(a.st=='ENR'){const d=Math.hypot(a.p[0],a.p[1])/NM,f=X.fa,tgtP=[f.T[0]-f.d[0]*16*NM,f.T[1]-f.d[1]*16*NM],dx=tgtP[0]-a.p[0],dz=tgtP[1]-a.p[1],hdg=(Math.atan2(dx,-dz)*180/Math.PI+360)%360,rwy=w.hdg(f);
    const q=Math.hypot(dx,dz)/NM;if(q<3){w.acmd('V',a,rwy);a.bt2=w.t+3}else{w.acmd('V',a,hdg);a.bt2=w.t+8}
    if(d<28)w.acmd('A',a,Math.max(3000,Math.min(11000,Math.round((d-8)*500/100)*100)));if(d<30)w.acmd('E',a,200);if(!a.cl_ils&&q<6)w.acmd('I',a)}
  else if(a.st=='INBOUND'&&a.s>-12*NM&&a.s<-5*NM)w.acmd('T',a);
  else if(a.st=='DEPF'&&a.emg){w.acmd('M',a)}
  else if(a.st=='DEPF'){if(a.y>2500){w.acmd('O',a)}else{w.acmd('A',a,12000);w.acmd('V',a,230);a.bt2=w.t+10}}else did=false;
  if(did&&!a.bt2)a.bt2=w.t+5}}
