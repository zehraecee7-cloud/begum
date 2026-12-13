# Click-to-walk: report

Built into the adaptive point-scan version only. The main artifact is unchanged.

## What it does
- Click the LOCATOR minimap: the click becomes local metres (same frame as the corrected model), a destination marker is placed (orange diamond on the minimap, orange ring and pole in 3D), the camera glides on an arc to eye height 1.7 m above the walkable surface, and first-person walk mode starts (WASD, mouse-look, speed menu unchanged).
- Click again at any time, including while walking, to relocate. The cyan arrow on the minimap is you; the orange diamond is the destination.
- "Back to previous view" (top right while walking) restores the camera you had before the first click. Esc or F still exits walking.
- No point cloud is rebuilt; the existing chunks and LOD follow the camera.

## How placement works (all derived from the model's own geometry)
- Buildings: roof faces of the active building meshes are rasterised to a 2 m occupancy grid (about 75 ms, 13.4% of the window). A clicked point inside a footprint, or within 1.2 m of one, moves to the nearest free cell (search up to 160 m).
- Water and off-terrain: ground height below 0.3 m counts as not walkable (same test the existing walk mode used).
- FLOAT: upward faces below 8 m in the FLOAT groups are rasterised to a 2 m deck-height grid (built when you click, using current visibility and water level).
- Facing: toward the clicked point when it was moved 4 m or more, otherwise toward the longest clear line of sight.
- Collision: walking is blocked by building cells and water; sliding along one axis is allowed.

## Tests (stub emulator, no WebGL; 0 console errors)
| Location (approximate coordinates, typed from memory) | Result |
| --- | --- |
| Street, Wall St and William St | Clicked point was inside a footprint; moved 18 m to open ground |
| Battery waterfront promenade | Moved 2 m (too close to a wall) |
| Pier 17, Seaport | Placed with no move, but ground height there is 6.5 m: the terrain model has land there, not a pier |
| Public plaza, Bowling Green and Zuccotti Park | Placed with no move |
| FLOAT V01 centre | Placed on a flat surface at 0.44 m from the FLOAT geometry |
| East River open water | Moved 14 m to the Brooklyn shore |
| Real minimap click | Entered walk mode, 18 m move out of a footprint |
| 12 timed run-and-turn legs | 0 samples inside a building |
| Scan mode | Destination marker visible, 0 solid city meshes |
| Back button | Camera restored to the previous overview |

## Where accurate pedestrian placement is not possible
- Piers, boardwalks, promenades over water, and stairs or ramps: no geometry in the data (the register already notes "No data" for waterfront structures). Walking on a pier works only where terrain or the FLOAT geometry supplies height.
- Sidewalks, curbs and street crossings: not modelled; the street surface is terrain plus assumed ribbons. You can stand in a roadway.
- Building entrances, plazas on decks, bridges, underpasses and multi-level ground: one height per point only.
- FLOAT: the 0.44 m surface is geometry from the HTML design; nothing documents that it is a walkable deck. Heights are fixed when you click and do not follow the water if it changes while you walk.
- Buildings come from OSM massing: missing or misplaced footprints mean missing or misplaced collision.

## Not done / differences from the brief
- There is one map (the minimap); no separate main map, and the minimap has no zoom or pan to preserve.
- Not tested with real WebGL, a mouse on a physical device or a headset.
