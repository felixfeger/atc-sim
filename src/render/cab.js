// Walkable tower cab with a realistic back-wall console: several SMALL monitors (air radar, ground radar, status, ATIS, strips, runway lights),
// keyboards, strip rack, phone panel, headset, binoculars, wall clock, light gun, ceiling lights, chair. Glass on 270°, low sills, slim posts.
// Local origin = floor centre, +x = back wall (the group is rotated so +x points away from the default look direction).
import * as THREE from 'three';
const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.7,...o});
export const CAB={R:4.4,H:2.8,walk:3.5,eye:1.65};
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},TX=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
function rows(w,h,r,bg='#06131c',fg='#2fe38a',s=15){const c=cv(w,h),g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=`bold ${s}px monospace`;r.forEach((t,i)=>g.fillText(t,8,s+6+i*(s+5)));return TX(c)}
function keyboard(){const c=cv(128,48),g=c.getContext('2d');g.fillStyle='#1a1d21';g.fillRect(0,0,128,48);g.fillStyle='#3b4148';for(let y=4;y<44;y+=9)for(let x=4;x<124;x+=8)g.fillRect(x,y,6,7);return TX(c)}
function strips(){const c=cv(128,128),g=c.getContext('2d');g.fillStyle='#2b2f34';g.fillRect(0,0,128,128);const col=['#f2f2f2','#ffe082','#f4b6c2','#cfe8ff'];for(let i=0;i<9;i++){g.fillStyle=col[i%4];g.fillRect(6,6+i*13,116,11);g.fillStyle='#222';g.fillRect(10,9+i*13,30,4);g.fillRect(50,9+i*13,20,4);g.fillRect(90,9+i*13,26,4)}return TX(c)}
function clock(){const c=cv(128,128),g=c.getContext('2d');g.fillStyle='#f2f2f2';g.beginPath();g.arc(64,64,62,0,7);g.fill();g.strokeStyle='#111';g.lineWidth=4;g.stroke();g.fillStyle='#111';for(let i=0;i<12;i++){const a=i*Math.PI/6;g.fillRect(64+Math.sin(a)*52-2,64-Math.cos(a)*52-2,4,4)}g.lineWidth=5;g.beginPath();g.moveTo(64,64);g.lineTo(64+30,64-22);g.moveTo(64,64);g.lineTo(64-4,64-46);g.stroke();return TX(c)}
function monitor(tex,w,h){const G=new THREE.Group(),dk=M(0x15191d,{roughness:.5});const b=new THREE.Mesh(new THREE.BoxGeometry(w+.03,h+.03,.035),dk);G.add(b);
  const sc=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));sc.position.z=.019;G.add(sc);
  const nk=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.1,6),dk);nk.position.set(0,-h/2-.05,-.01);G.add(nk);const bs=new THREE.Mesh(new THREE.BoxGeometry(.15,.008,.11),dk);bs.position.set(0,-h/2-.1,.02);G.add(bs);G.userData.h=h;G.rotation.x=-.22;return G}
export function buildCab(tex){const G=new THREE.Group(),{R,H}=CAB,dk=M(0x1c2127),wall=M(0x39424b),panel=M(0x3a434b),desk=M(0x6a737c,{roughness:.55}),top=M(0x2d3339,{roughness:.4});
  const carpet=cv(64,64),cg=carpet.getContext('2d');cg.fillStyle='#2b3036';cg.fillRect(0,0,64,64);for(let i=0;i<500;i++){cg.fillStyle=Math.random()<.5?'#242a2f':'#343a41';cg.fillRect(Math.random()*64,Math.random()*64,2,2)}const ct=TX(carpet);ct.wrapS=ct.wrapT=THREE.RepeatWrapping;ct.repeat.set(5,5);
  const floor=new THREE.Mesh(new THREE.CircleGeometry(R+.25,8),M(0xffffff,{map:ct}));floor.rotation.x=-Math.PI/2;floor.rotation.z=Math.PI/8;G.add(floor);
  const roof=new THREE.Mesh(new THREE.CylinderGeometry(R+1.2,R+.45,.2,8),dk);roof.position.y=H+.1;roof.rotation.y=Math.PI/8;G.add(roof);
  const shaft=new THREE.Mesh(new THREE.CylinderGeometry(2.6,3.8,84,16),M(0xbfc4c8));shaft.position.y=-42.2;G.add(shaft);
  const chord=2*R*Math.sin(Math.PI/8),rr=R*Math.cos(Math.PI/8),lamp=new THREE.MeshBasicMaterial({color:0xfff6dd});
  for(let k=0;k<8;k++){const a=k*Math.PI/4+Math.PI/8,m=a+Math.PI/8,ph=-(m+Math.PI/2),back=false,gh=H-.75-.14;
    const post=new THREE.Mesh(new THREE.BoxGeometry(.07,H,.07),dk);post.position.set(R*Math.cos(a),H/2,R*Math.sin(a));G.add(post);
    const wl=new THREE.Mesh(new THREE.BoxGeometry(chord,back?H:.75,.1),back?panel:wall);wl.position.set(rr*Math.cos(m),back?H/2:.375,rr*Math.sin(m));wl.rotation.y=ph;G.add(wl);
    const hd=new THREE.Mesh(new THREE.BoxGeometry(chord,.12,.1),dk);hd.position.set(rr*Math.cos(m),H-.06,rr*Math.sin(m));hd.rotation.y=ph;G.add(hd);
    {const pn=new THREE.Group();pn.position.set(rr*Math.cos(m),.75,rr*Math.sin(m));pn.rotation.y=ph;const gl=new THREE.Mesh(new THREE.BoxGeometry(chord*.985,gh,.012),new THREE.MeshStandardMaterial({color:0xb8d8ea,transparent:true,opacity:.09,roughness:.05,metalness:.3,depthWrite:false}));gl.position.y=gh/2;pn.add(gl);pn.rotation.x=0;const tilt=new THREE.Group();tilt.add(pn);G.add(pn);gl.rotation.x=-.0;const tr=new THREE.Mesh(new THREE.BoxGeometry(chord,.05,.06),dk);tr.position.set(0,gh*.62,0);pn.add(tr)}
    {const lg=new THREE.Mesh(new THREE.BoxGeometry(chord*.98,.04,.22),top);lg.position.set((rr-.06)*Math.cos(m),.77,(rr-.06)*Math.sin(m));lg.rotation.y=ph;G.add(lg)}}
  // back-wall consoles: three desks (sides at -45°, 0°, +45°) carrying small monitors
  const L=(m)=>{const g=new THREE.Group(),rd=rr-.5;g.position.set(rd*Math.cos(m),0,rd*Math.sin(m));g.rotation.y=-(m+Math.PI/2);G.add(g);
    const db=new THREE.Mesh(new THREE.BoxGeometry(chord*.94,.72,.75),desk);db.position.y=.36;g.add(db);const dt=new THREE.Mesh(new THREE.BoxGeometry(chord*.96,.04,.8),top);dt.position.y=.74;g.add(dt);return g};
  const add=(g,m,x,z,y=.76)=>{m.position.set(x,y,z);g.add(m);return m};
  const mon=(g,t,w,h,x,z)=>{const m=monitor(t,w,h);m.position.set(x,.76+.11+h/2,z);g.add(m)};
  const kbT=keyboard();
  const A=L(-Math.PI/4);mon(A,tex.air,.46,.35,-.5,-.2);mon(A,rows(256,192,['ATIS  B','WIND 250/08','VIS 10  SKC','ALTM 29.92','ILS 24R  25L','DEP 24L  25R']),.3,.23,.4,-.2);
  for(const x of[-.5,.4]){const k=new THREE.Mesh(new THREE.BoxGeometry(.36,.02,.12),new THREE.MeshBasicMaterial({map:kbT}));k.position.set(x,.775,.2);A.add(k)}
  const C=L(0);mon(C,tex.gnd,.46,.35,-.5,-.2);mon(C,tex.status,.3,.23,.4,-.2);for(const x of[-.5,.4]){const k=new THREE.Mesh(new THREE.BoxGeometry(.36,.02,.12),new THREE.MeshBasicMaterial({map:kbT}));k.position.set(x,.775,.2);C.add(k)}
  const hs=new THREE.Mesh(new THREE.TorusGeometry(.07,.012,6,12,Math.PI),dk);hs.position.set(.05,.82,.15);C.add(hs);
  for(const x of[-.03,.05]){const b=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.12,8),dk);b.rotation.x=Math.PI/2;b.position.set(.75+x,.82,.1);C.add(b)}
  const clk=new THREE.Mesh(new THREE.CircleGeometry(.2,24),new THREE.MeshBasicMaterial({map:clock()}));clk.position.set(0,2.35,(rr-.08)*0);{const rd=rr-.08;clk.position.set(rd,2.35,0);clk.rotation.y=-Math.PI/2}G.add(clk);
  const B=L(Math.PI/4);mon(B,rows(256,192,['STRIPS  N COMPLEX','PAC482 B738 24R','MRD118 A320 24L','KYO009 B789 HOLD','CLJ331 E175 CLB']),.3,.23,-.45,-.2);mon(B,rows(256,192,['RWY LIGHTS','24R  STEP 3','24L  STEP 3','25R  STEP 3','25L  STEP 3','TWY EDGE  ON'],'#101820','#ffd166'),.3,.23,.0,-.22);
  const k3=new THREE.Mesh(new THREE.BoxGeometry(.36,.02,.12),new THREE.MeshBasicMaterial({map:kbT}));k3.position.set(-.45,.775,.2);B.add(k3);
  const rack=new THREE.Mesh(new THREE.BoxGeometry(.3,.2,.04),new THREE.MeshBasicMaterial({map:strips()}));rack.position.set(.5,.9,.05);rack.rotation.x=-.5;B.add(rack);
  const ph=new THREE.Mesh(new THREE.BoxGeometry(.22,.03,.16),dk);ph.position.set(.5,.77,.22);B.add(ph);
  const S1=L(Math.PI/2);mon(S1,rows(256,192,['WX  KLAX','250/08  10SM','SKC  21/09','A2992','RWY 24R 24L','RWY 25R 25L'],'#06131c','#8fd3ff'),.26,.2,0,-.2);const S2=L(-Math.PI/2);mon(S2,rows(256,192,['FLIGHT DATA','PAC482 SFO','MRD118 LAS','KYO009 HND','AUA777 LHR'],'#101820','#ffd166'),.26,.2,0,-.2);
  // ceiling lights, chair, light gun
  for(let i=0;i<4;i++){const l=new THREE.Mesh(new THREE.BoxGeometry(.5,.02,.18),lamp),a=i*Math.PI/2+Math.PI/4;l.position.set(Math.cos(a)*2.3,H-.02,Math.sin(a)*2.3);l.rotation.y=-a;G.add(l)}
  const ch=new THREE.Group(),sd=new THREE.Mesh(new THREE.BoxGeometry(.5,.08,.5),M(0x20262b));sd.position.y=.5;ch.add(sd);const bk=new THREE.Mesh(new THREE.BoxGeometry(.5,.55,.06),M(0x20262b));bk.position.set(.25,.82,0);ch.add(bk);
  const po=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.45,6),dk);po.position.y=.25;ch.add(po);const bs=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.04,5),dk);bs.position.y=.03;ch.add(bs);ch.position.set(R*.55,0,.2);ch.rotation.y=.2;G.add(ch);
  const lg=new THREE.Group(),lb=new THREE.Mesh(new THREE.CylinderGeometry(.05,.07,.45,10),M(0x3a3f45));lb.rotation.z=Math.PI/2;lb.position.set(-.1,0,0);lg.add(lb);const lh=new THREE.Mesh(new THREE.BoxGeometry(.06,.18,.05),dk);lh.position.set(.12,-.1,0);lg.add(lh);lg.position.set(-R*.72,1.05,0);G.add(lg);
  return G}
