// Airliner models: tapered/up-swept fuselage with window + livery texture, swept tapered wings with winglets/raked tips,
// real nacelles on pylons, hump on the 747, stabilizers, nose + main landing gear (retracts in flight). Geometry is built once per type; materials once per airline.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {TYPES,AL} from '../data/traffic.js';
const SPEC={B738:{rc:6.9,tc:1.6,sw:7.2,eR:.95,eL:4,tip:'w',wheels:2,fin:.16},A320:{rc:6.6,tc:1.5,sw:6.8,eR:1.05,eL:4.3,tip:'s',wheels:2,fin:.165},E175:{rc:4.4,tc:1.3,sw:3.9,eR:.75,eL:3.2,tip:'w',wheels:2,fin:.2},
  B789:{rc:10.5,tc:2.1,sw:12.5,eR:1.45,eL:5.5,tip:'r',wheels:3,fin:.145},B77W:{rc:12.5,tc:2.4,sw:14,eR:1.85,eL:6.5,tip:'r',wheels:3,fin:.14},B748:{rc:12.5,tc:2.5,sw:15.5,eR:1.35,eL:5.8,tip:'w',wheels:3,fin:.14,hump:1}};
const prep=g=>{g=g.index?g.toNonIndexed():g;if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv)g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);return g};
const T=(g,x,y,z,rx=0,ry=0,rz=0)=>{g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);return g};
function prism(v){const g=new THREE.BufferGeometry(),f=[[0,1,2,3],[7,6,5,4],[0,4,5,1],[3,2,6,7],[0,3,7,4],[1,5,6,2]],pos=[];for(const q of f){for(const i of[q[0],q[1],q[2],q[0],q[2],q[3]])pos.push(...v[i])}g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g}
// swept, tapered, dihedral wing panel. sign=+1 right (z+), -1 left
function wing(x0,y0,z0,rc,tc,sw,span,th0,th1,dih,sign){const y1=y0+Math.tan(dih)*(span-z0),z1=span,xl=x0-sw;const q=(x,y,z,t)=>[[x,y+t/2,z*sign],[x-0,y-t/2,z*sign]];
  const v=[[x0,y0+th0/2,z0*sign],[x0-rc,y0+th0*.4,z0*sign],[x0-rc,y0-th0*.4,z0*sign],[x0,y0-th0/2,z0*sign],[xl,y1+th1/2,z1*sign],[xl-tc,y1+th1*.4,z1*sign],[xl-tc,y1-th1*.4,z1*sign],[xl,y1-th1/2,z1*sign]];return prism(v)}
function lathe(prof,seg=18){const g=new THREE.LatheGeometry(prof,seg);return g}
const GEO={};
function geoms(type){if(GEO[type])return GEO[type];const t=TYPES[type],S=SPEC[type],L=t.L,r=t.r,sp=t.s/2,x0=.1*L,wy=-r*.5;
  // fuselage: uniform samples along the axis so texture v is proportional to length (tail=0 ... nose=1)
  const rad=u=>u<.22?r*(.14+.86*Math.sin(u/.22*Math.PI/2)):u>.88?r*Math.sqrt(Math.max(.012,1-Math.pow((u-.88)/.12,2)*.97)):r;
  const prof=[];for(let i=0;i<=48;i++){const u=i/48;prof.push(new THREE.Vector2(rad(u),(u-.5)*L))}
  let fus=lathe(prof,24);fus.rotateZ(-Math.PI/2);const pp=fus.attributes.position;for(let i=0;i<pp.count;i++){const u=(pp.getX(i)+L/2)/L;if(u<.22)pp.setY(i,pp.getY(i)+Math.pow(1-u/.22,2)*r*.5)}fus.computeVertexNormals();
  const white=[],grey=[],dark=[],gear=[];
  for(const sg of[1,-1]){white.push(prep(wing(x0,wy,r*.8,S.rc,S.tc,S.sw,sp,.9*r/1.9,.25,.09,sg)));
    const tipx=x0-S.sw-S.tc*.5,tipy=wy+Math.tan(.09)*(sp-r*.8);
    if(S.tip=='w'||S.tip=='s'){const h=S.tip=='s'?2.0:1.6;const sh=new THREE.Shape([new THREE.Vector2(0,0),new THREE.Vector2(-S.tc*.9,0),new THREE.Vector2(-S.tc*1.6,h),new THREE.Vector2(-S.tc*.9,h)]);const g=new THREE.ExtrudeGeometry(sh,{depth:.12,bevelEnabled:false});white.push(prep(T(g,x0-S.sw+S.tc*.1,tipy,sp*sg-.06)))}
    else if(S.tip=='r'){white.push(prep(wing(x0-S.sw,tipy,sp,S.tc,S.tc*.4,S.sw*.35,sp+L*.03,.25,.1,.05,sg).translate(0,0,0)))}
    const hs=.34*sp;white.push(prep(wing(-.38*L,r*.35,r*.25,.1*L,.05*L,.075*L,hs,.35,.12,.06,sg)));
    // nacelles on pylons
    const ef=S.eR>1.2&&type=='B748'?[.3,.62]:[.34];for(const f of ef){const ez=(r*.8+(sp-r*.8)*f),exle=x0-S.sw*((ez-r*.8)/(sp-r*.8)),ex=exle+S.eL*.1,ey=wy+Math.tan(.09)*(ez-r*.8)-S.eR*1.05,eLn=S.eL;
      const ep=[[.8,-.5],[1.0,-.42],[1.02,-.1],[.98,.3],[.8,.5],[.45,.55]].map(([a,b])=>new THREE.Vector2(a*S.eR,b*eLn));const ng=lathe(ep,14);ng.rotateZ(Math.PI/2);ng.translate(ex,ey,ez*sg);grey.push(prep(ng));
      const dg=new THREE.CircleGeometry(S.eR*.8,14);dg.rotateY(Math.PI/2);dg.translate(ex+eLn*.5+.02,ey,ez*sg);dark.push(prep(dg));
      const py=new THREE.BoxGeometry(eLn*.55,S.eR*.9,.3);py.translate(ex+eLn*.1,ey+S.eR*.75,ez*sg);white.push(prep(py))}
    // landing gear (main) under the wing root, bogies of 4 or 6 wheels
    const gx=x0-S.rc*.55,gz=r*.95*sg,gl=r*1.0;const st=new THREE.CylinderGeometry(.11,.11,gl,6);st.translate(gx,wy-gl/2-.2,gz);gear.push(prep(st));
    for(let i=0;i<S.wheels;i++){const wh=new THREE.CylinderGeometry(.5,.5,.32,10);wh.rotateX(Math.PI/2);wh.translate(gx+(i-(S.wheels-1)/2)*1.1,wy-gl-.1,gz);gear.push(prep(wh))}}
  const ng=new THREE.CylinderGeometry(.09,.09,r*1.15,6);ng.translate(.36*L,-r-r*.45,0);gear.push(prep(ng));for(const z of[-.3,.3]){const wh=new THREE.CylinderGeometry(.4,.4,.25,10);wh.rotateX(Math.PI/2);wh.translate(.36*L,-r*1.55,z);gear.push(prep(wh))}
  const belly=new THREE.SphereGeometry(1,12,8);belly.scale(L*.12,r*.35,r*.85);belly.translate(x0-S.rc*.4,-r*.78,0);white.push(prep(belly));
  if(S.hump){const hp=new THREE.SphereGeometry(1,14,10);hp.scale(L*.17,r*.5,r*.88);hp.translate(.3*L,r*.78,0);white.push(prep(hp))}
  const ck=new THREE.BoxGeometry(.9,.32,r*1.45);ck.translate(.425*L,r*.5,0);dark.push(prep(ck));
  const h=S.fin*L,yb=r*.85,fs=new THREE.Shape([new THREE.Vector2(-.34*L,yb),new THREE.Vector2(-.44*L,yb+h),new THREE.Vector2(-.5*L,yb+h),new THREE.Vector2(-.47*L,yb)]);const fin=new THREE.ExtrudeGeometry(fs,{depth:.5,bevelEnabled:false});fin.translate(0,0,-.25);
  return GEO[type]={fus:prep(fus),white:prep(mergeGeometries(white)),grey:prep(mergeGeometries(grey)),dark:prep(mergeGeometries(dark)),gear:prep(mergeGeometries(gear)),fin:prep(fin)}}
const MAT={},TEX={};
const mat=(k,c,o={})=>MAT[k]??=new THREE.MeshStandardMaterial({color:c,roughness:.5,metalness:.2,side:THREE.DoubleSide,...o});
function livery(al){if(TEX[al])return TEX[al];const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),col='#'+AL[al][3].toString(16).padStart(6,'0');
  g.fillStyle='#f3f5f7';g.fillRect(0,0,512,256);g.fillStyle='#aab2ba';g.fillRect(70,0,116,256);          // belly (u≈.25)
  g.fillStyle=col;g.fillRect(0,196,512,60);                                                                   // tail cone in airline colour (v<.22)
  for(const cx of[0,256]){g.fillStyle=col;g.fillRect(cx+232-(cx?0:0),56,0,0)}                                  // (side centres at x=0/512 and x=256)
  for(const sx of[490,290]){g.fillStyle=col;g.fillRect(sx-14,40,10,150);g.fillStyle='#1b2a38';for(let y=36;y<180;y+=7)g.fillRect(sx+2,y,5,4)}   // cheatline + window row on each side
  for(const sx of[8,266]){g.fillStyle=col;g.fillRect(sx,40,10,150)}
  const t=new THREE.CanvasTexture(c);t.anisotropy=4;return TEX[al]=t}
export function makeAircraft(a){const gm=geoms(a.type),G=new THREE.Group(),col=AL[a.al][3];
  const fm=MAT['f'+a.al]??=new THREE.MeshStandardMaterial({map:livery(a.al),roughness:.4,metalness:.15});
  const add=(g,m)=>{const o=new THREE.Mesh(g,m);G.add(o);return o};
  add(gm.fus,fm);add(gm.white,mat('w',0xeceff2));add(gm.grey,mat('g',0x8d949a,{metalness:.5}));add(gm.dark,mat('d',0x14181c));add(gm.fin,mat('fin'+a.al,col));G.userData.gear=add(gm.gear,mat('gr',0x23282d));
  const L=TYPES[a.type].L,r=TYPES[a.type].r,s=TYPES[a.type].s;const lt=(c,x,y,z)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.45,6,6),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,y,z);G.add(m);return m};
  lt(0xff2222,-L*.2,-r*.4+.4,-s/2);lt(0x22ff55,-L*.2,-r*.4+.4,s/2);G.userData.strobe=lt(0xffffff,-L*.5,r*.9+L*.16,0);G.rotation.order='YZX';return G}
