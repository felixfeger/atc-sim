// Pulls vector tiles (OpenMapTiles schema, OSM data) from OpenFreeMap at runtime. Browser only.
// Decoder (VectorTile, Pbf) is injected so the same code runs in the browser (live.js) and in Node (scripts/fetch-airport.mjs).
export async function loadFeatures(lon,lat,{VectorTile,Pbf,cache=null,z=14,r=2,layers=['aeroway','building','landcover','landuse','water','park','transportation']}){
  const tj=await (await fetch('https://tiles.openfreemap.org/planet')).json(),tpl=tj.tiles[0];
  const n=2**z,rl=lat*Math.PI/180,cx=Math.floor((lon+180)/360*n),cy=Math.floor((1-Math.log(Math.tan(rl)+1/Math.cos(rl))/Math.PI)/2*n);
  const jobs=[];
  for(let dx=-r;dx<=r;dx++)for(let dy=-r;dy<=r;dy++)jobs.push((async()=>{
    const x=cx+dx,y=cy+dy,url=tpl.replace('{z}',z).replace('{x}',x).replace('{y}',y);
    let res=cache&&await cache.match(url);if(!res){res=await fetch(url);if(!res.ok)return[];if(cache)await cache.put(url,res.clone())}
    const vt=new VectorTile(new Pbf(new Uint8Array(await res.arrayBuffer()))),out=[];
    for(const L of layers){const ly=vt.layers[L];if(!ly)continue;for(let i=0;i<ly.length;i++){const f=ly.feature(i);out.push({layer:L,props:f.properties,geom:f.toGeoJSON(x,y,z).geometry})}}
    return out})());
  return (await Promise.all(jobs)).flat()}
