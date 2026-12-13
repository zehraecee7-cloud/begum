# Alignment report: third-party Manhattan OSM layer vs B-04 (local frame)
Status: preliminary. Both layers derive from OSM footprints, so this is a registration between two OSM-derived models, not validation against survey. B-04 is not validated.

## Datasets and frames
| Layer | Source frame | Vertical | Transformation applied |
|---|---|---|---|
| B-04 base (52,943 volumes) | Local metres, origin lat 40.76581, lon -73.97318, x east, y north, equirectangular with cos(lat0), R=6378137 | heights from OSM, not a datum | none (reference) |
| Third-party OSM layer (CC BY 4.0) and its gap-fill | HTML Web-Mercator model units; lon/lat via the HTML's anchor formula (REAL 0.759; 110,574 m/deg latitude, 111,320*cos m/deg longitude) | heights as supplied, no datum stated | converted to lon/lat, then to the B-04 frame |
| HTML FLOAT design | same HTML units | HTML y with its -2.1 m group offset | same conversion and correction |
| LiDAR terrain | EPSG:6539, NAVD88 | NAVD88 | resampled to the local frame (unchanged) |

## Findings
1. The HTML's latitude conversion uses 110,574 m/deg (the equatorial value). The B-04 frame uses 111,319.5 m/deg. Converting between them stretches the third-party layer's north-south axis by 111319.5/110574 = 1.0067 (equivalently, a correction factor of 0.9933).
2. A free fit of translation, anisotropic scale and rotation gave sx 0.9994, sy 0.9918, rotation about 0.00 rad. The fit on the west half and the fit on the east half both gave sy of 0.9921 and 0.9918. So the derived factor is supported by the data, not tuned to it.
3. No rotation error. The remaining difference is a translation of about +47 m east, -33 m north (about the centre x -3250, y -6550).

## Error before and after (footprint IoU at 4 m cells; 1.0 = identical)
| Transform | IoU all | West half | East half |
|---|---|---|---|
| As delivered (identity) | 0.261 | 0.151 | 0.281 |
| Previous: translation +48 E, -40 N | 0.492 | 0.361 | 0.514 |
| Derived scale 0.9933 + translation +47, -33 (now used) | 0.589 | 0.392 | 0.625 |
| Free fit (reference only, not used) | 0.608 | 0.414 | 0.643 |
Per-tile (800 m) best shifts under the old transform ranged from -48 m N (north tiles) to -28 m N (south tiles): a 20 m systematic drift that a single shift cannot remove.

## Remaining limits
- IoU stays near 0.6 overall and about 0.4 in the west. After a rigid-plus-scale correction, the rest is content difference (different building generalisation, missing or extra footprints, OSM edit dates), which I have not shown to be a transform error. I did not move individual buildings.
- The west half is worse; I have not identified why. A local drift or different source vintage are both possible and untested.
- Control points were footprints only. I did not use named landmarks, and I did not test against the surveyed shoreline or terrain.
- The FLOAT design uses the same corrected conversion for its positions only; its internal geometry was not rescaled (0.7% of a 30 m unit is about 0.2 m).
- Not yet validated against an independent source such as NYC DCP building footprints. That is the recommended next check.
