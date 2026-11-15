# File-by-File Analysis

This catalog covers hand-maintained runtime, configuration, test, data, and documentation files. Lockfiles and Expo-generated `.expo/` state are identified but not decoded line by line; `node_modules`, build output, and binary assets are generated or opaque inputs rather than source.

## Root TrailGuard web

- `src/main.tsx` mounts React, global CSS, and `App`.
- `src/App.tsx` owns source/destination, algorithm, route, saved-route, and modal state.
- `src/components/layout/Header.tsx` renders branding and dataset access.
- `src/components/map/TrekkingMap.tsx` renders Leaflet tiles, network edges, markers, and selected route.
- `src/components/routing/{RoutePlanningPanel,RouteSummary,SavedRoutesModal}.tsx` collect route options and display/export/reload results.
- `src/components/common/DatasetInfoModal.tsx` explains the synthetic study dataset.
- `src/data/sampleTrailData.ts` defines Silverpine nodes, edges, and metadata.
- `src/services/graph/{PriorityQueue,TrailGraph}.ts` implement the min-heap and adjacency graph.
- `src/services/routing/{astar,dijkstra,routeReconstruction,routeService}.ts` implement and orchestrate pathfinding.
- `src/services/gis/haversine.ts` computes geodesic distance.
- `src/services/export/routeExport.ts` produces GeoJSON/GPX downloads.
- `src/services/storage/savedRoutesStorage.ts` persists routes in browser local storage.
- `src/types/trail.ts` is the domain contract; `src/tests/routing.test.ts` tests routing behavior.
- Root `package.json`, Vite, TypeScript, Tailwind, PostCSS, ESLint, HTML, and CSS files configure the web build.

## TrailGuard Mobile (`mobile-app`)

- `App.tsx` supplies theme/navigation and selects the active screen; `index.ts` registers Expo.
- `src/screens/` contains Home, Map, Trail Network, Offline Maps, Safety Centre, Saved Routes, and Settings screens.
- `src/components/map/` contains native map rendering and controls; `routing/` contains endpoint/ordered-waypoint selection, snap policy, and the route sheet; `search/` performs location lookup with stale-result suppression; `common/` contains header, permission, coordinate, and feature-status UI.
- `src/components/widgets/` contains dashboard/safety cards. Several represent planned or simulated capabilities; presence of a component is not proof of a native integration.
- `src/services/graph/`, `routing/`, and `gis/` implement segment-aware route calculation over the bundled network.
- `src/services/{location,geocoding,storage,export}/` wrap Expo Location, remote geocoding, AsyncStorage, and Share/export behavior.
- `src/data/sampleTrailData.ts`, `src/types/{trail,features}.ts`, and `src/theme/` define data, contracts, colors, and theme state.
- `src/tests/mobileRouting.test.ts` covers snapping, augmented graphs, routing, and persistence-facing transformations.
- `app.json`, `package.json`, `tsconfig.json`, lockfile, icons, and splash assets configure Expo SDK 58.

## Advanced TrailGuard (`trailguard-android`)

- `App.tsx` and `src/screens/MapScreen.tsx` coordinate routing, alternatives, terrain, and navigation; the other screens expose safety features, saved routes, and the trail network.
- `src/components/map/MapRenderer.{native,web}.tsx` select platform renderers. `WebViewLeafletMap.tsx` bridges Leaflet commands/events through a WebView.
- Navigation/routing components render mode selection, alternatives, algorithm comparison, terrain intelligence, details, and the navigation HUD.
- `src/services/routing/realRoutingService.ts` calls OSRM; `terrainRoutingEngine.ts` constructs terrain-sensitive costs and alternatives; the local A*/Dijkstra stack handles the bundled graph.
- `src/services/dem/demService.ts` samples the bundled Copernicus-derived DEM; `navigation/navigationEngine.ts` performs progress and off-route calculations.
- `src/data/trails/alpineTrailNetwork.json` and `src/data/dem/studyAreaDem.json` are compiled runtime datasets; their README records provenance/limitations.
- `scratch/` holds acquisition, compilation, topology, and experiment scripts/data. It is development tooling, not app runtime.
- Eight test files cover map rendering, dashboard UI, DEM, navigation, real routing, safety features, terrain routing, and local trail routing.
- Package/config/assets target Expo SDK 58. `AGENTS.md` is contributor guidance, not runtime code.

## Cube Solver API (`backend`, `database`)

- `src/server.ts` initializes Express, CORS, JSON parsing, request logging, health checks, routes, and database startup.
- `src/routes/api.ts` declares auth, user, cube, solve, statistics, challenge, tutorial, notification, and admin endpoints.
- `src/config/db.ts` selects MySQL or a volatile in-memory compatibility layer.
- `src/middleware/auth.ts` verifies JWTs and optionally enforces administrator access.
- Controllers map HTTP requests to queries/domain logic: `authController`, `cubeController`, `solveController`, `statsController`, `challengeController`, `tutorialController`, `notificationController`, and `adminController`.
- `src/services/cubeSolver.ts` validates notation/state, generates scrambles, inverts known scrambles, and emits an educational placeholder sequence for arbitrary valid-looking facelets.
- `database/schema.sql` creates and seeds users, solves, tutorials, challenges, submissions, and notifications.
- Package/TypeScript/lock files configure the Node build.

## Cube Solver Expo client (`frontend`)

- `App.tsx` implements a state-driven screen router; `index.ts` registers Expo.
- `src/api/client.ts` is the Axios client and API surface.
- `src/context/AuthContext.tsx` manages in-memory token/user state and current demo auto-login; `CubeContext.tsx` manages cube state/history/moves.
- `src/screens/` implements splash, auth, dashboard, solve, timer, learning, statistics, challenges, profile, notifications, and admin views.
- `src/components/` supplies navigation, cards, cube controls, modals, and a Three.js/WebView cube.
- `src/utils/cubeNotation.ts` parses/normalizes notation; `cubeStateEngine.ts` applies cubie/face transformations.
- `src/tests/verifyCubeAndNetwork.ts` is a manual verification script rather than a registered automated suite.
- Theme, config, dependency, lock, and TypeScript files complete the package.

## Generated and opaque files

`package-lock.json`, `.expo/*`, images, fonts, DEM JSON, OSM network JSON, and raw OSM JSON are retained inputs/state. They should be regenerated only through their owning tool or documented pipeline. No claim is made that generated data was manually reviewed feature by feature.
