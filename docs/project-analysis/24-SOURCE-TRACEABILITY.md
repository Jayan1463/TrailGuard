# Source Traceability

Every major claim below maps to reviewed source. Line numbers are intentionally avoided because they drift; paths and symbols are stable review anchors.

| Claim | Primary evidence |
|---|---|
| Root app is a synthetic graph route planner | `src/App.tsx`, `src/data/sampleTrailData.ts` |
| Web map/result/save/export flow | `src/components/`, `src/services/{routing,storage,export}/` |
| A* and Dijkstra use a heap/graph abstraction | `src/services/graph/`, `src/services/routing/` |
| SDK 58 mobile segment snapping and split costs | `mobile-app/src/services/gis/trailSnapping.ts`, `mobile-app/src/services/routing/routeService.ts` |
| Mobile GPS, geocoding, storage, export | `mobile-app/src/services/{location,geocoding,storage,export}/` |
| Mobile feature status/planned widgets | `mobile-app/src/components/widgets/`, `mobile-app/src/types/features.ts` |
| Advanced OSRM routing | `trailguard-android/src/services/routing/realRoutingService.ts` |
| Terrain costs and mode restrictions | `trailguard-android/src/services/routing/terrainRoutingEngine.ts` |
| DEM coverage/sampling | `trailguard-android/src/services/dem/demService.ts`, `trailguard-android/src/data/dem/` |
| Active navigation thresholds/projection | `trailguard-android/src/services/navigation/navigationEngine.ts` |
| Native/WebView map split | `trailguard-android/src/components/map/MapRenderer.*.tsx`, `WebViewLeafletMap.tsx` |
| OSM/DEM compilation experiments | `trailguard-android/scratch/` |
| REST route inventory and authorization | `backend/src/routes/api.ts`, `backend/src/middleware/auth.ts` |
| MySQL/mock selection | `backend/src/config/db.ts` |
| JWT fallback/demo reset behavior | `backend/src/controllers/authController.ts`, `backend/src/middleware/auth.ts` |
| Cube solver limitations | `backend/src/services/cubeSolver.ts`, `backend/src/controllers/cubeController.ts` |
| Database schema/fixtures | `database/schema.sql` |
| Cube client API/session behavior | `frontend/src/api/client.ts`, `frontend/src/context/AuthContext.tsx` |
| Cube state/move behavior | `frontend/src/context/CubeContext.tsx`, `frontend/src/utils/` |
| Three.js WebView cube | `frontend/src/components/ThreeCubeView.tsx` |
| Screen/feature inventory | each package's `App.tsx`, `src/screens/`, and `src/components/` |
| Expo versions and dependency trees | each package's `package.json` and `package-lock.json` |
| Build/test claims | commands recorded in `15-TESTING-AND-VALIDATION.md` run on the current checkout |
| History/contributor summary | local `git log`, `git shortlog`, branch and remote inspection at documentation time |

## Evidence classification

- **Implemented**: a reachable UI/service/source path exists.
- **Verified**: a command/test was executed during analysis and the result is recorded.
- **Planned/simulated**: UI or types describe a feature without a complete hardware/backend/offline implementation.
- **Inferred**: architectural intent is derived from code organization; inference is labeled rather than presented as runtime proof.

## Review boundary

Source, configuration, schemas, tests, and text/JSON data were inspected. Binary images/fonts were inventoried but not semantically reverse engineered. External service implementations and live production infrastructure are outside the repository and therefore cannot be certified from this source.
