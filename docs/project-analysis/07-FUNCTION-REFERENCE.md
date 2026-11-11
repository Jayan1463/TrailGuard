# Function Reference

This is a behavioral index of significant exported functions/classes. Small render callbacks and style factories are covered by their owning component in the UI chapter.

## Shared TrailGuard routing concepts

- `haversineDistance(a, b)`: great-circle distance between latitude/longitude points.
- `PriorityQueue.enqueue/dequeue/isEmpty`: binary min-heap operations used by A* and Dijkstra.
- `TrailGraph`: builds node lookup and adjacency lists, exposes neighbors and edge costs, and rejects unavailable edges.
- `dijkstra(...)`: lowest accumulated permitted edge cost; no heuristic.
- `aStar(...)`: lowest estimated total cost using a geographic heuristic.
- `reconstructPath(...)`: follows predecessor mappings and produces ordered nodes/edges.
- `calculateRoute(...)`: validates inputs, selects an algorithm, runs it, and returns route geometry/statistics.
- `saveRoute/getSavedRoutes/deleteRoute`: storage boundary for reusable routes.
- `exportRouteToGeoJSON/exportRouteToGPX`: serializes route geometry and metadata.

## Mobile-specific functions

- `projectPointToSegment` and snapping helpers in `trailSnapping.ts`: find the nearest point and fraction on every candidate trail segment.
- Route-service graph augmentation: inserts temporary start/end nodes, splits affected edges, preserves partial edge costs, and handles both points on the same segment.
- `locationService`: requests foreground permission, fetches current position, and exposes location availability/failure.
- `geocodingService`: converts queries or coordinates through public geocoding services with defensive parsing.
- `savedRoutesStorage`: serializes routes through AsyncStorage.
- `ThemeProvider/useTheme`: supplies light/dark palettes and mode changes.

## Advanced TrailGuard functions

- `fetchRoute`/alternative helpers in `realRoutingService.ts`: request OSRM routes and convert responses to app types.
- `getElevation`/profile helpers in `demService.ts`: bounds-check and sample DEM cells, then compute elevation profiles.
- Terrain engine cost functions: combine distance, slope, surface, safety, difficulty, and transport-mode constraints.
- `buildTerrainRoute`/alternative generation: evaluate candidate graph paths and return cost/elevation metadata.
- Navigation engine projection/progress functions: project GPS onto route segments, compute remaining distance, identify next instruction, and flag off-route state.
- `MapRenderer` platform modules: normalize the same props across native maps and WebView Leaflet.

## Backend functions

- `initializeDatabase/getPool`: connect to MySQL when configured/reachable or expose the in-memory adapter.
- `authenticateToken`: parse `Authorization: Bearer`, verify JWT, and attach identity.
- `requireAdmin`: reject authenticated non-admin callers.
- `register/login/forgotPassword/getProfile/updateProfile`: authentication/profile request handlers.
- `solveCube/validateCube/generateScramble/saveCube/getCubes`: cube endpoints.
- `saveSolve/getSolveHistory/deleteSolve`: solve-history handlers.
- `getStats`: aggregate personal counts, averages, bests, and recent performance.
- Challenge/tutorial/notification/admin controller exports: CRUD-like reads and role-guarded mutations described in the API chapter.
- `parseMoves/invertMove/invertSequence/optimizeMoves`: cube notation utilities.
- `validateCubeState`: checks representation shape, centers, and color counts; it does not prove physical solvability.
- `solveCubeState`: exactly reverses a supplied scramble; otherwise returns a fixed educational sequence after basic validation.

## Cube client functions

- Axios request interceptor attaches the current bearer token; API methods map to backend routes.
- `AuthProvider`: `login`, `register`, `logout`, `updateProfile`, plus current demo-session initialization.
- `CubeProvider`: apply/reset/undo moves and maintain move/history state.
- `parseMove`, notation normalization, inverse/sequence helpers: parse Singmaster-style tokens.
- Cube state engine rotations: permute face stickers for supported moves.
- `ThreeCubeView`: creates WebView HTML/Three.js scene and exchanges move/reset messages.

## Contracts and failure behavior

Routing functions return failure/no-path results for invalid or disconnected endpoints rather than inventing a path. Network wrappers can reject on connectivity/service errors. Backend controllers translate expected validation/auth failures to 4xx responses and unexpected failures to 5xx responses. The in-memory database layer is deliberately incomplete; successful mock mutations must not be interpreted as durable writes.
