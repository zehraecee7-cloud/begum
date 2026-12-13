# FLOAT Lower Manhattan — WebXR Quest 3 Hand Navigation (1:70)

This package preserves the uploaded full-scene FLOAT Lower Manhattan point-cloud viewer and adds Quest 3 native WebXR hand locomotion plus desktop MediaPipe hand tracking. It is a static GitHub Pages site: no backend, Node server, or build step.

## Project files
- `index.html` — original full-scene viewer with XR controls injected
- `model.b64.txt` — packed city/building model
- `ground.json.txt`, `full.json.txt`, `city.json.txt`, `float_html.json.txt`, `float_presets.json.txt`, `surfaces.json.txt`, `trees.json.txt`, `people.json.txt`, `wind.json.txt`, `fill.json.txt`, `boundary.json.txt` — source model layers and data
- `js/xr-hand-nav.js` — XR lifecycle, native hand joints, locomotion, desktop MediaPipe
- `js/gestures.js` — shared normalized pinch classifier and hysteresis
- `tests/gesture-tests.html` — browser tests for gesture logic

## Publish on GitHub Pages
1. Extract this ZIP.
2. Upload **all contents inside this folder** to the root of a GitHub repository. Keep `model.b64.txt` and all JSON data files beside `index.html`.
3. In repository Settings → Pages, publish from the `main` branch and `/ (root)`.
4. Open the generated HTTPS URL on desktop or Quest 3 Browser. All local asset paths are relative, so a repository subpath is supported.
5. Quest 3: press **ENTER VR · QUEST 3** and show your hands. Desktop: press **START CAMERA** and allow webcam permission.

CDN dependencies in the original viewer are pinned (Three.js r128, OrbitControls r128, Earcut 2.2.4). MediaPipe Tasks Vision is pinned to 0.10.14 and its hand model is fetched from Google's public model hosting.

## Controls
- Thumb tip + index tip pinch: walk forward while held.
- Thumb tip + pinky tip pinch: rotate right while held.
- Thumb tip + ring tip pinch: rotate left while held.
- Hand lost / no pinch: stop.
- Both hands are sampled. When commands conflict, priority is WALK → RIGHT → LEFT.
- Pinch distance is normalized by wrist-to-index length. Press threshold 0.34, release threshold 0.46 (hysteresis).

## 1:70 scale transform
The imported city is authored in local metres with Z-up. In VR:
- The complete city/point-cloud root is scaled by 1/70.
- A separate camera locomotion rig is also scaled by 1/70. WebXR head pose is left in its native tracking coordinates and transformed by the rig hierarchy exactly once; it is never manually multiplied.
- Therefore a 1.60 m physical eye height appears as `1.60 / 70 = 0.02286` scene metres. Head orientation remains natural; physical head translation is proportionally reduced in the miniature model.
- The model's Z-up frame is rotated into WebXR's Y-up frame.
- Walk speed and starting position are converted to 1:70 coordinates. The VR camera clipping range is adjusted for the small scene.
- Spawn is set near the supplied FLOAT Seaport / Pier 15–17 preset. It is a design test spawn, not a surveyed safe walking surface.

This is intentionally the **miniature architectural model experience**, not a 1:1 human-scale city walkthrough.

## Limitations and validation
- The uploaded source report says the point-cloud v3 project was syntax-checked but not rendered/validated in WebGL. This integrated build has JavaScript syntax checks, but it has **not** been run on a physical Quest 3 or verified with live WebGL rendering.
- WebXR requires a secure context and a browser supporting `immersive-vr` and `hand-tracking`. `hand-tracking` and `local-floor` are requested as optional features; if Quest Browser does not grant hand joints, the VR session may start without gesture navigation.
- Desktop webcam access requires HTTPS (or localhost). If MediaPipe GPU initialization fails, the code retries with CPU.
- The source city model is large. Its actual Quest frame rate and memory use must be measured on-device; the supplied source performance notes explicitly state that no GPU timing or Quest headset test was performed.
- The source includes no complete surveyed pedestrian infrastructure or bathymetry; do not interpret the point cloud as a construction-accurate walkable environment.
- The VR status is shown in a small peripheral beacon and the top-right readout. The original desktop viewer and its existing view controls remain available.

## Test gestures
Open `tests/gesture-tests.html` through the GitHub Pages URL. It runs six browser-side tests for pinch selection, priority, hysteresis, and stop-on-hand-loss.
