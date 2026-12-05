// Taxi network: polylines are split at every intersection, then routed with Dijkstra.
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const key=p=>Math.round(p[0]/2)+','+Math.round(p[1]/2);
function inter(A,B){const r=[A.b[0]-A.a[0],A.b[1]-A.a[1]],s=[B.b[0]-B.a[0],B.b[1]-B.a[1]],den=r[0]*s[1]-r[1]*s[0];if(Math.abs(den)<1e-9)return null;
  const q=[B.a[0]-A.a[0],B.a[1]-A.a[1]],t=(q[0]*s[1]-q[1]*s[0])/den,u=(q[0]*r[1]-q[1]*r[0])/den;const e=1e-6;return t<-e||t>1+e||u<-e||u>1+e?null:[Math.min(1,Math.max(0,t)),Math.min(1,Math.max(0,u))]}
export class TaxiGraph{
  constructor(lines,rwys=[]){this.bridges=[];this.n=new Map();this.adj=new Map();const S=[];
    for(const l of lines)for(let i=0;i<l.pts.length-1;i++){const a=l.pts[i],b=l.pts[i+1];S.push({a,b,ref:l.ref,sp:[0,1],bb:[Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1])]})}
    for(let i=0;i<S.length;i++)for(let j=i+1;j<S.length;j++){const A=S[i],B=S[j];if(A.bb[1]<B.bb[0]||B.bb[1]<A.bb[0]||A.bb[3]<B.bb[2]||B.bb[3]<A.bb[2])continue;const h=inter(A,B);if(h){A.sp.push(h[0]);B.sp.push(h[1])}}
    for(const s of S){s.sp.sort((p,q)=>p-q);let pv=null;for(const t of s.sp){const p=[s.a[0]+(s.b[0]-s.a[0])*t,s.a[1]+(s.b[1]-s.a[1])*t];if(pv&&dist(pv,p)>.5)this.link(pv,p,s.ref);pv=p}}this.bridge(rwys)}
  // OSM often ends a taxiway at the runway edge and restarts it on the far side. Reconnect dead-end stubs that face each other across a runway.
  bridge(rwys){for(const r of rwys){const [ax,az]=r.a,L=Math.hypot(r.b[0]-ax,r.b[1]-az),u=[(r.b[0]-ax)/L,(r.b[1]-az)/L],n=[-u[1],u[0]],hw=r.w/2,P=[],M=[];
    for(const [k,p] of this.n){const s=(p[0]-ax)*u[0]+(p[1]-az)*u[1],l=(p[0]-ax)*n[0]+(p[1]-az)*n[1],al=Math.abs(l);if(s<-20||s>L+20||al<hw+2||al>hw+120)continue;
      const nb=this.adj.get(k);if(!nb.length||!nb.every(e=>{const q=this.n.get(e.to);return Math.abs((q[0]-ax)*n[0]+(q[1]-az)*n[1])>al-.5}))continue;(l>0?P:M).push({k,p,s,l})}
    for(const A of P){let best=null,bd=1e9;for(const B of M){const ds=Math.abs(A.s-B.s);if(ds>30)continue;const d=ds*3+Math.abs(A.l)+Math.abs(B.l);if(d<bd){bd=d;best=B}}
      if(best&&!this.adj.get(A.k).some(e=>e.to===best.k)){const sm=(A.s+best.s)/2,E=sg=>[ax+u[0]*sm+n[0]*sg*(hw+6),az+u[1]*sm+n[1]*sg*(hw+6)];this.bridges.push({c:[ax+u[0]*sm,az+u[1]*sm],u,n,hw});this.link(A.p,E(1),'');this.link(E(1),E(-1),'');this.link(E(-1),best.p,'')}}}}
  node(p){const k=key(p);if(!this.n.has(k)){this.n.set(k,p);this.adj.set(k,[])}return k}
  link(p,q,ref){const a=this.node(p),b=this.node(q);if(a==b)return;const w=dist(p,q);this.adj.get(a).push({to:b,w,ref});this.adj.get(b).push({to:a,w,ref})}
  nearest(p,ex=null){let best=null,m=1e18;for(const [k,q] of this.n){if(k===ex)continue;const d=dist(p,q);if(d<m){m=d;best=k}}return best}
  route(a,b,closed=new Set()){if(!this.n.has(a)||!this.n.has(b))return null;const D=new Map([[a,0]]),prev=new Map(),done=new Set();
    while(true){let u=null,m=1e18;for(const [k,d] of D)if(!done.has(k)&&d<m){m=d;u=k}if(u==null)return null;if(u==b)break;done.add(u);
      for(const e of this.adj.get(u)){if(closed.has(e.to))continue;const nd=m+e.w;if(nd<(D.get(e.to)??1e18)){D.set(e.to,nd);prev.set(e.to,{u,ref:e.ref})}}}
    const ks=[b],refs=[];for(let k=b;k!=a;){const p=prev.get(k);ks.push(p.u);if(p.ref&&refs[0]!==p.ref)refs.unshift(p.ref);k=p.u}
    return {pts:ks.reverse().map(k=>this.n.get(k)),refs,len:D.get(b)}}}
