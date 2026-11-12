# TrailGuard Repair Audit

Last updated: 11 November 2026

## Scope and primary implementation

`mobile-app` and `trailguard-android` both target Expo SDK 58. The latter is now the advanced terrain/DEM implementation used for this completed feature set and current iPhone workflow. The root web app is retained as the small deterministic teaching client. Cube Solver packages are out of scope.

This is a living implementation checklist. A checked item means code and an applicable automated check exist; it does not imply physical-device, real-trail, or production certification.

## Confirmed issues

| ID | Severity | File/function | Actual behavior and root cause | Expected correction and proof |
|---|---|---|---|---|
| R-01 | Critical | `mobile-app/.../routeService.ts`, `addAccessNode` | Temporary connectors are always bidirectional, so snapping to a one-way segment can create illegal reverse travel. | Preserve edge direction; directed regression tests in both directions. |
| R-02 | Critical | `trailguard-android/.../terrainRoutingEngine.ts`, `buildGraph` | Every dataset segment is inserted in both directions without consulting status/direction. | Exclude unavailable edges and honor `bidirectional`; traversal tests. |
| R-03 | Critical | terrain `findPathForProfile` | Raw straight-line metres are used as A* heuristic even when weighted cost can be below metres, so the heuristic can overestimate. | Derive a per-request lower-bound scale or use zero; compare with Dijkstra. |
| R-04 | Critical | terrain route construction | Segment geometry and elevation gain/loss are consumed in stored direction even when traversed in reverse, producing reversed/disconnected geometry and wrong directional metrics. | Orient every step and swap directional gain/loss; contiguity tests. |
| R-05 | High | `TrailGraph.initialize` and terrain cost | Non-finite/zero/negative costs are not rejected before search; terrain zero distance returns zero cost. | Exclude invalid edges, report validation errors, never create zero-cost shortcuts. |
| R-06 | High | `MapScreen` initial route effect | The effect depends on a changing callback, recalculates and automatically refits after endpoint/algorithm/speed changes, overriding manual camera use. | Initial calculation once; explicit calculate/fit actions; UI-state regression coverage where practical. |
| R-07 | High | `MapScreen.checkOnlineConnectivity` | Offline local-graph routing is blocked behind an unrelated OSM tile probe. | Route locally without network; report tile/search failures separately. |
| R-08 | High | mobile route service | Only two points are accepted; no waypoint continuity/aggregation contract exists. | Add ordered waypoint routing with leg validation, deduplicated geometry, metrics, and tests. |
| R-09 | High | mobile storage/export types | Saved routes omit snap policy, waypoints, dataset identity/version, and optimization cost. | Version saved schema and retain backward-compatible defaults. |
| R-10 | Medium | `demService.generateRouteProfile` | `round` can sample more sparsely than the requested interval and skipped NoData samples can create slope calculations across gaps. | Use `ceil` and avoid slope/gain across discontinuous samples. |
| R-11 | Medium | navigation engine | Fixed 30 m/65 m thresholds ignore reported GPS accuracy and one noisy fix immediately marks off-route. | Add configurable accuracy-aware policy and consecutive-sample confirmation. |
| R-12 | Medium | advanced snapping | Terrain routing snaps only to vertices, not eligible segment geometry. | Implement mode-aware segment projection and temporary directed splits. |

## Implementation checklist

### P0 — correctness

- [x] Repair mobile directed temporary-edge augmentation.
- [x] Reject non-finite/non-positive graph costs and coordinates.
- [x] Add route contiguity and total validation.
- [x] Repair terrain direction/status handling and geometry orientation.
- [x] Make terrain A* heuristic provably admissible and compare against Dijkstra.
- [x] Repair DEM sampling gaps/interval.

### P1 — flexible selection

- [x] Mobile supports tap, drag, search, manual coordinate, GPS, swap, and clear.
- [x] Add ordered waypoints to service, UI, rendering, storage, and export.
- [x] Add explicit configurable snap policy and expose access distances.
- [x] Stop implicit camera refits/recalculation.

### P2 — terrain model

- [x] Add typed terrain request/preferences with validated presets/custom weights.
- [x] Separate optimization cost from physical distance/time/elevation metrics.
- [x] Make missing DEM/access/surface behavior explicit and non-ideal.
- [x] Demonstrate route changes when a dataset provides meaningful alternatives.

### P3–P5 — coverage, navigation, performance, delivery

- [x] Dataset validation/import boundary and metadata/version contract.
- [x] Accuracy-aware navigation policy with jitter tests.
- [x] Spatial index and a 40,000-entry query regression/visit-count benchmark.
- [x] Map layer/coverage UI using attributed public defaults and validated configurable providers.
- [x] Native interaction/E2E flows authored for Maestro and Appium; physical-device execution remains release work.
- [x] Documentation set and README updates required by the repair specification.

## Baseline evidence

The final advanced-package verification passes 9 files and 107 tests, TypeScript, Expo lint, and an iOS Expo export. This includes automatic regional elevation-grid construction, off-trail DEM-cell routing, hard-exclusion coverage, and terrain-derived navigation instructions. Native Maestro/Appium execution is not claimed because this workstation has no compatible simulator runtime or device runner.
