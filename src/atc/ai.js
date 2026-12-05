// Pilots always speak. AI controllers run every position the player does NOT hold, for BOTH complexes:
//   North/South Tower + Ground, Clearance Delivery, ATIS, SoCal. The player's own complex+role is the only thing left to the player.
import {phon} from '../data/traffic.js';import {rn,NM} from '../sim/world.js';
export function attachAI(w){const role=w.role,P=(ch,a,t,d=0)=>w.after(d,()=>w.say(ch,'pil',a,t)),C=(ch,a,t,d=0)=>w.after(d,()=>w.say(ch,'ctl',a,t));
  const mine=a=>a.cx===w.pc,aiGnd=a=>role!='GC'||!mine(a),aiTwr=a=>role!='LC'||!mine(a),aiApp=role!='APP';
  const via=r=>r.length?'taxi via '+r.map(phon).join(', '):'taxi direct',pickOf=a=>a[Math.floor(Math.random()*a.length)];
  const atis=()=>{w.say('ATIS','ctl',null,w.atisText(false));w.say('ATISD','ctl',null,w.atisText(true));w.after(150,atis)};w.after(2,atis);
  // ---- pilots (always) ----
  w.on('spawn_arr',a=>{P('APP',a,role=='APP'?`SoCal Approach, {cs}, with you, descending ${Math.round(a.y*3.281/1000)*1000}`:'SoCal Approach, {cs}, with you, descending 3000');if(aiApp)C('APP',a,'{cs}, SoCal Approach, roger, expect I L S runway '+rn(w.cfg.arr),3)});
  w.on('gnd_req',a=>{const G=w.chG,sid=pickOf(['Sadde Six','Loop Six','Dume Four']),sq=1000+Math.floor(Math.random()*6000);
    P('CLD',a,`Los Angeles Clearance, {cs}, gate ${a.gate.ref}, information Bravo, request I F R clearance to ${a.dest}`,.5);
    C('CLD',a,`{cs}, Los Angeles Clearance, cleared to ${a.dest} via the ${sid} departure, climb via S I D, squawk ${sq}`,3);
    P('CLD',a,`Cleared to ${a.dest} via the ${sid} departure, squawk ${sq}, {cs}`,6.5);
    P(G,a,`Los Angeles Ground, {cs}, gate ${a.gate.ref}, request pushback`,9);
    if(aiGnd(a)){C(G,a,'{cs}, Los Angeles Ground, pushback approved, face west',12);P(G,a,'Pushback approved, face west, {cs}',14);w.after(13,()=>w.push(a))}});
  w.on('pushed',a=>{const G=w.chG;P(G,a,'Ground, {cs}, pushback complete, ready to taxi',1);
    if(aiGnd(a))w.after(3,()=>{w.use(a.cx);const r=w.taxiTo(a,w.holdPoint()),t=`runway ${rn(w.cfg.dep)}, ${via(r)}, hold short of runway ${rn(w.cfg.dep)}`;C(G,a,'{cs}, Ground, '+t);P(G,a,t+', {cs}',4)})});
  w.on('gnd_arr',a=>{const G=w.chG;a.gate=a.gate||w.gate(a.p);P(G,a,`Los Angeles Ground, {cs}, clear of runway ${rn(w.cfg.arr)}, request taxi to gate ${a.gate.ref}`,2);
    if(aiGnd(a))w.after(6,()=>{const r=w.taxiTo(a,a.gate.pt),cr=w.routeCrosses(a);C(G,a,`{cs}, Ground, ${via(r)} to gate ${a.gate.ref}${cr.length?', hold short of runway '+cr.join(' and '):''}`);P(G,a,`${via(r)}, gate ${a.gate.ref}, {cs}`,4)})});
  w.on('hold_arr',a=>{const G=w.chG,F=w.cfg.freqs;if(role=='GC'&&mine(a))P(G,a,`Ground, {cs}, holding short runway ${rn(w.cfg.dep)}`,1);
    if(aiGnd(a)){C(G,a,`{cs}, contact Tower ${F.twr}`);P(G,a,`Tower ${F.twr}, {cs}`,3);w.after(6,()=>w.toTowerDep(a))}});
  w.on('cross_ai',(a,r)=>{const ch=w.cxs[r.cx].chT,n=rn(r.ids[1]);P(ch,a,`Tower, {cs}, holding short runway ${n}, request crossing`);
    const tryX=()=>{if(w.busy(r,a))return w.after(3,tryX);C(ch,a,`{cs}, runway ${n}, cross`);P(ch,a,`Cross runway ${n}, {cs}`,3);w.after(4,()=>{w.auth.add(a.id+':'+r.key);a.req=0})};w.after(4,tryX)});
  // ---- AI Tower (both complexes, except the one the player works) ----
  {const run=()=>{w.ai=true;for(const a of w.ac){if(a.at>w.t||!aiTwr(a))continue;const X=w.cxs[a.cx];let k=null;
      if(a.k=='A'&&a.st=='FINAL'&&!a.cl&&a.s>-5*NM&&!w.busy(X.arrR,a))k='C';else if(a.st=='EXIT'&&a.vac)k='H';else if(a.k=='D'&&a.st=='HOLD'&&a.rdy)k='L';else if(a.st=='LINEUP')k='T';
      else if(a.k=='D'&&a.st=='CLIMB'&&a.y>150)k='S';else if(a.emg&&a.st=='CLIMB'&&!a.ack&&w.t-a.emgT>8)k='M';
      if(k){w.cmd(k,a);a.at=w.t+5}}
      for(const v of w.veh){if(v.st!='REQ'||(role=='LC'&&v.r.cx===w.pc))continue;const r=v.r;
        if(!w.busy(r,{k:'D'})&&!w.ac.some(a=>r.isArr&&a.cx===r.cx&&['FINAL','INBOUND','HAND','ENR'].includes(a.st)&&(a.s||-1e9)>-6*NM)&&!w.ac.some(a=>r.isDep&&a.cx===r.cx&&['LINEUP','ROLL','TAXILU'].includes(a.st)))w.inspect(v)}
      w.ai=false;w.after(2,run)};w.after(3,run)}
  // ---- AI SoCal Approach/Departure ----
  if(role!='APP'){
    w.on('near_final',a=>{const T=w.cfg.freqs.twr;C('APP',a,`{cs}, 9 miles from the threshold, contact Los Angeles Tower ${T}`);P('APP',a,`Tower ${T}, {cs}`,4);w.after(7,()=>w.toTower(a))});
    w.on('go_around',a=>C('APP',a,'{cs}, SoCal Approach, roger, fly heading 2 5 0, climb and maintain 3000, vectors for sequence',6));
    w.on('dep_handoff',a=>{P('DEP',a,'SoCal Departure, {cs}, passing 2000, climbing 5000',3);C('DEP',a,'{cs}, SoCal Departure, radar contact, climb and maintain 1 0 thousand',7);C('DEP',a,'{cs}, turn left heading 2 2 0',20);P('DEP',a,'Left heading 2 2 0, {cs}',23)})}
}
