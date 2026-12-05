// Two 2D radar scopes. Air radar: airborne traffic around the field. Ground radar: surface movement (all aircraft on the ground).
import {NM} from '../sim/world.js';import {fl,TYPES} from '../data/traffic.js';import {onFreq} from './advice.js';
const fit=(cv)=>{const d=Math.min(2,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(cv.width!=w*d||cv.height!=h*d){cv.width=w*d;cv.height=h*d;return true}return false};
const airborne=a=>a.y>20||['GA','CLIMB','SOCAL','INBOUND','HAND','FINAL'].includes(a.st)&&a.y>8;
const dims=o=>o.fixed?[o.cv.width/2.2,o.cv.height/2.2,2.2]:[o.cv.clientWidth,o.cv.clientHeight,Math.min(2,devicePixelRatio||1)];
export class AirRadar{
  constructor(cv,w,pick){this.cv=cv;this.w=w;this.rng=20;this.hit=[];this.trail=new Map();this.lt=-9;cv.addEventListener('click',e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let b=null,m=26;for(const h of this.hit){const d=Math.hypot(h.x-x,h.y-y);if(d<m){m=d;b=h.a}}pick(b)})}
  draw(sel,t){const cv=this.cv,w=this.w;if(!this.fixed)fit(cv);const [W,H,d]=dims(this),g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);const cx=W/2,cy=H/2,R=Math.min(W,H)/2-6,k=R/(this.rng*NM);
    g.fillStyle='#04140d';g.fillRect(0,0,W,H);g.strokeStyle='#145a3a';g.fillStyle='#2e9a66';g.font='11px ui-monospace,monospace';g.lineWidth=1;
    for(let i=1;i<=4;i++){g.beginPath();g.arc(cx,cy,R*i/4,0,7);g.stroke();g.fillText(Math.round(this.rng*i/4)+' nm',cx+4,cy-R*i/4+11)}
    g.beginPath();g.moveTo(cx-R,cy);g.lineTo(cx+R,cy);g.moveTo(cx,cy-R);g.lineTo(cx,cy+R);g.stroke();g.fillText('N',cx-3,cy-R+12);
    g.strokeStyle='#8fe7b8';g.lineWidth=2;for(const r of w.ap.rwys){g.beginPath();g.moveTo(cx+r.a[0]*k,cy+r.a[1]*k);g.lineTo(cx+r.b[0]*k,cy+r.b[1]*k);g.stroke()}
    g.setLineDash([5,5]);g.lineWidth=1;g.strokeStyle='#3fae7a';for(const id of Object.values(w.cxs).flatMap(x=>[x.cfg.arr,x.cfg.dep])){const f=w.ap.ends[id],L=this.rng*NM;g.beginPath();g.moveTo(cx+f.T[0]*k,cy+f.T[1]*k);g.lineTo(cx+(f.T[0]-f.dir[0]*L)*k,cy+(f.T[1]-f.dir[1]*L)*k);g.stroke()}g.setLineDash([]);
    const sw=(t*1.3)%(2*Math.PI);g.strokeStyle='rgba(80,255,160,.35)';g.lineWidth=2;g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+R*Math.sin(sw),cy-R*Math.cos(sw));g.stroke();
    this.hit=[];const rec=w.t-this.lt>3;if(rec)this.lt=w.t;
    for(const a of w.ac){if(!airborne(a)){this.trail.delete(a.id);continue}const x=cx+a.p[0]*k,y=cy+a.p[1]*k;if(Math.hypot(x-cx,y-cy)>R+30)continue;
      let tr=this.trail.get(a.id);if(!tr)this.trail.set(a.id,tr=[]);if(rec){tr.push([a.p[0],a.p[1]]);if(tr.length>6)tr.shift()}
      const own=onFreq(a,w.role,w.pc),s=a===sel,c=s?'#ffffff':a.conf>w.t-2?'#ff5a4d':a.emg?'#ffb02e':own?'#4cc3ff':'#5fe39b';g.fillStyle=c;g.strokeStyle=c;g.globalAlpha=.45;for(const q of tr){g.fillRect(cx+q[0]*k-1.5,cy+q[1]*k-1.5,3,3)}g.globalAlpha=1;
      g.lineWidth=1.5;g.strokeRect(x-4,y-4,8,8);g.beginPath();g.moveTo(x,y);g.lineTo(x+a.h[0]*16,y+a.h[1]*16);g.stroke();
      g.font='bold 11px ui-monospace,monospace';g.fillText(fl(a),x+9,y-6);g.font='11px ui-monospace,monospace';g.fillText(String(Math.round(a.y*3.281/100)).padStart(3,'0')+' '+String(Math.round(a.v*1.944)).padStart(3,'0'),x+9,y+6);if(a.tgt&&own)g.fillText('→'+String(Math.round(a.tgt.alt*3.281/100)).padStart(3,'0')+' H'+String(Math.round(a.tgt.hd)).padStart(3,'0')+' S'+Math.round(a.tgt.spd),x+9,y+18);if(s){g.strokeRect(x-9,y-9,18,18)}
      this.hit.push({a,x,y})}
    g.fillStyle='#2e9a66';g.fillText('Blue = your frequency · Green = other controllers · block: ALT(100ft) SPD(kt)',6,H-6)}}
export class GroundRadar{
  constructor(cv,w,pick){this.cv=cv;this.w=w;this.pick=pick;this.hit=[];this.dirty=true;this.v=null;this.off=document.createElement('canvas');
    let drag=null;cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,vx:this.v.cx,vz:this.v.cz,m:0};cv.setPointerCapture(e.pointerId)});
    cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.m=Math.max(drag.m,Math.hypot(dx,dy));if(drag.m>4){this.v.cx=drag.vx-dx/this.v.k;this.v.cz=drag.vz-dy/this.v.k;this.dirty=true}});
    cv.addEventListener('pointerup',e=>{if(drag&&drag.m<=4){const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let b=null,m=22;for(const h of this.hit){const d=Math.hypot(h.x-x,h.y-y);if(d<m){m=d;b=h.a}}pick(b)}drag=null});
    cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect(),v=this.v,mx=e.clientX-r.left-cv.clientWidth/2,my=e.clientY-r.top-cv.clientHeight/2,f=e.deltaY<0?1.25:.8,nk=Math.max(.02,Math.min(3,v.k*f));v.cx+=mx/v.k-mx/nk;v.cz+=my/v.k-my/nk;v.k=nk;this.dirty=true},{passive:false})}
  reset(){const ps=[];this.w.ap.rwys.filter(r=>r.player).forEach(r=>ps.push(r.a,r.b));ps.push(...this.w.holds().slice(0,1));let a=1e9,A=-1e9,b=1e9,B=-1e9;ps.forEach(p=>{a=Math.min(a,p[0]);A=Math.max(A,p[0]);b=Math.min(b,p[1]);B=Math.max(B,p[1])});
    this.v={cx:(a+A)/2,cz:(b+B)/2+300,k:Math.min(dims(this)[0]/(A-a+1600),dims(this)[1]/(B-b+1800))};this.dirty=true}
  stat(){const cv=this.cv,v=this.v,[W,H,d]=dims(this),o=this.off;o.width=cv.width;o.height=cv.height;const g=o.getContext('2d'),ap=this.w.ap;g.setTransform(d,0,0,d,0,0);
    g.fillStyle='#0b1116';g.fillRect(0,0,W,H);const X=p=>W/2+(p[0]-v.cx)*v.k,Y=p=>H/2+(p[1]-v.cz)*v.k;
    g.fillStyle='#3a4450';for(const t of ap.terminals||[]){g.beginPath();t.pts.forEach((p,i)=>i?g.lineTo(X(p),Y(p)):g.moveTo(X(p),Y(p)));g.fill()}
    g.lineCap='round';g.lineJoin='round';for(const t of ap.taxi){if(!t.pts.some(p=>X(p)>-50&&X(p)<W+50&&Y(p)>-50&&Y(p)<H+50))continue;g.strokeStyle=t.ref?'#56677a':'#3b4754';g.lineWidth=Math.max(1.5,(t.ref?20:10)*v.k);g.beginPath();t.pts.forEach((p,i)=>i?g.lineTo(X(p),Y(p)):g.moveTo(X(p),Y(p)));g.stroke()}
    g.strokeStyle='#cfd8df';for(const r of ap.rwys){g.lineWidth=Math.max(5,r.w*v.k);g.beginPath();g.moveTo(X(r.a),Y(r.a));g.lineTo(X(r.b),Y(r.b));g.stroke()}
    g.fillStyle='#ffd166';g.font='bold 11px sans-serif';const seen=new Set();for(const t of ap.taxi)if(t.ref&&t.ref.length<=2&&v.k>.08){const p=t.pts[t.pts.length>>1];if(Math.abs(X(p)-W/2)<W/2&&Math.abs(Y(p)-H/2)<H/2){g.fillText(t.ref,X(p)+3,Y(p)-3)}}
    g.fillStyle='#fff';g.font='bold 13px sans-serif';for(const r of ap.rwys)for(const id of r.ids){const e=ap.ends[id];g.fillText(id,X(e.T)+8,Y(e.T)-8)}
    g.fillStyle='#e6dccb';g.font='11px sans-serif';for(const t of ap.terminals||[])g.fillText(t.label,X(t.c)-24,Y(t.c));
    if(v.k>.12){g.fillStyle='#ffd166';for(const gt of ap.gates){g.fillRect(X(gt.pt)-2,Y(gt.pt)-2,4,4);if(v.k>.3)g.fillText(gt.ref,X(gt.pt)+4,Y(gt.pt)+4)}}this.dirty=false}
  draw(sel,t){const cv=this.cv;if((this.fixed?false:fit(cv))||!this.v){if(!this.v||!this.fitted){this.reset();this.fitted=1}this.dirty=true}if(this.dirty)this.stat();
    const [W,H,d]=dims(this),g=cv.getContext('2d'),v=this.v,w=this.w;g.setTransform(1,0,0,1,0,0);g.drawImage(this.off,0,0);g.setTransform(d,0,0,d,0,0);
    const X=p=>W/2+(p[0]-v.cx)*v.k,Y=p=>H/2+(p[1]-v.cz)*v.k;
    for(const r of w.ap.rwys)if(w.busy(r,{k:'D'})){g.strokeStyle='rgba(255,70,60,.55)';g.lineWidth=Math.max(5,r.w*v.k);g.beginPath();g.moveTo(X(r.a),Y(r.a));g.lineTo(X(r.b),Y(r.b));g.stroke()}
    g.fillStyle='#ff6b5e';for(const hp of w.holds())g.fillRect(X(hp)-7,Y(hp)-2,14,4);
    this.hit=[];g.font='bold 11px ui-monospace,monospace';
    for(const a of w.ac){if(airborne(a)&&a.y>40)continue;const x=X(a.p),y=Y(a.p);if(x<-20||x>W+20||y<-20||y>H+20)continue;
      const c={TAXI:'#5fe39b',HOLD:'#ffd166',LINEUP:'#ff6b5e',ROLL:'#ff6b5e',LANDROLL:'#ff6b5e',EXIT:'#ff9f5e',FINAL:'#4cc3ff',PARK:'#8497a6',GATE:'#8497a6',PUSH:'#8497a6',PUSHED:'#8497a6',GND:'#5fe39b'}[a.st]||'#5fe39b',sz=Math.max(7,TYPES[a.type].L*v.k*.9);
      g.save();g.translate(x,y);g.rotate(Math.atan2(a.h[1],a.h[0]));g.fillStyle=c;g.beginPath();g.moveTo(sz,0);g.lineTo(-sz*.7,-sz*.55);g.lineTo(-sz*.7,sz*.55);g.closePath();g.fill();g.restore();
      g.fillStyle=a===sel?'#fff':onFreq(a,w.role,w.pc)?'#d7e2ea':'#7d8c99';g.fillText(fl(a),x+sz*.8+3,y-3);if(a.req&&a.req.player){g.strokeStyle='#ff6b5e';g.lineWidth=2;g.beginPath();g.arc(x,y,sz+5+3*Math.sin(t*6),0,7);g.stroke();g.fillText('CROSS?',x+sz*.8+3,y+10)}
      if(a===sel){g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.arc(x,y,sz+4,0,7);g.stroke()}this.hit.push({a,x,y})}
    if(sel&&sel.path&&sel.st=='TAXI'){g.strokeStyle='#4cc3ff';g.lineWidth=2;g.setLineDash([6,4]);g.beginPath();g.moveTo(X(sel.p),Y(sel.p));for(let i=sel.pi||0;i<sel.path.length;i++)g.lineTo(X(sel.path[i]),Y(sel.path[i]));g.stroke();g.setLineDash([])}
    for(const v of w.veh){g.fillStyle='#ffd400';g.fillRect(X(v.p)-5,Y(v.p)-5,10,10);g.fillText('OPS',X(v.p)+8,Y(v.p)+4)}
    g.fillStyle='#8497a6';g.font='11px sans-serif';g.fillText('Scroll = zoom · drag = pan · red bar = hold-short line · red runway = occupied',6,H-6)}}
