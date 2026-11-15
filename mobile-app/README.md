# TrailGuard Mobile

TrailGuard is an Expo and React Native trekking-route demonstration app for iOS and Android. It plans the minimum-cost route through a bundled trail graph, compares A* with Dijkstra, displays the exact trail geometry on a native map, saves routes locally, and exports GeoJSON or GPX.

The current application uses Expo SDK 58, React Native 0.88, React 19, and TypeScript 6.

> Safety notice: the Silverpine Alpine Reserve dataset is synthetic. It exists to demonstrate graph routing, snapping, restrictions, persistence, and map rendering. It is not verified navigation data and must not be used for real wilderness travel.

## What the app includes

- Native interactive map with OpenStreetMap raster tiles.
- Tap, drag, search, GPS, or manual-coordinate endpoint and ordered-waypoint selection.
- Exact point-to-trail-polyline snapping instead of nearest-node-only snapping.
- A* minimum-cost routing with an admissible geographic heuristic.
- Independent Dijkstra routing for correctness comparison.
- Automatic exclusion of closed and restricted trails.
- Exact reconstruction of the selected segment costs and ordered geometries.
- Direction-safe temporary splits for one-way and bidirectional trails.
- Configurable strict access limits of 250 m, 500 m, or 1 km.
- Visible dashed access lines when a selected pin is off the trail.
- Saved routes in AsyncStorage.
- GeoJSON RFC 7946 and GPX 1.1 export through the native share sheet.
- Trail topology browser, offline-data information, safety roadmap, and settings.
- Light, dark, and system appearance modes.
- iOS and Android foreground-location permission handling.

## Using the mobile interface

- The planner identifies the Silverpine demo coverage before planning. Unsupported start, destination, or stop coordinates show an inline explanation and disable planning; **Try demo** explicitly restores the sample endpoints and map region.
- Tap **Plan your walk** to collapse the planner and reveal more of the map. Tap it again to expand. **Stops & options** contains waypoint ordering, trail-access limits, and the algorithm selector. The form scrolls while the primary actions remain available.
- Changing an endpoint through search, GPS, coordinates, or the map clears the previous route. Switching tabs preserves the current planner. Changing walking pace updates the estimated duration.
- Saved routes can be reopened from **Saved**. The empty library links back to Explore.
- Settings show fixed restrictions and unavailable features honestly: hazard exclusion and node markers are always on; elevation-aware pacing is planned. Regional raster packs are not installed; only the synthetic routing graph is bundled.

UI verification used local Playwright Chromium at 320, 393, and 430 px widths for coverage recovery, options, routing, themes, navigation, saved-route reload, and information screens. The browser preview substituted native map, GPS, safe-area and status-bar APIs; it does not validate physical-device map rendering, location permissions, or gestures. TypeScript, 25 routing tests, and an iOS Metro export also passed.

## Current dataset

The bundled `Silverpine Alpine Reserve` demonstration dataset contains:

- 18 trail nodes.
- 24 trail segments.
- 20 open, routable segments.
- 3 closed segments.
- 1 restricted segment.
- Bidirectional geometry for the current dataset.
- Node coordinates, names, types, descriptions, and elevations.
- Segment geometry, distance cost, status, difficulty, and direction.

`S-07`, `S-22`, and `S-23` are closed. `S-14` is restricted. These segments remain visible on the map but are never inserted into the usable routing adjacency list.

## Technology stack

- Expo `58.0.23`
- React Native `0.88.1`
- React `19.3.0`
- TypeScript `6.0`
- `react-native-maps` for the map, markers, tiles, and polylines
- `expo-location` for foreground GPS access
- AsyncStorage for saved routes
- Lucide React Native for icons
- Vitest for algorithm and data regression tests

No server or database is required for core route planning. The graph, routing algorithms, restriction rules, and geometry are bundled with the app.

## Application navigation

The bottom navigation contains four primary areas:

1. **Explore** — endpoint selection, map interaction, route planning, route metrics, saving, and export.
2. **Saved** — locally stored routes, map reload, delete, clear, and export.
3. **Safety** — current emergency guidance and clearly marked future safety modules.
4. **Settings** — theme, walking pace, location permission, offline information, and trail dataset access.

The Trail Network and Offline Maps views are sub-screens opened from Settings or the map information action.

## Route-planning pipeline

The entire route calculation follows this order:

1. Validate start, ordered waypoints, destination, and the selected maximum access distance.
2. Search every open trail polyline for each point's closest projection.
3. Reject any point beyond 250 m, 500 m, or 1 km according to the explicit policy.
4. Group projected access points by segment and split each affected segment once in geometry order.
5. Preserve one-way/bidirectional direction and proportional physical costs on every split.
6. Run A* or Dijkstra for every ordered route leg on the same immutable augmented graph.
7. Reject the whole request if any leg is disconnected; never invent a connector.
8. Reconstruct and validate exact directed edges and continuous geometry.
9. Keep physical distance separate from optimization cost metadata.
10. Draw selected points, snapped points, dashed non-route access disclosures, waypoints, and verified route geometry.

This design fixes the common error where an arbitrary map point is routed from the nearest graph node even though the nearest trail is between two nodes.

## Cost model

The current optimization objective is minimum routable trail distance.

For an edge `e`:

```text
cost(e) = segment.distanceMeters
```

For a path `P`:

```text
cost(P) = sum(cost(e)) for every selected edge e in P
```

When an endpoint falls partway along a segment, its partial-edge cost is:

```text
partial cost = full segment cost × partial geometry length / full geometry length
```

The UI labels this value as **Trail cost** or **Network cost** and reports it in metres or kilometres. Closed and restricted segments have no usable graph edge, so they cannot contribute to a route.

Difficulty and elevation remain descriptive attributes in this release; they do not change the shortest-distance objective. The Settings screen contains an elevation-aware pacing preference for future duration modelling, but it does not currently alter route choice.

## A* implementation

A* prioritizes a node with:

```text
f(n) = g(n) + h(n)
```

- `g(n)` is the known cumulative trail cost from the start.
- `h(n)` is Haversine straight-line distance to the destination.
- A binary min-heap provides `O(log V)` insertion and extraction.

The graph calculates a safe heuristic scale from its imported edges. If an imperfect external dataset contains an edge cost below straight-line distance, TrailGuard scales `h(n)` downward so it remains admissible. This prevents A* from returning early with a non-optimal route.

Heap entries include the cumulative cost captured when they were queued. Superseded entries are discarded when popped, so a node is not evaluated again using stale priority data.

Expected complexity is `O((V + E) log V)` with the binary heap. Memory usage is `O(V + E)`.

## Dijkstra implementation

Dijkstra uses the same graph, edge costs, restrictions, and binary heap, but its priority is only cumulative cost:

```text
priority(n) = g(n)
```

It is used as an independent reference. For the same endpoints and graph, successful A* and Dijkstra calculations must produce the same minimum total cost. The test suite verifies this for every pair of dataset nodes and for arbitrary segment-snapped endpoints.

## Trail snapping

`closestPointOnPolyline` projects each short trail segment into a local equirectangular plane, calculates the closest point on every line section, and measures the final distance using Haversine.

A `SnapResult` records:

- Original selected coordinate.
- Exact snapped coordinate.
- Snapped open segment ID.
- Distance from the user-selected point to the trail.
- Distance along the segment from its start.
- Full segment geometry length.
- Nearest endpoint node for explanation and compatibility.
- Threshold status and user-facing message.

Only open segment geometry is considered routable. This avoids snapping a user to a closed shortcut that the graph cannot traverse.

## Graph validation

`TrailGraph.validate()` checks:

- At least one node and segment exist.
- Every segment references valid endpoint nodes.
- Every segment has a positive cost.
- Every geometry has at least two coordinates.
- Geometry starts and ends at the declared graph nodes.
- Declared edge cost is not below mapped polyline length.
- Unusually large differences between geometry length and declared cost are reported as warnings.

The geometry-versus-cost check protects A* heuristic assumptions and catches bad imported data before release.

## Route rendering

The native map draws layers in this order:

1. OpenStreetMap raster tiles.
2. All trail segments: open trails in slate, closed trails in red dashes, restricted trails in amber dashes.
3. Calculated route with a dark casing and emerald foreground.
4. Dashed start and destination access connectors when pins are off-trail.
5. Snapped-point indicators.
6. Dataset nodes, GPS position, start pin A, and destination pin B.

Route fitting includes the route plus the original selected pins, ensuring that off-trail access connectors are not cropped.

## Walking time

Duration uses the exact total metres before display rounding:

```text
duration minutes = round((distance metres / 1000) / speed km/h × 60)
```

The minimum successful route duration displayed is one minute. Available pace presets are 3, 4, and 5 km/h.

## Project structure

```text
mobile-app/
├── App.tsx
├── app.json
├── index.ts
├── package.json
├── README.md
├── src/
│   ├── components/
│   │   ├── common/       headers, GPS banner, coordinate modal
│   │   ├── map/          native map and floating controls
│   │   ├── routing/      endpoint selector and route sheet
│   │   ├── search/       local and online search UI
│   │   └── widgets/      algorithm comparison and roadmap widgets
│   ├── data/
│   │   └── sampleTrailData.ts
│   ├── screens/
│   │   ├── MapScreen.tsx
│   │   ├── SavedRoutesScreen.tsx
│   │   ├── SafetyCentreScreen.tsx
│   │   ├── SettingsScreen.tsx
│   │   ├── TrailNetworkScreen.tsx
│   │   └── OfflineMapsScreen.tsx
│   ├── services/
│   │   ├── export/       GeoJSON and GPX generation
│   │   ├── geocoding/    local search and Nominatim fallback
│   │   ├── gis/          Haversine, polyline distance, snapping
│   │   ├── graph/        TrailGraph and binary min-heap
│   │   ├── location/     Expo foreground location service
│   │   ├── routing/      A*, Dijkstra, reconstruction, orchestration
│   │   └── storage/      AsyncStorage saved routes
│   ├── tests/
│   │   └── mobileRouting.test.ts
│   ├── theme/            design tokens and theme context
│   └── types/            graph, route, snap, and feature types
└── trailguard-iphone-qr.png
```

## Prerequisites

- Node.js 20 or newer is recommended.
- npm.
- Expo Go compatible with Expo SDK 58 for physical-device testing.
- Xcode and an iOS Simulator for local iOS simulation, or Android Studio and an Android emulator.

## Installation

From the repository root:

```bash
cd mobile-app
npm install
```

Check that the Expo dependency set is aligned:

```bash
npx expo-doctor
```

## Running the app

Start the local Expo development server:

```bash
npm start
```

Start with a tunnel when the phone cannot reach the computer over the local network:

```bash
npm start -- --tunnel --clear
```

Then scan the terminal QR code with the iPhone Camera or Expo Go on Android.

Platform commands:

```bash
npm run ios
npm run android
```

The web command exists for basic development checks:

```bash
npm run web
```

The native map experience is the supported target; browser behaviour can differ from iOS and Android.

## Using the route planner

1. Open Explore.
2. Choose whether the next map tap sets the start or destination.
3. Tap the map, drag a marker, search for a place, choose a known node, use GPS, or enter coordinates manually.
4. Select A* or Dijkstra.
5. Choose **Plan route**.
6. Use the route-fit control if needed.
7. Drag or tap the route sheet handle to inspect snapping, cost, timing, steps, and algorithm comparison.
8. Save the route or export GeoJSON/GPX.

Map planning can continue with bundled topology when tile connectivity is unavailable. The visual raster map and online place results still require internet access.

## Search and network use

Search is offline-first:

1. Node ID, name, type, and description are searched locally.
2. If fewer than three local results are found, the app requests up to five OpenStreetMap Nominatim results.
3. The online request times out after 3.5 seconds and falls back silently to local results.

OpenStreetMap tile requests use:

```text
https://tile.openstreetmap.org/{z}/{x}/{y}.png
```

Production deployment should follow the OpenStreetMap tile and Nominatim usage policies or use an appropriate hosted provider.

## Offline behaviour

Available without a network connection:

- Bundled trail nodes and segment geometry.
- A* and Dijkstra.
- Segment-level snapping.
- Restriction enforcement.
- Previously saved routes.
- GeoJSON and GPX generation.

Requires a network connection:

- OpenStreetMap raster tile retrieval unless already cached by the native map stack.
- Nominatim place search.

The regional map-pack cards are roadmap demonstrations; this release does not implement a production raster-tile download manager.

## Saved routes

Saved routes use the AsyncStorage key:

```text
@trailguard_saved_routes_v1
```

Each record contains its name, endpoints, total cost, duration, selected algorithm, creation date, ordered route coordinates, path IDs, step count, and original selected coordinates. Loading a route rebuilds display endpoints even when it used temporary segment-access nodes.

Removing the app or clearing its application data can remove saved routes.

## Export formats

GeoJSON output is a `FeatureCollection` containing a route `LineString` and endpoint `Point` features when available. Coordinates are converted from the app's internal `[latitude, longitude]` form to the RFC 7946 `[longitude, latitude]` order.

GPX output uses GPX 1.1 XML with waypoints and an ordered track segment. XML text is escaped before export.

## Location permission and privacy

TrailGuard requests foreground location only. It does not implement background location tracking in this release.

- iOS permission text is configured through `NSLocationWhenInUseUsageDescription`.
- Android requests coarse location, fine location, and internet permissions.
- Denying location permission does not block manual map selection, search, or coordinate entry.
- GPS positions and saved routes remain on the device; this project contains no route-upload backend.

## Appearance

`ThemeContext` supports light, dark, and system modes. `app.json` uses `userInterfaceStyle: automatic`. Active screens and routing controls consume semantic color tokens from `src/theme/colors.ts`.

## Testing

Run the full mobile test suite:

```bash
npm test
```

The 20 regression tests cover:

- Known A* and Dijkstra shortest paths.
- Equal optimal cost across both algorithms.
- Every ordered pair of dataset nodes.
- Arbitrary points snapped to segment geometry.
- Direct partial routing when both points are on one segment.
- Exact equality between reconstructed total and the sum of route steps.
- Closed and restricted segment exclusion.
- Unreachable components and identical-endpoint validation.
- Out-of-bounds snapping.
- Dataset geometry and endpoint validation.
- Heuristic scaling for imperfect imported costs.
- GeoJSON coordinate order and GPX structure.
- Haversine distance and coordinate formatting.

Type-check without emitting files:

```bash
npx tsc --noEmit
```

Validate an iOS JavaScript production bundle:

```bash
npx expo export --platform ios --output-dir /tmp/trailguard-ios-export
```

## Adding or replacing trail data

Create a `TrailNetworkDataset` containing nodes and segments, then construct `TrailGraph` with it.

Every production segment should satisfy these rules:

1. `startNodeId` and `endNodeId` exist.
2. `distanceMeters` is positive and represents the intended optimization cost.
3. Geometry is ordered from the start node to the end node.
4. The first and last geometry coordinates meet their declared nodes.
5. Geometry contains at least two coordinates.
6. Realistic distance cost is not below the polyline's geographic length.
7. Direction and status are verified.
8. Closed or restricted routes include a reason.

Always run `TrailGraph.validate()`, the tests, TypeScript, and a native bundle after changing data.

## Troubleshooting

### Expo Go reports an SDK mismatch

Update Expo Go from the App Store or Play Store. This project requires an Expo Go version that supports SDK 58. Restart Metro with:

```bash
npm start -- --clear
```

### `Cannot find native module 'ExpoAsset'`

Update Expo Go, force-close it, restart Metro with a cleared cache, and scan the current QR code again. Confirm dependencies with `npx expo-doctor`.

### The phone cannot open the QR link

Use tunnel mode:

```bash
npm start -- --tunnel --clear
```

Keep the terminal process running while the phone uses the app.

### A pin is not directly on the drawn route

This is intentional when the selected point is off-trail. The dashed line connects the pin to the exact snapped trail point. Route cost begins at the snapped routable geometry and does not invent an off-trail path.

### No route is returned

Check whether an endpoint is outside the 1 km threshold, both endpoints resolve to the same location, or the destination lies in a disconnected component. Closed and restricted segments cannot be used as shortcuts.

### The base map is blank but trails are visible

The bundled graph is offline, but OpenStreetMap raster tiles require connectivity. Route planning can still work on the local graph.

## Current limitations and roadmap

- The bundled trail network is fictional.
- Route choice currently minimizes trail distance; difficulty and elevation do not alter cost.
- Live continuous/background GPS tracking is not implemented.
- SOS transmission, BLE mesh, satellite messaging, trekking control centre integration, and automated check-ins are roadmap items, not active emergency services.
- Production offline raster downloads are not implemented.
- Online weather, live hazards, and official closure feeds are not connected.
- There is no user account or cloud synchronization service.
- A production deployment needs verified authoritative trail data, legal review, privacy review, field testing, and a supported tile/geocoding service.

## Release verification checklist

Before distributing a build:

```bash
npm install
npx expo-doctor
npx tsc --noEmit
npm test
npx expo export --platform ios --output-dir /tmp/trailguard-ios-export
```

Also verify on physical iOS and Android devices: permission denial, GPS success, map taps, marker dragging, same-segment routes, multi-segment routes, disconnected destinations, saved-route reload, both export formats, light/dark themes, and offline behaviour.

## License and data ownership

No license file is currently included in this mobile package. Add an explicit software license before public distribution. The synthetic dataset should not be represented as official trail or safety information.
