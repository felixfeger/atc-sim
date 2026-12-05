// Static map as a handful of merged, textured meshes. Textures are procedural (see textures.js): asphalt, painted markings, concrete, grass, water, glass facades.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {taxiTex,runwayTex,thrTex,tdzTex,aimTex,concreteTex,grassTex,waterTex,glassTex,wallTex,roofTex,dryTex,suburbTex,commTex,indTex,woodTex,sandTex,roadTex} from './textures.js';
const lay=(c,n,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.95,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-n,polygonOffsetUnits:-n,...o});
const rep=(t,x,y)=>{t.repeat.set(x,y);return t};
// ribbon along a polyline with UVs: u across (0..1), v = distance / vs metres
function ribbonGeo(pts,w,y,vs=20){const v=[],uv=[],ix=[];let acc=0;pts.forEach((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)];let dx=b[0]-a[0],dz=b[1]-a[1];const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const nx=-dz*w/2,nz=dx*w/2;if(i)acc+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1]);v.push(p[0]+nx,y,p[1]+nz,p[0]-nx,y,p[1]-nz);uv.push(0,acc/vs,1,acc/vs);if(i){const k=(i-1)*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
function quad(c,u,n,hl,hw){const P=(a,b)=>[c[0]+u[0]*hl*a+n[0]*hw*b,1.15,c[1]+u[1]*hl*a+n[1]*hw*b];const v=[...P(-1,-1),...P(1,-1),...P(1,1),...P(-1,1)],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,0,1,1,1,1,0],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return g.toNonIndexed()}
const shape=pts=>new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],-p[1])));
const merged=(geos,mat)=>geos.length?new THREE.Mesh(mergeGeometries(geos,false),mat):new THREE.Group();
// buildings: textured walls (u by perimeter/12 m, v by height/8 m) and gravel roofs
function building(pts,h){if(pts.length>1&&pts[0][0]==pts[pts.length-1][0]&&pts[0][1]==pts[pts.length-1][1])pts=pts.slice(0,-1);if(pts.length<3)return null;const pos=[],uv=[],ix=[];let acc=0;
  for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.5)continue;const k=pos.length/3;pos.push(a[0],0,a[1],b[0],0,b[1],b[0],h,b[1],a[0],h,a[1]);uv.push(acc/12,0,(acc+L)/12,0,(acc+L)/12,h/8,acc/12,h/8);ix.push(k,k+1,k+2,k,k+2,k+3);acc+=L}
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));wg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));wg.setIndex(ix);wg.computeVertexNormals();
  const tri=THREE.ShapeUtils.triangulateShape(pts.map(p=>new THREE.Vector2(p[0],p[1])),[]),rp=[],ru=[];pts.forEach(p=>{rp.push(p[0],h,p[1]);ru.push(p[0]/15,p[1]/15)});
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(rp,3));rg.setAttribute('uv',new THREE.Float32BufferAttribute(ru,2));rg.setIndex(tri.flat());rg.computeVertexNormals();return{w:wg.toNonIndexed(),r:rg.toNonIndexed()}}
// Surroundings from OSM (via OpenFreeMap): land use/cover polygons with matching textures, water, roads and rail as flat layers under the airfield.
const USE={residential:'sub',suburb:'sub',neighbourhood:'sub',quarter:'sub',commercial:'com',retail:'com',hospital:'com',university:'com',school:'com',industrial:'ind',railway:'ind',garages:'ind',cemetery:'grass',park:'grass',playground:'grass',pitch:'grass',stadium:'com',military:'dry'};
const COVER={grass:'grass',farmland:'grass',wetland:'grass',wood:'wood',sand:'sand'};
export function buildGround(ap){const G=new THREE.Group(),g=ap.ground;if(!g)return G;const T={sub:suburbTex(),com:commTex(),ind:indTex(),grass:grassTex(),dry:dryTex(),wood:woodTex(),sand:sandTex(),water:waterTex()},bk={};
  const poly=(pts,y)=>{try{return poly0(pts,y)}catch(e){return null}},poly0=(pts,y)=>{if(pts.length<3)return null;let q=pts;if(q[0][0]==q[q.length-1][0]&&q[0][1]==q[q.length-1][1])q=q.slice(0,-1);const gm=new THREE.ShapeGeometry(shape(q));gm.rotateX(-Math.PI/2);gm.translate(0,y,0);const uv=gm.attributes.uv,pp=gm.attributes.position,sc=T[bk._k]?0:0;for(let i=0;i<uv.count;i++)uv.setXY(i,pp.getX(i)/40,pp.getZ(i)/40);return gm.toNonIndexed()};
  const add=(k,pts,y)=>{bk._k=k;const gm=poly(pts,y);if(gm)(bk[k]??=[]).push(gm)};
  for(const f of g.cover){const k=COVER[f.c];if(k)add('c_'+k,f.pts,-1.45)}for(const f of g.use){const k=USE[f.c];if(k)add('u_'+k,f.pts,-1.4)}for(const f of g.water)add('c_water',f.pts,-1.3);
  for(const [k,arr] of Object.entries(bk)){if(k=='_k')continue;const m=T[k.slice(2)];if(!m)continue;G.add(merged(arr,lay(0xffffff,k=='c_water'?2:k[0]=='u'?1:0,{map:m})))}
  const W={motorway:22,trunk:18,primary:14,secondary:11,tertiary:9,minor:7,rail:3.5},rd=[];for(const r of g.roads)if(r.pts.length>1)rd.push(ribbonGeo(r.pts,W[r.c]||7,-1.2,24).toNonIndexed());
  if(rd.length)G.add(merged(rd,lay(0xffffff,3,{map:roadTex()})));return G}
export function buildMap(ap,graph){const G=new THREE.Group();G.add(buildGround(ap));
  const gr=new THREE.Mesh(new THREE.PlaneGeometry(60000,60000),lay(0xffffff,0,{map:rep(dryTex(),1500,1500)}));gr.rotation.x=-Math.PI/2;gr.position.y=-1.5;G.add(gr);
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(40000,60000),lay(0xffffff,0,{map:rep(waterTex(),200,300)}));sea.rotation.x=-Math.PI/2;sea.position.set(-23500,-1.1,0);if(!(ap.ground&&ap.ground.water.length))G.add(sea);
  G.add(merged(ap.aprons.map(p=>{const g=new THREE.ShapeGeometry(shape(p));g.rotateX(-Math.PI/2);g.translate(0,.3,0);const uv=g.attributes.uv,pp=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,pp.getX(i)/12,pp.getZ(i)/12);return g.toNonIndexed()}),lay(0xffffff,1,{map:concreteTex()})));
  G.add(merged(ap.taxi.map(t=>ribbonGeo(t.pts,t.ref?23:14,.6,20).toNonIndexed()),lay(0xffffff,2,{map:taxiTex()})));
  G.add(merged(ap.rwys.map(r=>ribbonGeo([r.a,r.b],r.w,.9,50).toNonIndexed()),lay(0xffffff,3,{map:runwayTex()})));
  const thr=[],tdz=[],aim=[];for(const r of ap.rwys)for(const id of r.ids){const e=ap.ends[id],u=e.dir,n=[-u[1],u[0]],at=(s,len,arr)=>arr.push(quad([e.T[0]+u[0]*s,e.T[1]+u[1]*s],u,n,len/2,r.w/2));at(23,30,thr);at(300,45,aim);for(const s of[150,450,600,750])at(s,22,tdz)}
  const dec=(t)=>lay(0xffffff,4,{map:t,transparent:true,depthWrite:false});G.add(merged(thr,dec(thrTex())),merged(tdz,dec(tdzTex())),merged(aim,dec(aimTex())));
  const bw=[],bt=[],br=[];for(const b of ap.buildings){let mx=1e9,Mx=-1e9,mz=1e9,Mz=-1e9;for(const p of b.pts){mx=Math.min(mx,p[0]);Mx=Math.max(Mx,p[0]);mz=Math.min(mz,p[1]);Mz=Math.max(Mz,p[1])}if(!b.terminal&&(Mx-mx<10||Mz-mz<10))continue;
    const g=building(b.pts,Math.max(5,Math.min(b.h,60)));if(!g)continue;(b.terminal?bt:bw).push(g.w);br.push(g.r)}
  G.add(merged(bw,new THREE.MeshStandardMaterial({map:wallTex(),roughness:.9,side:THREE.DoubleSide})),merged(bt,new THREE.MeshStandardMaterial({map:glassTex(),roughness:.25,metalness:.35,side:THREE.DoubleSide})),merged(br,new THREE.MeshStandardMaterial({map:roofTex(),roughness:1,side:THREE.DoubleSide})));
  // painted hold-short lines (two yellow bars) on both sides of every runway crossing, at the distance where aircraft actually stop
  if(graph&&graph.bridges.length){const q=[];for(const b of graph.bridges)for(const sg of[1,-1]){const d=b.hw+12+45+1,c=[b.c[0]+b.n[0]*sg*d,b.c[1]+b.n[1]*sg*d];for(const o of[0,1.6]){const cc=[c[0]+b.n[0]*sg*o,c[1]+b.n[1]*sg*o];q.push(quad(cc,b.n,b.u,.4,11.5))}}
    G.add(merged(q,lay(0xe3b505,5,{transparent:false})))}
  G.add(floorLabels(ap));return G}
function floorLabels(ap){const items=[];for(const r of ap.rwys)for(const id of r.ids){const e=ap.ends[id],d=e.dir;items.push({t:id,c:[e.T[0]+d[0]*120,e.T[1]+d[1]*120],tr:[-d[1],d[0]],tu:d,w:26,h:13,st:0})}
  for(const t of ap.taxi){if(!t.ref||t.ref.length>2)continue;let acc=300;for(let i=0;i<t.pts.length-1;i++){const a=t.pts[i],b=t.pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);acc+=L;if(L>40&&acc>420){acc=0;let u=[(b[0]-a[0])/L,(b[1]-a[1])/L];if(u[0]<0)u=[-u[0],-u[1]];items.push({t:t.ref,c:[(a[0]+b[0])/2,(a[1]+b[1])/2],tr:u,tu:[u[1],-u[0]],w:12,h:6,st:1})}}}
  for(const g of ap.gates){const tu=g.dir?[-g.dir[0],-g.dir[1]]:[0,-1];items.push({t:g.ref,c:g.pt,tr:[-tu[1],tu[0]],tu,w:9,h:4.5,st:2})}
  const N=Math.min(items.length,384),COL=16,ROW=24,cv=document.createElement('canvas');cv.width=COL*128;cv.height=ROW*64;const x=cv.getContext('2d');x.textAlign='center';x.textBaseline='middle';
  const pos=[],uv=[],ix=[];items.slice(0,N).forEach((it,i)=>{const cx=(i%COL)*128,cy=Math.floor(i/COL)*64;if(it.st==1){x.fillStyle='#111';x.fillRect(cx+2,cy+2,124,60);x.fillStyle='#ffd84a'}else if(it.st==2){x.fillStyle='#103a66';x.fillRect(cx+2,cy+2,124,60);x.fillStyle='#fff'}else x.fillStyle='#fff';x.font='bold '+(it.st==0?50:44)+'px sans-serif';x.fillText(it.t,cx+64,cy+34);
    const u0=(i%COL)/COL,u1=u0+1/COL,r=Math.floor(i/COL),v1=1-r/ROW,v0=v1-1/ROW,hw=it.w/2,hh=it.h/2,k=pos.length/3;for(const [a,b,u,v] of[[-1,-1,u0,v0],[1,-1,u1,v0],[1,1,u1,v1],[-1,1,u0,v1]])pos.push(it.c[0]+it.tr[0]*hw*a+it.tu[0]*hh*b,1.4,it.c[1]+it.tr[1]*hw*a+it.tu[1]*hh*b),uv.push(u,v);ix.push(k,k+1,k+2,k,k+2,k+3)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);const tex=new THREE.CanvasTexture(cv);tex.anisotropy=8;
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.05,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}))}
export function buildLights(ap){const G=new THREE.Group(),pt=(pos,c,sz)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return new THREE.Points(g,new THREE.PointsMaterial({color:c,size:sz,sizeAttenuation:false}))};
  const rw=[],tx=[];for(const r of ap.rwys){const L=Math.hypot(r.b[0]-r.a[0],r.b[1]-r.a[1]),u=[(r.b[0]-r.a[0])/L,(r.b[1]-r.a[1])/L],n=[-u[1],u[0]];for(let s=0;s<=L;s+=60)for(const k of[-1,1])rw.push(r.a[0]+u[0]*s+n[0]*k*r.w/2,1.5,r.a[1]+u[1]*s+n[1]*k*r.w/2)}
  for(const t of ap.taxi)if(t.ref)for(let i=0;i<t.pts.length-1;i++){const a=t.pts[i],b=t.pts[i+1],L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let s=0;s<L;s+=45)tx.push(a[0]+(b[0]-a[0])*s/L,1.5,a[1]+(b[1]-a[1])*s/L)}
  G.add(pt(rw,0xfff2c0,3),pt(tx,0x4aa8ff,2));return G}
export {makeAircraft} from './models.js';
