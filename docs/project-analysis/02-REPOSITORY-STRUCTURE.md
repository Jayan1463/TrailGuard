# Repository Structure

## Top level

- `README.md` — repository entry point and validation summary.
- `package.json`, `package-lock.json` — root TrailGuard web manifest and resolved dependency lock.
- `index.html` — Vite document shell, metadata, font connection, and `src/main.tsx` mount target.
- `vite.config.ts` — React plugin, `@` alias, host binding, port 5173.
- `tsconfig.json`, `tsconfig.node.json` — strict browser TypeScript and Vite config project.
- `tailwind.config.js`, `postcss.config.js` — Tailwind design tokens and PostCSS pipeline.
- `.gitignore` — excludes dependencies, builds, Expo state, secrets, logs, and OS files while retaining `.env.example`.
- `CONNECT_EXPO.html` — standalone helper page for Expo connection instructions; not imported by an app.
- `database/schema.sql` — Cube MySQL DDL and seed data.

## Root TrailGuard web (`src/`)

- `main.tsx`, `App.tsx`, `index.css` — mount, application orchestration, global styles.
- `types/trail.ts` — graph, route, step, statistics, and saved-route contracts.
- `data/sampleTrailData.ts` — synthetic Silverpine network.
- `services/graph/` — `TrailGraph` adjacency model and min-heap priority queue.
- `services/routing/` — A*, Dijkstra, route dispatch, and reconstruction.
- `services/gis/haversine.ts` — geodesic/polyline distance.
- `services/export/routeExport.ts` — GeoJSON, GPX, and browser download.
- `services/storage/savedRoutesStorage.ts` — browser localStorage CRUD.
- `components/layout/Header.tsx` — global header.
- `components/map/TrekkingMap.tsx` — Leaflet layers, markers, bounds, tile state, and selection callbacks.
- `components/routing/` — planning form, result summary, saved-route modal.
- `components/common/DatasetInfoModal.tsx` — dataset/safety explanation.
- `tests/routing.test.ts` — 13 root graph/export regressions.

## SDK 58 TrailGuard mobile (`mobile-app/`)

See `mobile-app/README.md` for operational detail. `App.tsx` owns manual tab state. `src/screens` contains Explore, Saved, Safety, Settings, Network, and Offline screens. `src/services` contains GPS, search, graph, routing, snapping, export, and AsyncStorage. `src/theme` supplies semantic light/dark tokens. `HomeScreen.tsx` and several small roadmap widgets are legacy/unreferenced by active `App.tsx`.

## Advanced Android TrailGuard (`trailguard-android/`)

- `App.tsx` — three-tab planner/saved/safety shell.
- `src/screens/MapScreen.tsx` — large orchestration screen for global or terrain routing and navigation.
- `src/services/routing/terrainRoutingEngine.ts` — Mont Blanc multi-factor routing.
- `src/services/routing/realRoutingService.ts` — OSRM HTTP integration.
- `src/services/dem/demService.ts` — grid lookup, calibration, slopes, profiles.
- `src/services/navigation/navigationEngine.ts` — step progression, ETA, corridor deviation.
- `src/components/map/MapRenderer.native.tsx`, `.web.tsx`, `MapRenderer.tsx` — platform map abstraction.
- `WebViewLeafletMap.tsx` — HTML/Leaflet bridge for WebView rendering.
- `src/data/trails/alpineTrailNetwork.json` — generated real-area topology.
- `src/data/dem/studyAreaDem.json` — runtime DEM representation.
- `src/data/dem/*.tif`, `.pdf`, `.pptx` — source/research artifacts, not directly imported at runtime.
- `scratch/*.js`, `rawOsmTrails.json` — one-off data acquisition, compilation, and topology checks; not application runtime.
- `src/tests/*.test.ts` — eight suites, 87 tests in the current package run.

## Cube API (`backend/`, `database/`)

`server.ts` configures Express, CORS, parsing, logging, health routes, dual `/api` and root mounting, errors, DB boot, and listening. `routes/api.ts` maps 22 business routes. Controllers separate auth, cube, solves, stats, challenges, tutorials, notifications, and admin logic. `config/db.ts` chooses MySQL or an in-memory SQL-pattern adapter. `services/cubeSolver.ts` implements scramble generation, limited validation, move optimization, scramble inversion, and a synthetic facelet-state response.

## Cube Expo client (`frontend/`)

`App.tsx` uses state-based navigation rather than Expo Router. `AuthContext` owns an in-memory JWT and auto-login. `CubeContext` owns 54 facelets, history, undo/redo, animation bridge, solution playback, and scramble inversion. Screens implement auth, dashboard, solve, learning, timer, statistics, challenges, notifications, profile, and admin. `ThreeCubeView.tsx` embeds the 3D engine in WebView/iframe content. Assets are Expo icons/splash resources.

## Generated and ignored material

`node_modules`, `dist`, build outputs, `.expo`, logs, and local `.env` files are not source. The generated root `dist` is recreated by `npm run build` and should not be treated as hand-maintained documentation evidence.
