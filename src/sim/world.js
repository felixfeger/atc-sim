// Pure simulation (no DOM). Runway ops use each runway's real frame: s = metres along landing direction from threshold, l = lateral (right +).
import {TYPES,cs,csT,fl,phon} from '../data/traffic.js';
import {Weather} from './weather.js';
export const NM=1852,GS=Math.tan(3*Math.PI/180);
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const frame=(ap,id)=>{const e=ap.ends[id],d=e.dir;return{T:e.T,d,n:[-d[1],d[0]],len:e.len,w:e.w}};
export const toWorld=(f,s,l)=>[f.T[0]+f.d[0]*s+f.n[0]*l,f.T[1]+f.d[1]*s+f.n[1]*l];
export const toFrame=(f,p)=>{const x=p[0]-f.T[0],z=p[1]-f.T[1];return{s:x*f.d[0]+z*f.d[1],l:x*f.n[0]+z*f.n[1]}};
export const rn=id=>id.replace(/^0/,'').replace('R',' right').replace('L',' left').replace('C',' center');
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
export class World{
  constructor(ap,g,cfg,dif=1,wx=new Weather('clear',12),role='LC',pc='N'){Object.assign(this,{ap,g,cfg,base:cfg,dif,wx,role,pc,cx:pc,chT:'TWR',chG:'GND',tot:{N:{land:0,ho:0,ga:0},S:{land:0,ho:0,ga:0}},ai:false,sep:{},veh:[],te:480,ti:420,events:true,emg:null,last:{},cmdN:0,t:0,nid:1,ac:[],tm:[],hs:{},auth:new Set(),stat:{land:0,dep:0,ga:0,ho:0,cross:0,gcDep:0,gcArr:0,los:0},score:0,onMsg:()=>{}});
    this.cxs={};for(const [k,x] of Object.entries(cfg.complexes)){if(!ap.ends[x.arr]||!ap.ends[x.dep])continue;const arrR=ap.rwys.find(r=>r.ids.includes(x.arr)),depR=ap.rwys.find(r=>r.ids.includes(x.dep));
      if(!arrR||!depR)continue;arrR.cx=depR.cx=k;arrR.isArr=true;depR.isDep=true;
      this.cxs[k]={k,fa:frame(ap,x.arr),fd:frame(ap,x.dep),arrR,depR,chT:x.chT,chG:x.chG,cfg:{...cfg,arr:x.arr,dep:x.dep,exitSide:x.exitSide,holdSide:x.holdSide,freqs:{...cfg.freqs,twr:cfg.freqs[x.twr],gnd:cfg.freqs[x.gnd]}}}}
    if(!this.cxs[pc])this.pc=pc=Object.keys(this.cxs)[0];
    this.D=[{a:90,d:100},{a:70,d:70},{a:50,d:45}][dif];this._ta={N:3,S:8};this._td={N:2,S:6};
    for(const r of ap.rwys){r.f=frame(ap,r.ids[1]);r.player=r.cx===pc}this.use(pc)}
  use(k){const X=this.cxs[k||this.pc];this.cx=X.k;this.fa=X.fa;this.fd=X.fd;this.arrR=X.arrR;this.depR=X.depR;this.cfg=X.cfg;this.chT=X.chT;this.chG=X.chG;return X}
  get ta(){return this._ta.N}set ta(v){for(const k in this._ta)this._ta[k]=v}get td(){return this._td.N}set td(v){for(const k in this._td)this._td[k]=v}
  holds(){return Object.keys(this.cxs).map(k=>{this.use(k);return this.holdPoint()})}
  on(e,f){(this.hs[e]??=[]).push(f)} emit(e,...a){(this.hs[e]||[]).forEach(f=>f(...a))}
  after(s,f){this.tm.push({t:this.t+s,f})}
  say(ch,who,a,text){this.onMsg({t:this.t,ch,who,a,text:a?text.replaceAll('{cs}',cs(a)):text,disp:a?text.replaceAll('{cs}',csT(a)):text})}
  hdg(f){return(Math.atan2(f.d[0],-f.d[1])*180/Math.PI+360)%360}
  hw(f){const w=this.wx.wind;return(w.spd+w.gust/2)*Math.cos((w.dir-this.hdg(f))*Math.PI/180)}
  windTxt(){const w=this.wx.wind;return `wind ${String(w.dir).padStart(3,'0')} at ${w.spd}`+(w.gust?`, gusting ${w.spd+w.gust}`:'')}
  atisText(dep){const N=this.cxs.N.cfg,S=this.cxs.S&&this.cxs.S.cfg,l=String.fromCharCode(65+Math.floor(this.t/600)%26),j=(a,b)=>S?rn(a)+' and '+rn(b):rn(a);return this.wx.atis(l,j(N.arr,S&&S.arr),j(N.dep,S&&S.dep),dep)}
  routeCrosses(a){const s=new Set();let p=a.p;for(const q of a.path){const h=this.segHit(p,q);if(h)s.add(rn(h.r.ids[1]));p=q}return[...s]}
  pil(a,t,d=1.5){const ch=this.chT;this.after(d,()=>this.say(ch,'pil',a,t))}
  mk(k,type,ex){return{cx:this.cx,id:this.nid++,type,al:pick(TYPES[type].al),num:Math.floor(rnd(11,999)),k,voice:Math.floor(rnd(0,20)),s:0,l:0,y:0,v:0,p:[0,0],h:[1,0],...ex}}
  gate(near){const used=new Set(this.ac.map(a=>a.gate&&a.gate.ref));let g=this.ap.gates.filter(x=>!used.has(x.ref));if(!g.length)g=this.ap.gates;if(near)g=[...g].sort((p,q)=>dist(p.pt,near)-dist(q.pt,near)).slice(0,8);return pick(g)}
  holdPoint(){return toWorld(this.fd,-40,this.cfg.holdSide*this.cfg.holdOffset)}
  spawnArr(nm,cx){cx=cx||this.pc;this.use(cx);if(this.role=='APP'&&!nm)return this.spawnArrF(undefined,undefined,undefined,undefined,undefined,cx);const ty=pick(Object.keys(TYPES)),a=this.mk('A',ty,{st:'INBOUND',s:-(nm||rnd(12.5,14))*NM});a.v=TYPES[ty].vr;a.y=-a.s*GS+15;a.p=toWorld(this.fa,a.s,0);a.h=this.fa.d;this.ac.push(a);this.emit('spawn_arr',a);return a}
  clock(){const h=this.wx.h|0,m=Math.floor((this.wx.h%1)*60);return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')}
  spawnDep(cx){cx=cx||this.pc;this.use(cx);if(this.ac.filter(a=>a.cx==cx&&a.k=='D'&&['PARK','PUSH','PUSHED','TAXI','HOLD','LINEUP','TAXILU'].includes(a.st)).length>=4)return;const g=this.gate(this.holdPoint()),a=this.mk('D',pick(Object.keys(TYPES)),{dest:pick(['San Francisco','Las Vegas','Seattle','Denver','Chicago','Tokyo','New York']),st:'PARK',p:[...g.pt],gate:g,h:g.dir?[-g.dir[0],-g.dir[1]]:[1,0]});this.ac.push(a);this.emit('gnd_req',a);return a}
  push(a){a.st='PUSH';a.pt=0;a.pdir=a.gate.dir||[0,1];a.h=[-a.pdir[0],-a.pdir[1]]}
  toTower(a){this.use(a.cx);a.st='FINAL';this.say(this.chT,'pil',a,`Los Angeles Tower, {cs}, ${Math.max(1,Math.round(-a.s/NM))} mile final, runway ${rn(this.cfg.arr)}`)}
  toTowerDep(a){this.use(a.cx);a.rdy=1;this.say(this.chT,'pil',a,`Los Angeles Tower, {cs}, holding short runway ${rn(this.cfg.dep)}, ready for departure`)}
  smooth(P,rad=16){const out=[];for(let i=1;i<P.length-1;i++){const V=P[i],p=P[i-1],n=P[i+1],l1=Math.hypot(V[0]-p[0],V[1]-p[1]),l2=Math.hypot(n[0]-V[0],n[1]-V[1]);if(l1<.5||l2<.5)continue;const ui=[(V[0]-p[0])/l1,(V[1]-p[1])/l1],uo=[(n[0]-V[0])/l2,(n[1]-V[1])/l2];
    if(ui[0]*uo[0]+ui[1]*uo[1]>.94){out.push(V);continue}const r=Math.min(rad,l1*.45,l2*.45),A=[V[0]-ui[0]*r,V[1]-ui[1]*r],C=[V[0]+uo[0]*r,V[1]+uo[1]*r];out.push(A,[.25*A[0]+.5*V[0]+.25*C[0],.25*A[1]+.5*V[1]+.25*C[1]],C)}
    out.push(P[P.length-1]);return out}
  exitNode(a){const f=this.fa,hw=this.arrR.w/2,sg=Math.sign(this.cfg.exitSide);let best=null,m=1e18;for(const [k,p] of this.g.n){const q=toFrame(f,p);if(Math.sign(q.l)!=sg||Math.abs(q.l)<hw+3||Math.abs(q.l)>hw+260||q.s<a.s-80||q.s>a.s+900)continue;const d=dist(a.p,p);if(d<m){m=d;best=k}}return best}
  taxiTo(a,target,alt){const k1=(a.k=='A'&&a.st=='GND'&&this.exitNode(a))||this.g.nearest(a.p,a.st=='PUSHED'&&a.gate?this.g.nearest(a.gate.pt):null),k2=this.g.nearest(target);let r=k1&&k2?this.g.route(k1,k2):null;if(alt&&r&&r.pts.length>3){const r2=this.g.route(k1,k2,new Set([this.g.nearest(r.pts[r.pts.length>>1])]));if(r2)r=r2}a.hold=0;a.direct=!r;a.path=this.smooth([[...a.p],...(r?r.pts:[]),target]);a.pi=0;a.st='TAXI';a.sp=12;a.segI=-1;a.req=0;return r?r.refs:[]}
  inR(p,r){const q=toFrame(r.f,p);return q.s>-20&&q.s<r.f.len+20&&Math.abs(q.l)<r.w/2+12}
  occ(b,r){if(!this.inR(b.p,r))return false;if(b.st=='EXIT')return Math.abs(toFrame(r.f,b.p).l)<14;return true}
  landBlock(a){const r=this.arrR;if(this.veh.some(v=>v.st=='INSP'&&v.r===r))return true;return this.ac.some(b=>b!==a&&b.y<8&&b.st!='PARK'&&b.st!='PUSH'&&b.st!='GA'&&this.occ(b,r)&&!(b.st=='ROLL'&&b.s>1000))}
  lineupOk(a){const r=this.depR;if(this.veh.some(v=>v.st=='INSP'&&v.r===r))return false;if(this.ac.some(b=>b!==a&&b.cx===a.cx&&(b.st=='TAXILU'||b.st=='LINEUP')))return false;return !this.ac.some(b=>b!==a&&b.y<8&&b.st!='PARK'&&b.st!='PUSH'&&this.occ(b,r)&&!(b.st=='ROLL'&&(b.y>3||b.s>250)))}
  takeoffOk(a){const r=this.depR,sa=a.st=='HOLD'?toFrame(this.fd,a.p).s:a.s;if(this.veh.some(v=>v.st=='INSP'&&v.r===r))return false;return !this.ac.some(b=>b!==a&&b.y<8&&b.st!='PARK'&&b.st!='PUSH'&&this.occ(b,r)&&!(b.st=='ROLL'&&b.s>sa&&(b.rot||b.s>1800)))}
  startLineup(a,cleared){const q=toFrame(this.fd,a.p);a.cv=[[q.s,q.l],[q.s,q.l*.3],[-25,0],[20,0]];a.u=0;a.cleared=cleared;a.st='TAXILU';a.v=Math.max(a.v||0,0);a.rot=0}
  busy(r,x){return this.veh.some(v=>v.st=='INSP'&&v.r===r)||this.ac.some(b=>b!==x&&((b.y<8&&b.st!='PARK'&&b.st!='PUSH'&&b.st!='GA'&&this.occ(b,r))||(r.isArr&&b.cx===r.cx&&b.k=='A'&&b.st=='FINAL'&&b.cl&&b.s>-(this.wx.vis<1?2.5:1.5)*NM&&(x.k!='A'||b.s>x.s))))}
  segHit(p0,p1){const L=dist(p0,p1);if(L<1)return null;let best=null;for(const r of this.ap.rwys){let d1=-1,d2=-1;for(let d=0;d<=L;d+=6){const q=[p0[0]+(p1[0]-p0[0])*d/L,p0[1]+(p1[1]-p0[1])*d/L];if(this.inR(q,r)){if(d1<0)d1=d;d2=d}}if(d1>=0&&(!best||d1<best.d1))best={r,d1,d2}}return best}
  blocked(a,dir){return this.ac.some(b=>{if(b===a||!['TAXI','HOLD','PARK','GATE','PUSH','PUSHED'].includes(b.st))return false;const d=dist(a.p,b.p);return d<40&&d>.1&&((b.p[0]-a.p[0])*dir[0]+(b.p[1]-a.p[1])*dir[1])/d>.7})}
  crossReq(a,r){if(r.player&&this.role!='APP')this.say(this.role=='LC'?this.chT:this.chG,'pil',a,`Los Angeles Tower, {cs}, holding short runway ${rn(r.ids[1])}, request crossing`);else this.emit('cross_ai',a,r)}
  ga(a,why){a.st='GA';a.cl=0;this.cnt('ga');if(why!='tower instruction'&&this.role!='GC')this.sc(-100);this.say(this.chT,'pil',a,'{cs}, going around');this.emit('go_around',a);{const cx=a.cx;this.after(70,()=>this.spawnArr(0,cx))}}
  step(dt){this.t+=dt;this.wx.update(this.t);const due=this.tm.filter(x=>x.t<=this.t);this.tm=this.tm.filter(x=>x.t>this.t);due.forEach(x=>x.f());
    if(this.events){this.te-=dt;this.ti-=dt;
      if(this.te<=0&&!this.emg){const c=this.ac.filter(a=>a.k=='D'&&((a.st=='CLIMB'&&a.y>200&&a.s<7000)||(this.role=='APP'&&a.st=='DEPF'&&a.y<1300)));if(c.length){this.declareEmergency(pick(c));this.te=720+rnd(0,300)}else this.te=15}
      if(this.ti<=0&&!this.veh.length){{const X=this.cxs[pick(Object.keys(this.cxs))];this.spawnInspection(pick([X.arrR,X.depR]))};this.ti=480+rnd(0,240)}}
    if(this.emg&&(this.emg.dead||!this.ac.includes(this.emg)||['EXIT','GND','TAXI','GATE'].includes(this.emg.st)))this.emg=null;this.vehUpd(dt);
    for(const k of Object.keys(this.cxs)){this._ta[k]-=dt;this._td[k]-=dt;if(this._ta[k]<=0){if(this.emg)this._ta[k]=20;else{this.spawnArr(0,k);this._ta[k]=this.D.a*rnd(.85,1.2)}}if(this._td[k]<=0){this.spawnDep(k);this._td[k]=this.D.d*rnd(.85,1.2)}}
    for(const a of this.ac)this.upd(a,dt);this.sepCheck();this.ac=this.ac.filter(a=>!a.dead)}
  sc(n){if(this.ai)return;if(this.role!='APP'&&this.cx!==this.pc)return;this.score+=n}
  cnt(k){this.tot[this.cx][k]++;if(this.role=='APP'||this.cx===this.pc)this.stat[k]++}
  sepCheck(){const FR=['ENR','DEPF','CTR'],F=this.ac.filter(a=>[...FR,'INBOUND','HAND','CLIMB','SOCAL','GA'].includes(a.st)&&a.y>150);
    for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const p=F[i],q=F[j];if(!FR.includes(p.st)&&!FR.includes(q.st))continue;if(dist(p.p,q.p)<3*NM&&Math.abs(p.y-q.y)<305){const k=p.id+'-'+q.id;p.conf=q.conf=this.t;if(!(this.sep[k]>this.t)){this.stat.los++;this.sc(-50)}this.sep[k]=this.t+60}}}
  spawnArrFrame(snm=32,l=5500,alt=11000,hd){this.use(this.pc);return this.spawnArrF(0,0,alt,hd??this.hdg(this.fa),toWorld(this.fa,-snm*NM,l),this.pc)}
  spawnArrF(brg=[40,90,140][Math.floor(Math.random()*3)],nm=38,alt=11000,hd0,pos,cx){cx=cx||pick(Object.keys(this.cxs));this.use(cx);const ty=pick(Object.keys(TYPES)),b=brg*Math.PI/180,hd=hd0??(brg+180)%360,a=this.mk('A',ty,{cx,st:'ENR',hd,ias:250,y:alt/3.281,p:pos||[Math.sin(b)*nm*NM,-Math.cos(b)*nm*NM],tgt:{hd,alt:alt/3.281,spd:250}});a.h=[Math.sin(hd*Math.PI/180),-Math.cos(hd*Math.PI/180)];a.v=129;this.ac.push(a);this.emit('spawn_arr',a);return a}
  toFree(a){this.use(a.cx);a.st='DEPF';a.hd=this.hdg(this.fd);a.ias=Math.max(150,a.v*1.944);a.tgt={hd:a.hd,alt:914,spd:210};this.after(1.5,()=>this.say('DEP','pil',a,'SoCal Departure, {cs}, passing 1500, climbing 3000'))}
  fly(a,dt){const t=a.tgt,fa=this.fa;if(a.auto){if(a.wp&&a.wp.length){const q=a.wp[0],dx=q[0]-a.p[0],dz=q[1]-a.p[1];if(Math.hypot(dx,dz)<2500)a.wp.shift();else t.hd=(Math.atan2(dx,-dz)*180/Math.PI+360)%360}else t.hd=this.hdg(fa)}const d=((t.hd-a.hd+540)%360)-180;a.hd=(a.hd+Math.sign(d)*Math.min(Math.abs(d),3*dt)+360)%360;
    a.ias+=Math.sign(t.spd-a.ias)*Math.min(Math.abs(t.spd-a.ias),2*dt);const dy=t.alt-a.y;a.y+=Math.sign(dy)*Math.min(Math.abs(dy),(dy>0?12:9)*dt);
    const gs=a.ias*.514*(1+a.y/3400*.12),r=a.hd*Math.PI/180;a.h=[Math.sin(r),-Math.cos(r)];a.p=[a.p[0]+a.h[0]*gs*dt,a.p[1]+a.h[1]*gs*dt];a.v=gs;const dc=Math.hypot(a.p[0],a.p[1]);
    if(a.st=='ENR'){if(a.cl_ils){const q=toFrame(fa,a.p),dh=Math.abs(((a.hd-this.hdg(fa)+540)%360)-180),g=-q.s*GS+15;
        if(q.s>-25*NM&&q.s<-6*NM&&Math.abs(q.l)<25*(-q.s-5*NM)/75&&dh<45&&a.y<=g+200&&a.ias<=200){a.st='INBOUND';a.s=q.s;a.l=q.l;a.v=a.ias*.514;this.say('APP','pil',a,'{cs}, established on the localizer runway '+rn(this.cfg.arr))}}
      if(dc>62*NM){this.sc(-100);a.dead=1}}
    else if(a.st=='DEPF'&&dc>45*NM){this.sc(-50);a.dead=1}}
  declareEmergency(a){this.use(a.cx);this.emg=a;a.emg=1;a.emgT=this.t;const why=pick(['engine failure','hydraulic failure','a medical emergency','a bird strike']),dep=a.st=='DEPF';a.why=why;this.emit('emergency',a);
    this.say(dep?'DEP':this.chT,'pil',a,`Mayday, mayday, mayday, Los Angeles ${dep?'Departure':'Tower'}, {cs}, ${why}, request immediate return to LAX`)}
  startReturn(a){this.use(a.cx);const f=this.fa,fromFree=a.st=='DEPF';a.st='ENR';a.k='A';a.hd=fromFree?a.hd:this.hdg(this.fd);a.ias=Math.max(150,a.v*1.944);a.cl_ils=1;a.auto=1;a.tgt={hd:a.hd,alt:457,spd:180};a.wp=[toWorld(f,6000,6500),toWorld(f,-9000,6500),toWorld(f,-22000,3500)];a.v=a.ias*.514}
  stageClimb(cx){this.use(cx||this.pc);const d=this.mk('D','B738',{st:'CLIMB',s:2500,l:0,y:300,v:90,rdy:1});d.p=toWorld(this.fd,2500,0);d.h=this.fd.d;this.ac.push(d);return d}
  stageRoll(){this.use(this.pc);const d=this.mk('D','B738',{st:'ROLL',s:20,l:0,v:25,rdy:1});d.p=toWorld(this.fd,20,0);d.h=this.fd.d;this.ac.push(d);return d}
  stageDepF(){const d=this.stageClimb();d.y=450;this.toFree(d);return d}
  spawnInspection(r){this.use(r.cx);const side=r.isArr?1:-1,f=r.f,v={id:this.nid++,k:'V',name:'Airport Operations 1',st:'REQ',r,edge:side*(r.w/2+55),t0:this.t,u:0,dir:1};v.p=toWorld(f,-60,v.edge);v.h=f.d;this.veh.push(v);this.emit('inspect_req',v);
    this.say(this.chT,'pil',null,`Los Angeles Tower, Airport Operations 1, holding short runway ${rn(r.ids[1])}, request runway inspection`);return v}
  inspect(v){v=v||this.veh.find(v=>v.st=='REQ'&&v.r.cx===this.pc);if(!v)return;this.use(v.r.cx);const ch=this.chT;if(!this.ai){this.cmdN++;this.last={k:'K',a:null,ok:true}}const r=v.r,n=rn(r.ids[1]);
    this.say(this.chT,'ctl',null,`Airport Operations 1, runway ${n}, cleared onto the runway, inspect and report clear`);
    if(this.busy(r,{k:'D'})||this.ac.some(a=>a.k=='A'&&a.st=='FINAL'&&a.cl&&r.isArr&&a.cx===r.cx)){this.last.ok=false;this.after(2,()=>this.say(ch,'pil',null,`Airport Operations 1, standing by, traffic on runway ${n}`));return}
    v.st='INSP';v.u=0;v.dir=1;this.after(2,()=>this.say(ch,'pil',null,`Cleared onto runway ${n}, Airport Operations 1`))}
  vehUpd(dt){for(const v of this.veh){this.use(v.r.cx);const f=v.r.f,n=rn(v.r.ids[1]);
      if(v.st=='INSP'){v.u+=v.dir*28*dt;v.p=toWorld(f,Math.max(0,Math.min(f.len,v.u)),0);v.h=v.dir>0?f.d:[-f.d[0],-f.d[1]];if(v.u>=f.len)v.dir=-1;if(v.dir<0&&v.u<=0){v.st='CLR';v.ct=0;v.p=toWorld(f,-60,v.edge);this.say(this.chT,'pil',null,`Los Angeles Tower, Airport Operations 1, clear of runway ${n}, ${pick(['runway in good condition','foreign object debris removed'])}`)}}
      else if(v.st=='CLR'){if((v.ct+=dt)>20)v.st='GONE'}
      else if(v.st=='REQ'&&this.t-v.t0>240&&!v.nag){v.nag=1;this.say(this.chT,'pil',null,`Tower, Airport Operations 1, still holding short runway ${n}, standing by`)}}
    this.veh=this.veh.filter(v=>v.st!='GONE')}
  command(k,a,arg){return this.role=='GC'?this.gcmd(k,a,arg):this.role=='APP'?this.acmd(k,a,arg):this.cmd(k,a)}
  gcmd(k,a,arg={}){if(!a)return;this.use(a.cx);this.cmdN++;this.last={k,a,ok:true};const c=this.cfg,F=c.freqs,G=this.chG,ctl=t=>this.say(G,'ctl',a,t),pl=(t,d=1.5)=>this.after(d,()=>this.say(G,'pil',a,t)),no=t=>{this.last.ok=false;pl(t)};
    if(k=='P'){if(a.k!='D'||a.st!='PARK'){ctl('{cs}, pushback approved');return no('Unable, {cs}, not requesting pushback')}ctl('{cs}, pushback approved, face west');pl('Pushback approved, face west, {cs}');this.after(2,()=>this.push(a));this.sc(10)}
    else if(k=='Y'){const g=a.k=='A'&&a.st=='GND',r=a.k=='D'&&a.st=='PUSHED';if(!g&&!r){ctl('{cs}, taxi');return no('Unable, {cs}, say again')}if(g&&!a.gate)a.gate=this.gate(a.p);
      const refs=this.taxiTo(a,g?a.gate.pt:this.holdPoint(),arg.alt),_u=(a.altUsed=!!arg.alt),cr=this.routeCrosses(a),via=refs.length?'taxi via '+refs.map(phon).join(', '):'taxi direct',t=g?`${via} to gate ${a.gate.ref}`:`runway ${rn(c.dep)}, ${via}, hold short of runway ${rn(c.dep)}`;ctl('{cs}, '+t+(cr.length&&g?', hold short of runway '+cr.join(' and '):''));pl(t+', {cs}',4);this.sc(10)}
    else if(k=='D'){if(a.st!='TAXI'){ctl('{cs}, hold position');return no('Unable, {cs}')}a.hold=1;ctl('{cs}, hold position');pl('Holding position, {cs}')}
    else if(k=='R'){if(a.st!='TAXI'){ctl('{cs}, continue taxi');return no('Unable, {cs}')}a.hold=0;ctl('{cs}, continue taxi');pl('Continuing, {cs}')}
    else if(k=='W'){if(a.k!='D'||a.st!='HOLD'||a.rdy){ctl(`{cs}, contact Tower ${F.twr}`);return no('Unable, {cs}')}ctl(`{cs}, contact Tower ${F.twr}`);pl(`Tower ${F.twr}, {cs}`);this.after(5,()=>{this.toTowerDep(a);this.stat.gcDep++;this.sc(50)})}
    else if(k=='X'){const r=a.req;if(!r||a.st!='TAXI'){ctl('{cs}, cross');return no('Unable, {cs}')}if(this.busy(r,a)){ctl('{cs}, hold short, coordinating with Tower');return no('Holding short, {cs}, Tower says runway '+rn(r.ids[1])+' is in use')}
      this.auth.add(a.id+':'+r.key);a.req=0;a.xr=r;ctl(`{cs}, runway ${rn(r.ids[1])}, cross (Tower approved)`);pl(`Cross runway ${rn(r.ids[1])}, {cs}`)}}
  acmd(k,a,arg){if(!a)return;this.use(a.cx);if(k=='M'){this.cmdN++;this.last={k,a,ok:true};if(!a.emg||a.st!='DEPF'){this.last.ok=false;return}a.ack=1;this.say('DEP','ctl',a,`{cs}, roger mayday, cleared to return, expect I L S runway ${rn(this.cfg.arr)}, vectors are yours`);this.after(1.5,()=>this.say('DEP','pil',a,'Cleared to return, {cs}'));return this.startReturn(a)}this.cmdN++;this.last={k,a,ok:true};const F=this.cfg.freqs,fr=['ENR','DEPF','INBOUND'].includes(a.st),ch=a.st=='DEPF'?'DEP':'APP',ctl=t=>this.say(ch,'ctl',a,t),pl=(t,d=1.5)=>this.after(d,()=>this.say(ch,'pil',a,t)),no=t=>{this.last.ok=false;pl(t)};
    if(['V','A','E'].includes(k)&&!['ENR','DEPF'].includes(a.st)){ctl('{cs}, instruction');return no('Unable, {cs}, established on final')}
    if(k=='V'){const h=((Math.round(arg)%360)+360)%360,d=((h-a.hd+540)%360)-180;a.tgt.hd=h;const hs=String(h).padStart(3,'0');ctl(`{cs}, turn ${d>=0?'right':'left'} heading ${hs}`);pl(`Heading ${hs}, {cs}`)}
    else if(k=='A'){const ft=Math.max(1000,Math.min(17000,Math.round(arg/100)*100));ctl(`{cs}, ${ft/3.281*1>a.y?'climb':'descend'} and maintain ${ft}`);a.tgt.alt=ft/3.281;pl(`${ft/3.281>a.y?'Climb':'Descend'} and maintain ${ft}, {cs}`)}
    else if(k=='E'){const v=Math.max(160,Math.min(300,Math.round(arg)));ctl(`{cs}, ${v<a.ias?'reduce':'increase'} speed to ${v}`);a.tgt.spd=v;pl(`Speed ${v}, {cs}`)}
    else if(k=='I'){if(a.st!='ENR'||a.k!='A'){ctl('{cs}, cleared approach');return no('Unable, {cs}')}a.cl_ils=1;a.tgt.spd=Math.min(a.tgt.spd,180);ctl(`{cs}, cleared I L S runway ${rn(this.cfg.arr)} approach, reduce speed to 180`);pl(`Cleared I L S runway ${rn(this.cfg.arr)}, speed 180, {cs}`)}
    else if(k=='T'){if(a.st!='INBOUND'||a.s<-14*NM){ctl(`{cs}, contact Tower ${F.twr}`);return no('Unable, {cs}, not established yet')}ctl(`{cs}, contact Los Angeles Tower ${F.twr}`);pl(`Tower ${F.twr}, {cs}`,2);this.after(5,()=>this.toTower(a));this.sc(100+(a.emg?100:0))}
    else if(k=='O'){if(a.st!='DEPF'){ctl('{cs}, contact Center');return no('Unable, {cs}')}ctl('{cs}, radar service terminated, contact Los Angeles Center');pl('Contact Center, {cs}');a.st='CTR';a.ct=0;a.tgt.alt=Math.max(a.tgt.alt,3050);this.cnt('ho');this.sc(80)}
    void fr}
  upd(a,dt){this.use(a.cx);const fa=this.fa,fd=this.fd,c=this.cfg,t=TYPES[a.type],st=a.st;
    if(st=='INBOUND'||st=='HAND'||st=='FINAL'){a.v=Math.max(t.vr,a.v-1.2*dt);a.s+=Math.max(30,a.v-this.hw(fa)*.514)*dt;const g=Math.max(0,-a.s*GS+15);if(a.y>g)a.y=Math.max(g,a.y-12*dt);if(a.l)a.l-=Math.sign(a.l)*Math.min(Math.abs(a.l),25*dt);a.h=fa.d;
      if(st=='INBOUND'&&this.role!='APP'&&a.s>-9*NM){a.st='HAND';this.emit('near_final',a)}
      if(st=='INBOUND'&&this.role=='APP'&&a.s>-4*NM){this.ga(a,'no tower handoff')}
      if(a.s>-900&&a.s<350&&!a.cl)this.ga(a,'no landing clearance');else if(a.s>-250&&a.s<350&&this.landBlock(a))this.ga(a,'runway occupied');
      else if(a.s>=350){a.st='LANDROLL';a.y=0}a.p=toWorld(fa,a.s,a.l)}
    else if(st=='GA'){a.s+=a.v*dt;a.y+=11*dt;a.p=toWorld(fa,a.s,a.l);if(a.y>350)a.dead=1}
    else if(st=='LANDROLL'){a.s+=Math.max(8,a.v-this.hw(fa)*.514)*dt;a.v=Math.max(14,a.v-(this.wx.rain>.3?2.8:4)*dt);if(a.v<=14&&a.s>900){a.st='EXIT';a.wt=0}a.p=toWorld(fa,a.s,a.l)}
    else if(st=='EXIT'){a.s+=8*dt;a.l=Math.sign(c.exitSide)*Math.min(70,Math.abs(a.l)+12*dt);a.p=toWorld(fa,a.s,a.l);a.v=8;
      if(Math.abs(a.l)>=this.arrR.w/2+12&&!a.vac){a.vac=1;this.say(this.chT,'pil',a,`{cs}, clear of runway ${rn(c.arr)}`)}
      if((a.wt+=dt)>60){this.score-=25;a.st='GND';this.emit('gnd_arr',a)}}
    else if(st=='PUSH'){a.pt+=dt;const m=Math.min(35,3*a.pt);a.p=[a.gate.pt[0]+a.pdir[0]*m,a.gate.pt[1]+a.pdir[1]*m];if(a.pt>12){a.st='PUSHED';this.emit('pushed',a)}}
    else if(st=='ENR'||st=='DEPF')this.fly(a,dt);else if(st=='CTR'){this.fly(a,dt);if((a.ct=(a.ct||0)+dt)>10)a.dead=1}
    else if(st=='TAXI')this.taxi(a,dt);
    else if(st=='GATE'){if((a.gt=(a.gt||0)+dt)>20)a.dead=1}
    else if(st=='TAXILU'){const cv=a.cv,B=u=>{const m=1-u;return[m*m*m*cv[0][0]+3*m*m*u*cv[1][0]+3*m*u*u*cv[2][0]+u*u*u*cv[3][0],m*m*m*cv[0][1]+3*m*m*u*cv[1][1]+3*m*u*u*cv[2][1]+u*u*u*cv[3][1]]},D=u=>{const m=1-u;return[3*m*m*(cv[1][0]-cv[0][0])+6*m*u*(cv[2][0]-cv[1][0])+3*u*u*(cv[3][0]-cv[2][0]),3*m*m*(cv[1][1]-cv[0][1])+6*m*u*(cv[2][1]-cv[1][1])+3*u*u*(cv[3][1]-cv[2][1])]};
      a.v=Math.min(a.cleared?11:7,a.v+2.2*dt);const d0=D(a.u),sp=Math.hypot(d0[0],d0[1])||1;a.u=Math.min(1,a.u+a.v*dt/sp);const q=B(a.u),d1=D(Math.min(.999,a.u));a.s=q[0];a.l=q[1];a.p=toWorld(fd,q[0],q[1]);
      const hv=[fd.d[0]*d1[0]+fd.n[0]*d1[1],fd.d[1]*d1[0]+fd.n[1]*d1[1]],hl=Math.hypot(hv[0],hv[1])||1;a.h=[hv[0]/hl,hv[1]/hl];if(a.u>=1){a.h=fd.d;if(a.cleared&&this.takeoffOk(a)){a.st='ROLL';a.rot=0}else{a.st='LINEUP';a.v=0;a.cleared=false}}}
    else if(st=='LINEUP'){a.p=toWorld(fd,a.s,a.l);a.h=fd.d}
    else if(st=='ABORT'){a.v=Math.max(0,a.v-3.8*dt);a.s+=Math.max(0,a.v-this.hw(fd)*.514)*dt;a.p=toWorld(fd,a.s,a.l);a.h=fd.d;if(a.v<=.2){a.v=0;a.st='ABEXIT';a.wt=0}}
    else if(st=='ABEXIT'){a.wt+=dt;if(a.wt>8){a.s+=3*dt;a.l=Math.sign(c.holdSide)*Math.min(70,Math.abs(a.l)+9*dt);a.v=6;a.p=toWorld(fd,a.s,a.l);if(Math.abs(a.l)>=45){a.v=0;a.st='PUSHED';a.rdy=0;a.rot=0;this.say(this.chT,'pil',a,'{cs}, clear of the runway');this.emit('pushed',a)}}}
    else if(st=='ROLL'){a.v+=t.a*dt;a.s+=Math.max(5,a.v-this.hw(fd)*.514)*dt;if(a.v>=t.vr)a.rot=1;if(a.rot){a.y+=t.c*dt*(a.v/t.to);a.v=Math.min(a.v+.6*dt,t.to+25)}if(a.y>10)a.st='CLIMB';a.p=toWorld(fd,a.s,a.l);a.h=fd.d}
    else if(st=='CLIMB'||st=='SOCAL'){if(st=='CLIMB'&&a.emgT&&!a.ack){if(this.role=='LC'&&a.cx===this.pc&&!a.rep&&this.t-a.emgT>40){a.rep=1;this.say(this.chT,'pil',a,'Mayday, {cs}, say again, we need to return now')}if(this.role=='LC'&&a.cx===this.pc&&this.t-a.emgT>90){a.ack=1;this.sc(-50);this.startReturn(a)}}a.v=Math.min(a.v+.8*dt,st=='CLIMB'?105:115);a.s+=a.v*dt;a.y+=t.c*1.3*dt;a.p=toWorld(fd,a.s,a.l);
      if(st=='SOCAL'&&(a.sw=(a.sw||0)+dt)>40)a.dead=1;
      if(st=='CLIMB'&&a.s>14000){this.score-=50;this.say(this.chT,'pil',a,'Los Angeles Tower, {cs}, passing 4000, still with you');a.st='SOCAL';a.sw=0}}}
  taxi(a,dt){const P=a.path;if(a.pi>=P.length)return this.taxiEnd(a);const wp=P[a.pi];
    if(a.segI!==a.pi){a.segI=a.pi;a.p0=[...a.p];a.trav=0;a.hit=this.segHit(a.p0,wp)}
    const len=dist(a.p0,wp)||1e-6,dir=[(wp[0]-a.p0[0])/len,(wp[1]-a.p0[1])/len];if(a.hold){a.v=0;return}{const cur=Math.atan2(a.h[1],a.h[0]),tg=Math.atan2(dir[1],dir[0]);let dd=tg-cur;dd=Math.atan2(Math.sin(dd),Math.cos(dd));const st=Math.sign(dd)*Math.min(Math.abs(dd),.9*dt);a.h=[Math.cos(cur+st),Math.sin(cur+st)]}
    let base=12*(this.wx.vis<1?.6:this.wx.rain>.3?.85:1);const nx=P[a.pi+1];if(nx){const l2=Math.hypot(nx[0]-wp[0],nx[1]-wp[1])||1,d2=[(nx[0]-wp[0])/l2,(nx[1]-wp[1])/l2];if(dir[0]*d2[0]+dir[1]*d2[1]<.8&&len-a.trav<30)base=Math.min(base,5)}a.sp=a.gate&&dist(a.p,a.gate.pt)<90?Math.min(5,base):base;let step=a.sp*dt;const h=a.hit;
    if(h&&!h.done){const stop=Math.max(0,h.d1-45);if(a.trav<stop&&a.trav+step>stop)step=stop-a.trav;
      if(a.trav>=stop-.01&&!this.auth.has(a.id+':'+h.r.key)){a.v=0;if(!a.req){a.req=h.r;this.crossReq(a,h.r)}return}}
    if(this.blocked(a,dir)){a.bt=(a.bt||0)+dt;if(a.bt<45){a.v=0;return}}else a.bt=0;
    a.v=a.sp;a.trav+=step;const m=Math.min(a.trav,len);a.p=[a.p0[0]+dir[0]*m,a.p0[1]+dir[1]*m];
    {const ins=this.ap.rwys.find(r=>this.inR(a.p,r));if(ins)a.inRw=ins;else if(a.inRw){const r=a.inRw;a.inRw=null;if(this.auth.has(a.id+':'+r.key)){this.auth.delete(a.id+':'+r.key);this.cnt('cross');if(r.player)this.say(this.cxs[r.cx].chT,'pil',a,`{cs}, clear of runway ${rn(r.ids[1])}`)}a.req=0}}
    if(h&&!h.done&&a.trav>h.d2+45){h.done=1;this.auth.delete(a.id+':'+h.r.key);this.cnt('cross');a.req=0}
    if(a.trav>=len)a.pi++}
  taxiEnd(a){a.v=0;if(a.k=='A'&&this.role=='GC'&&a.cx===this.pc){this.stat.gcArr++;this.sc(50)}if(a.gate&&a.gate.dir&&a.k=='A')a.h=[-a.gate.dir[0],-a.gate.dir[1]];if(a.k=='D'){a.st='HOLD';a.h=this.fd.d;this.emit('hold_arr',a)}else{a.st='GATE';a.gt=0}}
  cmd(k,a){if(k=='K')return this.inspect();if(!a)return;this.use(a.cx);const c=this.cfg,F=c.freqs;this.cmdN++;this.last={k,a,ok:true};const no=m=>{this.last.ok=false;this.pil(a,m)},ok=m=>this.pil(a,m);
    const T={L:`{cs}, runway ${rn(c.dep)}, line up and wait`,T:`{cs}, ${this.windTxt()}, runway ${rn(c.dep)}, cleared for takeoff`,C:`{cs}, ${this.windTxt()}, runway ${rn(c.arr)}, cleared to land`,G:'{cs}, go around',H:`{cs}, contact Ground ${F.gnd}`,S:`{cs}, contact SoCal Departure ${F.dep}`,Z:'{cs}, cancel takeoff clearance, stop immediately',M:`{cs}, roger mayday, cleared to return, expect runway ${rn(c.arr)}, turn right`,X:`{cs}, runway ${a.req?rn(a.req.ids[1]):''}, cross`};
    this.say(this.chT,'ctl',a,T[k]);
    if(k=='L'){if(a.st!='HOLD'||!a.rdy)return no('Unable, {cs}, we are not holding short');if(!this.lineupOk(a))return no('{cs}, standing by, runway occupied');this.startLineup(a,false);ok(`Line up and wait runway ${rn(c.dep)}, {cs}`)}
    else if(k=='T'){if(a.st=='LINEUP'){if(!this.takeoffOk(a))return no('{cs}, unable, aircraft on the runway');a.st='ROLL';ok(`Runway ${rn(c.dep)}, cleared for takeoff, {cs}`)}
      else if(a.st=='HOLD'&&a.rdy){if(!this.lineupOk(a)||!this.takeoffOk(a))return no('{cs}, standing by, runway occupied');this.startLineup(a,true);ok(`Runway ${rn(c.dep)}, cleared for takeoff, {cs}`)}
      else if(a.st=='TAXILU'){if(!this.takeoffOk(a))return no('{cs}, unable, aircraft on the runway');a.cleared=true;ok(`Runway ${rn(c.dep)}, cleared for takeoff, {cs}`)}
      else return no('Unable, {cs}, we are not in position')}
    else if(k=='Z'){if(a.st!='ROLL'||a.rot)return no('Unable, {cs}, already airborne');ok('Rejecting takeoff, {cs}');a.st='ABORT';this.sc(-10)}
    else if(k=='C'){if(a.k!='A'||a.st!='FINAL')return no('{cs}, say again, not on your frequency yet');if(this.veh.some(v=>v.st=='INSP'&&v.r===this.arrR))return no('{cs}, unable, vehicle on the runway');a.cl=1;ok(`Runway ${rn(c.arr)}, cleared to land, {cs}`)}
    else if(k=='G'){if(a.k!='A'||a.st!='FINAL')return no('Unable, {cs}');ok('Going around, {cs}');this.ga(a,'tower instruction')}
    else if(k=='H'){if(a.k!='A'||a.st!='EXIT'||!a.vac)return no(a.st=='LANDROLL'?'{cs}, still on the runway':'Unable, {cs}');a.st='GND';this.sc(100+(a.emg?150:0));this.cnt('land');ok(`Ground ${F.gnd}, {cs}`);this.emit('gnd_arr',a)}
    else if(k=='S'){if(a.k!='D'||a.st!='CLIMB'||a.y<120)return no('{cs}, we are not airborne yet');a.sw=0;if(this.role=='APP')this.toFree(a);else{a.st='SOCAL';this.sc(80);this.cnt('ho')}ok(`SoCal Departure ${F.dep}, {cs}`);this.emit('dep_handoff',a)}
    else if(k=='M'){if(!a.emg||a.st!='CLIMB')return no('Unable, {cs}');a.ack=1;ok(`Roger mayday, {cs}, turning right, runway ${rn(c.arr)}`);this.startReturn(a)}
    else if(k=='X'){const r=a.req;if(!r||a.st!='TAXI')return no('Unable, {cs}');if(this.busy(r,a))return no('{cs}, holding short, runway occupied');this.auth.add(a.id+':'+r.key);a.req=0;a.xr=r;ok(`Cross runway ${rn(r.ids[1])}, {cs}`)}}
  save(){return JSON.parse(JSON.stringify({role:this.role,wx:{p:this.wx.preset,h:this.wx.h},t:this.t,score:this.score,stat:this.stat,dif:this.dif,ta:this.ta,td:this.td,nid:this.nid,auth:[...this.auth],ac:this.ac.map(a=>({...a,hit:undefined,xr:undefined,req:a.req?a.req.key:0}))}))}
  restore(d){if(d.wx){this.wx.set(d.wx.p,d.wx.h);this.wx.h0=d.wx.h-d.t/120}Object.assign(this,{t:d.t,score:d.score,stat:d.stat,ta:d.ta,td:d.td,nid:d.nid,auth:new Set(d.auth),tm:[],ac:d.ac});
    for(const a of this.ac){a.segI=-1;if(a.req)a.req=this.ap.rwys.find(r=>r.key==a.req)||0;if(a.st=='PUSH'){a.st='PARK';this.emit('gnd_req',a)}if(a.st=='HAND')this.toTower(a);if(a.st=='GND')this.emit('gnd_arr',a)}}}
