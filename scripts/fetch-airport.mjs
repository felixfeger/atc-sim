// Run once locally (needs network): npm run build:data  ->  writes data/klax.json (commit it; Cloudflare Pages serves it statically).
import fs from 'node:fs';import {createRequire} from 'node:module';
import {loadFeatures} from '../src/data/openfreemap.js';import {buildAirport} from '../src/geo/airport.js';
const require=createRequire(import.meta.url),{VectorTile}=require('@mapbox/vector-tile'),Pbf=require('pbf');
const cfg=JSON.parse(fs.readFileSync(new URL('../config/klax.json',import.meta.url)));
const feats=await loadFeatures(cfg.center[0],cfg.center[1],{VectorTile,Pbf});const ap=buildAirport(feats,cfg);
if(!ap.ends[cfg.arr]||!ap.ends[cfg.dep])throw new Error('Runways not found: got '+Object.keys(ap.ends).join(','));
fs.mkdirSync(new URL('../data/',import.meta.url),{recursive:true});fs.writeFileSync(new URL('../data/klax.json',import.meta.url),JSON.stringify(ap));
console.log('runways',Object.keys(ap.ends).join(' '),'| taxi',ap.taxi.length,'gates',ap.gates.length,'terminals',ap.terminals.length,'buildings',ap.buildings.length);
