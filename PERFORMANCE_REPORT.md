# Full point scan: adaptive rendering (separate version)
The original application (version 1797113879-a049 of the first artifact) is unchanged.

## Bottlenecks found by reading the code (not by GPU profiling)
1. Every static point set was drawn in full every frame (about 6.4 M points). All objects had frustum culling off, because points are stored in the HTML's frame, so off-screen points still ran the vertex shader.
2. Camera-following detail (up to about 1.3 M points) was re-sampled at random on the CPU every time the camera moved about 35 m, then re-uploaded. That is both a CPU spike and the cause of unstable point patterns.
3. Flood changes looped over 520 k terrain points on the CPU and re-uploaded a per-point attribute.
4. Per-frame allocations (a Matrix4 and a Vector2 every frame) and moving agents regenerated at 30 Hz even when the camera was far away.
5. One material per object, and additive blending over every point, so overdraw scales with the number of points drawn.

## What changed
- All static point sets are split into 600 m chunks, one buffer and one bounding sphere each (681 chunks, about 13.5 M points in the pool, double the previous density).
- Each chunk's points are stored in a fixed seeded order. The number drawn is the first n of them, so density rises and falls continuously with no point ever moving. n comes from camera distance (scaled by field of view), view angle and per-category parameters. Buildings, building edges, streets, terrain, water, vegetation, coast and FLOAT each have their own curve and floor. Edges keep a high floor so outlines survive at distance. FLOAT keeps the highest floor.
- Chunks outside the view frustum, or hidden in the legend, are not drawn. A change in drawn count is eased (about 0.14 s time constant).
- Near the camera, extra points for the same surfaces are generated once per cell (seeded, so identical every time) and cached; up to 9 cells fade in by count. Cells outside the budget fade out.
- A quality budget (Performance 1.6 M, Balanced 3.6 M, High 7 M, Maximum 20 M base points) lowers the distance scale when exceeded. The existing density slider multiplies that scale.
- Auto quality: steps down after about 2 s above 26 ms, up after about 8 s below 18.5 ms, at most once per 6 s, and blocks stepping up for 60 s after a down-step that followed an up-step.
- WebXR profile (1.4 M budget, no detail cells) is used when an XR session is presenting. This was not tested in a headset.
- Flood tint is now computed in the terrain shader from the water level uniform, so a level change costs no CPU or upload. The flood data and level are unchanged.
- Shader code, palettes and look are unchanged apart from the earlier coordinate-frame patches.
- Diagnostics panel (View tab, hidden by default) and a switch that turns the adaptive system off to compare.

## Measured here (counts, not frame rate)
Stub emulator without WebGL; no GPU timing was possible.
| View (High quality) | Points drawn, adaptive | Points drawn, all (switch off) | Draw calls adaptive / all |
|---|---|---|---|
| Aerial, whole area | 1.58 M | 13.4 M | 560 / 679 |
| Neighbourhood | 3.34 M | 13.4 M | 290 / 680 |
| Street | 4.28 M (0.32 M of it cell detail) | 13.4 M | 531 / 680 |
| Dense buildings | 0.89 M | 13.4 M | 199 / 680 |
| FLOAT | 5.07 M (0.73 M detail) | 13.4 M | 466 / 680 |
Quality levels at the neighbourhood view: Performance 1.60 M, Balanced 2.85 M, High 3.34 M, Maximum 4.86 M.
Continuity: during a 241-frame fly-in the drawn count changed by 0.17% per frame (median) and 4.7% at most. Points are identical after leaving and returning. The LOD update takes about 0.35 ms of CPU; one detail-cell build took up to 34 ms. Geometry memory is about 230-250 MB. Daytime, night and flood levels ran without errors.

## Not measured
Frame rate, GPU time and real shader cost, because the test environment has no WebGL. Do not treat the point counts as a frame-rate result.

## How to measure it yourself
1. Open the artifact in Chrome, choose Full point scan, tick Performance diagnostics in the View tab.
2. Set quality to High. Fly to each view, wait about 5 s, and note FPS and ms.
3. Untick "Camera-adaptive density" to draw every point, wait, and note FPS and ms at the same views.
4. Repeat with Performance and Maximum. Chrome DevTools > Performance (or chrome://gpu) gives GPU time.

## Known limits
- Draw calls are still several hundred in wide views; merging further would need a different chunk scheme.
- No occlusion culling was implemented.
- Pool memory (about 230 MB) is allocated whatever the quality, including WebXR.
- Orbit mode cannot zoom closer than 2.5 km; street levels come from walk mode.
- Windows and facade details exist only as far as the building models contain them.
