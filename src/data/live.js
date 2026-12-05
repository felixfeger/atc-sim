// Browser-only fallback: decode OpenFreeMap tiles live when data/klax.json isn't deployed.
import {VectorTile} from 'https://esm.sh/@mapbox/vector-tile@1.3.1';
import Pbf from 'https://esm.sh/pbf@3.2.1';
import {loadFeatures} from './openfreemap.js';
export const loadLive=async(lon,lat)=>loadFeatures(lon,lat,{VectorTile,Pbf,cache:await caches.open('klax-tiles')});
