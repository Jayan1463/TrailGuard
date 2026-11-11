# Testing and Validation

## Verified on 11 November 2026

Commands were executed from the current checkout:

| Scope | Command | Result |
|---|---|---|
| All root-discovered Vitest suites | `npx vitest run --reporter=verbose` | **117 tests passed** across 10 files |
| Root web | `npm test` | Passed |
| Root web production build | `npm run build` | Passed; 1,648 modules transformed |
| TrailGuard Mobile | package test command | **20 tests passed** |
| TrailGuard Mobile | TypeScript no-emit check | Passed |
| Cube API | `npm run build` in `backend` | Passed |
| Cube Expo client | TypeScript no-emit check | Passed |
| Advanced TrailGuard | package-local test command | Failed before discovery because local optional `@rolldown/binding-wasm32-wasi` was missing |
| Advanced TrailGuard suites via root Vitest | included in 117-test run | All eight suite files passed |

The root Vite build reported approximately 380.32 kB JavaScript (112.07 kB gzip) in its primary bundle. These numbers are build observations, not runtime performance benchmarks.

## What is covered

- A*/Dijkstra route correctness and agreement.
- Closed/restricted/no-path cases.
- Haversine/priority graph behavior.
- Segment snapping and same-edge/partial-cost augmentation in SDK 58 mobile.
- Advanced DEM sampling, terrain restrictions/costs, navigation projection, OSRM normalization, renderer selection, safety/dashboard behavior, and bundled graph routing.

## Important gaps

- No registered automated backend endpoint/auth/database suite.
- Cube client's manual verification script is not a CI suite.
- No browser E2E, native device E2E, accessibility, visual-regression, load, security, migration, backup/restore, or unreliable-network testing.
- Remote integrations are not contract-tested against owned fixtures in a CI-stable way.
- No proof that arbitrary legal cube states are solved; the implementation does not provide that capability.
- No measured GPS/terrain accuracy campaign on real trails.

## Recommended test pyramid

1. Keep deterministic unit tests for geometry, heaps, cost maps, notation, cube transformations, statistics, and validation.
2. Add integration tests for every REST route with isolated MySQL containers and explicit demo-mode tests.
3. Add fixture-based tests for OSRM/geocoder/DEM adapters, including timeouts and malformed responses.
4. Add Playwright web flows and native Maestro/Detox flows for permission denial, route planning, save/export, login, timer, and admin authorization.
5. Add property tests: A* cost equals Dijkstra under admissible heuristic; reconstructed edges are contiguous; cost never uses forbidden edges; move plus inverse restores cube state.
6. Add performance budgets and security/dependency scans in CI.

## Reproduction note

The advanced package-local runner failure is a dependency-installation problem, not a failing assertion. Reinstalling its lockfile dependencies on the target architecture should restore local discovery; until then, the root-run evidence demonstrates the suite source passes under the root toolchain but does not certify the package's standalone installation.
