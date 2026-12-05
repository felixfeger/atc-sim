const R=6378137,rad=Math.PI/180;
// Local metres: x = east, z = south (north = -z), y = up.
export const makeProjector=(lat0,lon0)=>{const k=Math.cos(lat0*rad);return(lon,lat)=>[(lon-lon0)*rad*R*k,-(lat-lat0)*rad*R]};
