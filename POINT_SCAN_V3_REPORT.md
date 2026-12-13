# Full-scene point cloud v3: report

Status: code written and syntax-checked (all 17 inline scripts pass node --check). Person and ferry templates unit-tested in Node (point counts, determinism). **No WebGL rendering was seen by me, no screenshots at the ten viewpoints were taken, and no FPS, GPU memory or draw-call figures were measured.** A user screenshot of v2 on a real device showed points rendering, plus solid grey promenade tiles, a solid blue water surface and a dark figure; v3 targets those but the fix is unverified.

Base: v2 (copied, untouched). Earlier artifacts, Stage 2 and Stage 3 are unchanged.

## Changes
1. **Catch-all solid hiding.** Every render, any mesh or line outside the point layers (new top-level objects included: late-loaded ground, water and flood meshes) is hidden in POINT SCAN, except the sky and the FLOAT/city groups already handled. Rain lines and snow are now hidden too (replaced by the air layer). Counter window.__swept records how many objects were swept.
2. **People as articulated point figures** (was a 20-point blob): template 360 points (head 40, torso 120, legs 2x70, arms 2x36), fixed shuffled order so any prefix covers the body. Per-person gait phase advances with distance travelled; legs and arms swing, amplitude fades to near zero when a person stops. Heading axis of the source sprites was not verified, so the swing direction may look sideways until tested.
3. **Vehicles**: 780-point templates from each model's own triangles; every fourth point sits on a bounding-box edge to keep silhouettes (was 42 points). Cars/vans 260 base points, buses/trucks 420.
4. **Ferries**: 1,800-point hull, deck and cabin template (was 150), with outline edges.
5. **Distance level of detail for agents**: points per agent = base x preset / (1 + (d/d0)^1.6), clamped to a floor (people 18, vehicles 36, ferries 60). Deterministic, no randomness per frame. Preset multipliers: Performance 0.3, Balanced 0.6, High 1, Very High 1.8, Maximum 3. Agent buffer 200k to 700k points.
6. **AIR layer** (new panel under the Living city controls): wind motes, rain (four-point streaks), snow and fog, all as points in a camera-centred box (closed-form positions, nothing rebuilt per frame, static air does not slide with the camera). Rain and snow follow the app's procedural weather state; wind speed comes from the CFD field where the camera is inside it, else the speed slider; wind direction is a slider and is an assumption. Pools: wind 70k, rain 160k, snow 90k, fog 90k points before the preset scale.

## Not converted or not done (honest list)
- Window frames, mullions, cornices, rooftop equipment, façade detail: no data.
- Bridges and elevated structures: no separate geometry in the project.
- Curbs, steps, ramps, retaining walls, road markings, bike lanes, traffic signals as separate objects: only whatever the OSM ribbons and instanced markers already carry.
- Bathymetry and submerged ecological structures: none exist in the project data.
- Groups talking, people sitting, entering buildings, ferry-terminal behaviour: the simulation has no such states; not added.
- Air temperature, humidity, pressure: no data in the project; not drawn.
- Fog uses a state name match (fog, mist, overcast); the app may not expose such a state.
- Day/night, streetlight and window lighting, seasonal vegetation: unchanged from v2, not re-checked.
- Point counts by layer at the ten viewpoints: not measured. Static counts are in the v2 report; the agent counts are shown by window.__scan debug (S.dynCnt).

## Modes
MATERIAL and POINT SCAN only. The HYBRID button was removed at your request; its code is no longer reachable from the interface.
