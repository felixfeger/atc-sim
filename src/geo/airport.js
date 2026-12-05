// Turns raw OSM-derived features into runways (real thresholds/headings), taxiways, gates, aprons, buildings.
import {makeProjector} from './project.js';
const norm=r=>r.split(/[\/;]/).map(x=>{x=x.trim().toUpperCase();return /^\d[LRC]?$/.test(x)?'0'+x:x}).join('/');
const lines=g=>g.type=='LineString'?[g.coordinates]:g.type=='MultiLineString'?g.coordinates:[];
const rings=g=>g.type=='Polygon'?[g.coordinates[0]]:g.type=='MultiPolygon'?g.coordinates.map(p=>p[0]):[];
const d2=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function buildAirport(feats,cfg,radius=3200){
  const P=makeProjector(cfg.center[1],cfg.center[0]),pt=c=>P(c[0],c[1]),near=p=>Math.hypot(p[0],p[1])<radius;
  const RW={},taxi=[],gates=[],aprons=[],buildings=[],ground={cover:[],use:[],water:[],roads:[]},GR=8500,rd=v=>Math.round(v*10)/10,simp=q=>(q.length>160?q.filter((_,i)=>i%2==0||i==q.length-1):q).map(p=>[rd(p[0]),rd(p[1])]);
  for(const f of feats){const g=f.geom,p=f.props||{};
    if(f.layer=='landcover'||f.layer=='landuse'||f.layer=='water'||f.layer=='park'){const c=f.layer=='park'?'grass':(p.class||p.subclass||''),k=f.layer=='water'?'water':(f.layer=='landcover'||f.layer=='park')?'cover':'use';for(const r of rings(g)){const q=r.map(pt);if(q.some(v=>Math.hypot(v[0],v[1])<GR)&&ground[k].length<2500)ground[k].push({c,pts:simp(q)})}continue}
    if(f.layer=='transportation'){const c=p.class||'';if(['motorway','trunk','primary','secondary','tertiary','minor','rail'].includes(c))for(const l of lines(g)){const q=l.map(pt);if(q.some(v=>Math.hypot(v[0],v[1])<GR)&&ground.roads.length<4000)ground.roads.push({c,pts:simp(q)})}continue}
    if(f.layer=='aeroway'){
      if(p.class=='runway'&&p.ref){const k=norm(p.ref);(RW[k]??=[]).push(...lines(g).flat().map(pt),...rings(g).flat().map(pt))}
      else if(p.class=='taxiway'){for(const l of lines(g)){const q=l.map(pt);if(q.some(near))taxi.push({ref:p.ref||'',pts:q})}}
      else if(p.class=='apron'){for(const r of rings(g)){const q=r.map(pt);if(q.some(near))aprons.push(q)}}
      else if(p.class=='gate'&&g.type=='Point'){const q=pt(g.coordinates);if(near(q))gates.push({ref:String(p.ref||gates.length+1),pt:q})}
    }else if(f.layer=='building'){for(const r of rings(g)){const q=r.map(pt);if(near(q[0]))buildings.push({pts:q,h:+(p.render_height||p.height||10)})}}}
  const rawB=buildings.splice(0);
  const ends={},rwys=[];
  for(const [key,P2] of Object.entries(RW)){const ids=key.split('/');if(ids.length!=2||!P2.length)continue;
    let a=P2[0],b=P2[0],m=0;for(let i=0;i<P2.length;i++)for(let j=i+1;j<P2.length;j++){const d=d2(P2[i],P2[j]);if(d>m){m=d;a=P2[i];b=P2[j]}}
    if(m<800)continue;const brg=Math.atan2(b[0]-a[0],-(b[1]-a[1]))*180/Math.PI,lo=parseInt(ids[0])*10;
    if(Math.cos((brg-lo)*Math.PI/180)<0)[a,b]=[b,a];
    const u=[(b[0]-a[0])/m,(b[1]-a[1])/m],w=45;
    ends[ids[0]]={T:a,dir:u,len:m,w,rwy:key};ends[ids[1]]={T:b,dir:[-u[0],-u[1]],len:m,w,rwy:key};rwys.push({key,ids,a,b,w})}
  // LAX only: keep buildings that sit on the airfield (within 110 m of a taxiway, gate, apron or runway), drop the surrounding city
  const G=new Map(),K=(x,z)=>Math.floor(x/110)+','+Math.floor(z/110),put=p=>{const k=K(p[0],p[1]);(G.get(k)||G.set(k,[]).get(k)).push(p)};
  taxi.forEach(t=>t.pts.forEach(put));aprons.forEach(a=>a.forEach(put));gates.forEach(g=>put(g.pt));
  for(const r of rwys){const L=d2(r.a,r.b);for(let s=0;s<=L;s+=50)put([r.a[0]+(r.b[0]-r.a[0])*s/L,r.a[1]+(r.b[1]-r.a[1])*s/L])}
  const onField=q=>{const cx=Math.floor(q[0]/110),cz=Math.floor(q[1]/110);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const p of G.get((cx+i)+','+(cz+j))||[])if(d2(p,q)<110)return true;return false};
  for(const b of rawB){if(buildings.length<1800&&b.pts.some(onField))buildings.push(b)}
  return connectGates({ends,rwys,taxi,gates,aprons,buildings,ground,center:cfg.center})}
// Gate taxilanes: every gate gets a lane to the nearest taxiway point (so pushback/taxi use real, connected paths); buildings near gates become terminals.
export function connectGates(ap,maxd=500){const near=p=>{let best=null,m=1e18;for(const t of ap.taxi)if(t.ref!==''||!t.lane)for(let i=0;i<t.pts.length-1;i++){const a=t.pts[i],b=t.pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz||1,u=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L)),q=[a[0]+dx*u,a[1]+dz*u],d=d2(p,q);if(d<m){m=d;best=q}}return m<maxd?best:null};
  const lanes=[];ap.gates=ap.gates.filter(g=>{const q=near(g.pt);if(!q)return false;const d=d2(g.pt,q);g.dir=d>1?[(q[0]-g.pt[0])/d,(q[1]-g.pt[1])/d]:[0,1];lanes.push({ref:'',lane:1,pts:[g.pt,[q[0]+g.dir[0]*3,q[1]+g.dir[1]*3]]});return true});
  ap.taxi.push(...lanes);ap.terminals=[];
  for(const b of ap.buildings){const c=b.pts.reduce((s,p)=>[s[0]+p[0]/b.pts.length,s[1]+p[1]/b.pts.length],[0,0]),gs=ap.gates.filter(g=>d2(g.pt,c)<150);if(gs.length>=2){b.terminal=true;const n=gs.map(g=>parseInt(g.ref)).filter(x=>x==x);b.label=n.length?'Gates '+Math.min(...n)+'–'+Math.max(...n):'Terminal';b.c=c;ap.terminals.push(b)}}
  return ap}
