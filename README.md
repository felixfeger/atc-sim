# LAX Tower (v0.3)

Browser-based ATC simulator, **LAX only**. You are Local Control (north complex): clear arrivals to land on 24R, sequence departures off 24L, authorize runway crossings, hand departures to SoCal Departure. AI runs Ground, SoCal Approach/Departure, Tower South and ATIS, each on its own frequency. Traffic is fictional (invented airlines, real aircraft types).

## v0.6 changes
- **Takeoffs**: press Cleared for takeoff (T) straight from the hold line and the aircraft turns onto the runway along a smooth curve, aligns with the centreline and rolls in one motion (or use Line up and wait (L) then T). It will not start rolling until it is aligned and the runway ahead is acceptable. **Abort takeoff (Z)** works until rotation: the aircraft stops, leaves the runway and calls Ground (-10 points).
- **Line up behind a departure** that is already rolling (past 250 m), and clear it for takeoff once the leader has rotated or passed 1,800 m. Two aircraft can never line up at the same time, and a stopped aircraft on the runway always refuses clearance.
- **Landing leniency**: you are not penalised for clearing a landing with a plane almost off the runway (exiting, more than 14 m from the centreline). The go-around check moved to the threshold (about 250 m out); only a plane actually on the runway (or a vehicle) forces a go-around.
- **Runway crossings**: after landing, aircraft now exit onto the taxiway on the correct side (not a diagonal dash to whichever node is nearest), cross straight and perpendicular, report "clear of runway" on your frequency, and the crossing is counted once. Painted yellow hold-short bars appear where aircraft stop. Tested for perpendicular crossing and exit-side routing.
- **Taxi alignment**: routes now round every corner with fillets, aircraft turn smoothly and slow for corners, runway crossings are straight and perpendicular, and aircraft line up with a proper curve.
- **360 degree tower**: all eight sides are glass (tilted, tinted panes), consoles with small low monitors sit on the back and sides, the front stays clear.
- **Surroundings**: the map importer now also reads OpenStreetMap land use, land cover, parks, water, roads and rail (through OpenFreeMap) and renders them with textures: suburbs, commercial and industrial roofs, woods, sand, water, roads. No more flat green. Run `npm run build:data` again to regenerate `data/klax.json`.
- **OpenAIP**: not used. Its data is CC BY-NC (non-commercial) and needs an API key, which does not fit a public static Cloudflare Pages site. OpenFreeMap gives the same OpenStreetMap land use under ODbL with no key.

## v0.5 changes
- **Aircraft follow the taxiways**: root cause was real OSM taxiways being split at runways, which disconnected the routing graph and sent aircraft in straight lines. The graph now re-bridges dead-end stubs that face each other across a runway (crossings still trigger the hold-short / request-to-cross logic). Aircraft also turn smoothly and slow for sharp corners. New tests assert aircraft stay within 4 m of a taxiway centreline and that runway-split taxiways are reconnected.
- **Textures** (all procedural, no external assets or licences): asphalt with wear and rubber streaks, painted taxiway centrelines and edge lines, runway edge/centreline dashes, threshold bars, touchdown-zone bars, aiming points, concrete aprons with joints, grass, water, glass terminal facades with mullions, concrete walls, gravel roofs.
- **Sky**: gradient dome (day, dusk, night), sun disc, stars, fog by visibility, clouds, rain. **Soft shadows** under aircraft.
- **Realistic tower**: back-wall consoles with several small monitors (air radar, ground radar, status, ATIS, strips, runway lights), keyboards, strip rack, phone panel, headset, binoculars, wall clock, ceiling lights, chair, light gun. Windows stay clear.

## v0.4 changes
- **Walk inside the tower**: W A S D / arrow keys move you around the cab, drag to look, scroll to zoom. The solid back wall has three LIVE screens: **ground radar** (centre), **air radar** (left) and a **status board** (right: time, wind, visibility, ATIS letter, each runway OPEN/OCCUPIED/INSPECTION, emergencies, North/South counts). Windows are not blocked: glass on 270 degrees, 0.75 m sills, slim posts. HUD radars remain.
- **South complex built and fully AI-run**: arrivals on 25L, departures on 25R, Ground South (121.750) pushes/taxis, Tower South (120.950) clears, crossings of 25R handled, inspections and emergencies on both complexes. It keeps landing, taxiing and departing no matter which position you work. You can also work it yourself (choose "South" in free play for Local or Ground).
- **Real frequency set** (RadioReference/AirNav/LAFD): ATIS 133.800 (arr) and 135.650 (dep), Clearance 120.350, Ground N 121.650 / S 121.750, Tower N 133.900 / S 120.950, SoCal 124.900 (arrivals) and 124.300 (departures). Clearance Delivery chatter precedes every pushback.
- **Audio fixed**: you hear ONLY tuned frequencies (own positions always on, nothing leaks in from Ground/Tower you are not working). New Audio panel: speak controller lines (your commands + AI) on/off, pilots on/off, static on/off, volume, Test voice. A watchdog keeps the speech queue from stalling and the old queue bug that dropped newest pilot calls is gone.
- **Hotkeys** moved so WASD can walk: Local F = Contact SoCal; Ground Q = Contact Tower, F = Hold position.
- **New aircraft models**: tapered, up-swept fuselage with window rows, belly and airline livery texture; swept tapered wings with winglets/sharklets/raked tips; nacelles on pylons (4 on the 747, with hump); stabilizers; nose and main landing gear that retract in flight.

## Three positions (pick one at the menu)
| Position | You do | AI runs automatically |
|---|---|---|
| **Local Control** (Tower N 133.900) | landing/takeoff clearances, runway crossings, inspections, emergency returns, handoff to SoCal | Ground, SoCal App/Dep, Tower South |
| **Ground Control** (121.650) | pushbacks, taxi routes (alternate route option), hold/continue, crossing coordination, handoff to Tower | Tower, SoCal, Tower South |
| **SoCal TRACON** (124.900 arrivals / 124.300 departures) | vectors, altitudes, speeds, ILS clearance, handoff to Tower and Center, separation | Ground, Tower |

You hear and see **only the frequencies you are tuned to** (your own are always on; tune others with the speaker icon). Tower never hears Tower South unless you tune 120.950.

## Events
- **Runway inspections** every ~8 min: Airport Ops asks to inspect 24L or 24R; the runway is closed while the truck sweeps it (landings/takeoffs refused, go-arounds if mishandled).
- **Emergencies** every ~12 min: a departure declares Mayday and must return. Tower/TRACON acknowledge, the aircraft flies a pattern back and lands on 24R with priority; new arrivals are paused. AI handles it when you are not that position.

## Other
- **Tower cab** is compact so you can look out easily; placed between the north and south complexes (not surveyed). Default view is 42 degrees with zoom down to 4 degrees.
- **Floor labels**: runway numbers, taxiway letters and gate numbers are painted flat on the ground (one draw call).
- **LAX only**: map import is 3x3 tiles and buildings are kept only on the airfield (within 110 m of taxiways, gates, aprons, runways).
- **Layout** is a CSS grid that always fits the window; side columns scroll inside themselves, nothing is covered by the footer.
- Tutorials: 7 Local lessons, 5 Ground lessons, 6 TRACON lessons; all are completed automatically in the test suite.

## Deploy to Cloudflare Pages (static, no build step)
1. `npm install` then `npm run build:data` (needs network; downloads OpenFreeMap tiles and writes `data/klax.json`). Commit `data/klax.json`.
2. Push to Git. In Cloudflare Pages: framework preset **None**, build command **(empty)**, output directory **/**.
3. `_headers` sets caching. Without `data/klax.json` the app falls back to decoding live tiles in the browser (slower, loads OpenFreeMap on every visit).
Local test: `npm start` then open http://localhost:8080 (ES modules need http). `npm test` runs the automated tests.

## Repo map
```
index.html, _headers, package.json, config/klax.json
data/klax.json            prebuilt airport (generated by build:data)
scripts/fetch-airport.mjs OpenFreeMap tiles -> airport JSON (Node)
src/main.js               boot, cab camera, panels, main loop
src/data/                 openfreemap.js (tile loader), live.js (browser fallback), traffic.js (fictional airlines, aircraft)
src/geo/                  project.js, airport.js (runways/taxiways/gates/terminals), graph.js (routing)
src/sim/                  world.js (state machine, three roles, emergencies, inspections), weather.js, bot.js
src/atc/                  ai.js (Ground/SoCal App/Dep/Tower S/ATIS), comms.js (per-frequency radio + TTS)
src/render/               scene.js (merged map, aircraft models), cab.js (tower interior), sky.js (sun, fog, rain, clouds)
src/ui/                   radar.js (air + ground scopes), advice.js (next action, valid commands)
src/tutorial/tutorial.js  lessons + engine
tests/                    fixtures/airport.js (synthetic airport for tests only), sim.test.js
```
Frequencies (FAA data via AirNav/LAFD airfield diagram): Tower N 133.900 · Tower S 120.950 · Ground N 121.650 · SoCal App 124.900 (090-224) · SoCal Dep 124.300 (west) · ATIS 133.800. Game use only.

## Honest limitations
- **Real map import is still untested** (no network in my build sandbox). If runway refs `24R/24L` or gates aren't in the OpenFreeMap data, the app shows an error instead of faking an airport.
- The tower cab position (config `tower`) is approximate, not the surveyed location.
- Real OSM taxiways can have gaps; routes then fall back to straight lines. Aircraft models are stylized, no airline logos.
- East flow, approach/departure positions for the player, and other airports are not implemented.
