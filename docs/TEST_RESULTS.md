# Repair Test Results

Date: 11 November 2026. Environment: current macOS ARM64 checkout.

## Passing verification

```text
mobile-app: npm test
1 file, 25 tests passed

mobile-app: npx tsc --noEmit
passed

trailguard-android: npm test
9 files, 104 tests passed

trailguard-android: npm run typecheck
passed

trailguard-android: npm run lint -- --quiet
passed

trailguard-android: npx expo install --check
dependencies are up to date for Expo SDK 58

trailguard-android: npx expo export --platform ios --clear
passed; 2,745 modules bundled into a 6 MB Hermes bundle

repository root: npm test
11 files, 143 tests passed

repository root: npm run build
passed; 1,648 modules transformed
JS 381.83 kB, gzip 112.38 kB
```

The advanced standalone Rolldown failure was repaired by declaring the architecture-matched `@rolldown/binding-darwin-arm64@1.2.13` optional dependency. Its package-local test command now discovers and passes all suites on the current Mac.

## New regression coverage

- Directed temporary splits: forward succeeds; illegal reverse fails.
- Ordered waypoint legs and continuous geometry.
- Non-finite/non-positive graph cost exclusion.
- Separate optimization cost and physical distance.
- GeoJSON waypoint ordering/metadata.
- Root and mobile A*/Dijkstra agreement with cost/metre mismatch.
- Terrain A*/Dijkstra agreement for every supported objective.
- Reverse terrain geometry starts/ends at snapped directed endpoints.
- Finite terrain weighted costs and full DEM coverage.
- DEM sampling interval and NoData discontinuity handling through service behavior.
- Mode-aware interior segment snapping and partial-edge costs.
- GPX, GeoJSON, JSON DEM, and real GeoTIFF decoding/CRS rejection cases.
- A 40,000-entry spatial-index query and bounded visit count.
- Projected navigation progress, arrival, intersection matching, and GPS-accuracy handling.
- Map-provider validation and attribution requirements.
- DEM-only off-trail routing without a trail graph, including barrier detours.
- Hard NoData, hazard-block, maximum-grade, and diagonal-corner exclusions.
- Portable arbitrary-region terrain-package validation.

## Performance observation

Warm in-process microbenchmarks (not device/UI benchmarks):

- Mobile coordinate planning: 1,000 alternating A*/Dijkstra calculations in 46.90 ms; mean 0.0469 ms on the current small graph.
- Advanced three-profile terrain planning: 100 calculations in 160.58 ms; mean 1.6058 ms after cache warm-up on the bundled 371-node/552-segment dataset.

No honest pre-repair benchmark was captured, so these are current baselines, not improvement percentages. Physical-device FPS, cold start, battery, large-dataset memory, network latency, and GPS field accuracy remain unmeasured.

## Not yet verified

The advanced package includes Maestro and Appium native flows, but no physical-device/simulator gesture run, physical iPhone run, EAS/store build, real-trail ground truth, accessibility audit, load test, or external-service SLA test was completed. Unit/type/lint/export success must not be read as those forms of certification.
