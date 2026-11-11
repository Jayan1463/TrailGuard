# Feature Inventory

## Root TrailGuard Web

- Node selection: `RoutePlanningPanel` changes start/destination IDs held by `App`.
- Preset scenarios: panel callback updates endpoints and immediately routes.
- Algorithm selection: A* or Dijkstra; changing it reroutes an existing result.
- Walking pace: 3/4/5 km/h affects estimated duration, not path cost.
- Safety routing: `TrailGraph.initialize` omits closed/restricted edges.
- Map: `TrekkingMap` renders OSM tiles, all segment statuses, nodes, selection popups, and the computed geometry.
- Save/load/delete/clear: browser `localStorage` via `savedRoutesStorage`.
- GeoJSON/GPX: `routeExport`, Blob/ObjectURL browser download.
- Dataset modal: explains synthetic data/topology.
- Errors: validation/no-route text in planning panel; storage/export errors logged or alerted.

## TrailGuard Mobile SDK 58

- Selection through map tap/drag, local/online search, GPS, manual coordinates, and dataset node browser.
- Segment-level snapping to the nearest open polyline with a 1 km threshold.
- Temporary access nodes, proportional partial-edge cost, and same-segment direct edges.
- A* with safe heuristic scaling and stale-entry suppression; Dijkstra reference.
- Route sheet with cost, duration, algorithm, snapping explanation, pace, steps, real comparison metrics, save/export.
- Dashed off-trail access connectors and snapped-point markers.
- Saved routes via AsyncStorage, including synthetic endpoint restoration.
- Light/dark/system theme and safe-area-aware tab UI.
- Offline graph works without network; OSM tiles/Nominatim do not.
- Safety centre and several widget files are roadmap/informational, not emergency implementations.
- Settings toggles for hazards/elevation/node markers are currently screen-local; theme, pace navigation, and permission actions are functional.

## Advanced Android TrailGuard

- Worldwide address search and reverse geocoding.
- Current location and continuous GPS watch.
- OSRM route calculation with geometry and steps.
- Navigation HUD, 30 m maneuver advancement, 65 m off-route threshold, ETA/distance updates.
- Mont Blanc terrain engine with trekking/jeep/motorcycle/mountain-bike access rules.
- Shortest/easiest/balanced/vehicle profiles.
- DEM point lookup, calibrated landmarks, slope/elevation profiles.
- Surface breakdown, warnings, route choices, transport selector.
- Saved routes and GeoJSON/GPX.
- Ten safety roadmap cards explicitly marked future.
- Platform map abstraction: native MapView and web implementation; WebView Leaflet bridge also exists.

## Cube client and API

- Registration/login/profile and demo-role switching.
- Forgot-password endpoint generates a token but no email delivery integration.
- Dashboard metrics and unread notification count.
- 3D cube manipulation, move pad, scramble, reset, undo/redo, color editing.
- Scramble inversion solver and playback. Arbitrary facelet input receives fixed educational moves after limited validation.
- Timer with hold/ready/running/stopped state and solve persistence.
- Statistics: total, best, average, Ao5/Ao12, distributions, recent trend.
- Tutorials/category filter and algorithm practice.
- Challenges, submission, leaderboard, sharing.
- Saved cube states.
- Notifications and mark-all/single read.
- Admin reports/user list/tutorial creation/challenge creation.
- MySQL persistence with volatile mock fallback.

## Unsupported or incomplete

- No certified real-world TrailGuard safety data.
- No production offline raster pack manager.
- No emergency communications implementation.
- No Cube email sender, refresh tokens, token persistence, rate limiting, or general arbitrary-state solver.
- No end-to-end UI automation or production deployment manifests.
