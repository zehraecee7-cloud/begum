# Dense point-scan v2: conversion report

Status: code written and syntax-checked; the new near-field sampler was unit-tested in Node on synthetic geometry (determinism, prefix property, counts). **No WebGL rendering has been seen.** The build environment has no WebGL, so no screenshots exist at the eight required viewpoints, no frame rates were measured, and GPU memory and draw calls were not measured. Everything below marked "computed" comes from code constants and the data files, not from a running browser.

Base: the latest local build (pub2, 2026-12-13 07:43), copied. The main artifact, the adaptive artifact and all earlier files are untouched. Patches are scripted (patch.py) so every change is auditable.

## What changed
1. Modes: MATERIAL (unchanged architectural view), POINT SCAN (all converted layers as points, original meshes hidden), HYBRID (point scan plus the original solid materials inside a box around the camera; hard-edged reveal, size follows camera height; clipping planes on standard materials; flood-water shader meshes stay hidden).
2. Density presets High, Very High, Maximum (auto quality off). Base budget of visible points: 7 M / 13 M / 26 M.
3. New near-field tier: 100 m cells built on demand around the camera, deterministic (seeded by cell and layer), prefix-stable (terrain and water use the R2 low-discrepancy sequence, so any prefix is evenly spread; surfaces use a stored random order), built in about 4.5 ms slices per frame, partial buffer uploads, LRU eviction under a memory budget. Density fades in continuously with distance by drawing a longer or shorter prefix; points never move.
4. Waterfront structures (185 polygons, about 0.2 km2: piers, quays) were not sampled before; now converted, own warm colour, plus near-field cells.
5. Larger static pools: terrain 1.04 M to 1.4 M, water 2.4 M to 3.2 M, trees 2.4 M to 3.8 M, edges 450 k to 650 k. FLOAT architecture density from about 1 to 14 points per m2 (cap 700 k per layer).

## Near-field tier by preset (computed from code)
| Layer | High | Very High | Maximum | unit |
| --- | --- | --- | --- | --- |
| Building surfaces | 5 | 11 | 24 | points per m2 |
| Building edges | 30 | 64 | 140 | points per m |
| Road, path, crossing, green ribbons | 6 | 14 | 30 | per m2 |
| Piers | 8 | 18 | 40 | per m2 |
| Terrain | 3 | 7 | 16 | per m2 |
| Water | 2.4 | 5.4 | 12 | per m2 |
| Radius at neutral zoom | 130 m | 190 m | 270 m | |
| Cells held at most | 20 | 28 | 38 | |
| Points held at most | 3.5 M | 7 M | 12 M | about 15 bytes each |

Water points follow the water level through the existing shader (height set from the live level), so they update with level changes.

## Static pool by layer (computed; same for all presets, the preset sets how many are drawn)
| Layer | Points | Note |
| --- | --- | --- |
| Buildings, B-04 + fill | 5,400,000 | 4.8 M + 0.6 M; HTML source 3.8 M |
| Building edges | 650,000 | |
| Roads, paths, crossings | 1,160,000 | 640 k + 400 k + 120 k |
| Green areas | 320,000 | |
| Coastline | 140,000 | |
| Piers, waterfront structures | 900,000 | area about 198,800 m2 x 20, capped |
| Terrain | 1,400,000 | land cells without buildings |
| Water | 3,200,000 | |
| Trees | 3,791,168 | 12,808 trees x 296 |
| FLOAT architecture | not computed | 14 per m2 per layer, 8 k to 700 k per layer; depends on the loaded design |
| Agents (vehicles, people, ferries, markers) | up to 200,000 | dynamic |

Static total about 17.0 M plus FLOAT and agents, roughly 260 MB of geometry before the near-field tier. That is a heavy page; Maximum may fail on weak GPUs. Untested.

## Not converted, or no source geometry
- Façade windows, glazing, frames, mullions: the building data has volumes only; no window geometry exists, so none is drawn as geometry.
- Bridges and elevated structures: no separate geometry in the data; any in the building mesh are sampled as buildings.
- Curbs, steps, ramps, retaining walls: no geometry in the data (road ribbons are flat).
- Seawalls: only as the coastline line and flat waterfront polygons.
- Submerged terrain and bathymetry: no usable bathymetry; water points carry a constant depth value.
- Flood-water surface meshes (custom shader): hidden in POINT SCAN (water points represent water); not shown in HYBRID.
- Roads and footways as line layers are represented through their ribbon meshes.
- Stage 3 Option B and C massing models are not in this app.
- Fine-tier tree detail: not added; trees use the static pool only.

## Confirmation about solid meshes
In POINT SCAN the existing code hides every top-level solid and, each frame, the city and FLOAT meshes; that is unchanged. By code reading, no solid mesh remains visible; this was not confirmed on screen. In HYBRID solids are shown on purpose.

## Still to do
Run in a WebGL browser; capture the eight views and the High, Very High, Maximum comparison; measure real point counts, memory, draw calls and frame time.
