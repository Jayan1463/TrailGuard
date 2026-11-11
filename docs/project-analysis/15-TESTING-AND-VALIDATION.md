# Testing and Validation

## Verified on 11 November 2026

Commands were executed from the current checkout:

| Scope | Command | Result |
|---|---|---|
| All root-discovered Vitest suites | `npm test` | **126 tests passed** across 10 files |
| Root web | `npm test` | Passed |
| Root web production build | `npm run build` | Passed; 1,648 modules transformed |
| TrailGuard Mobile | package test command | **25 tests passed** |
| TrailGuard Mobile | TypeScript no-emit check | Passed |
| Cube API | `npm run build` in `backend` | Passed |
| Cube Expo client | TypeScript no-emit check | Passed |
| Advanced TrailGuard | package-local `npm test` | **87 tests passed** across eight files after binding repair |
| Advanced TrailGuard | TypeScript no-emit check | Passed |

The root Vite build reported approximately 381.83 kB JavaScript (112.38 kB gzip) in its primary bundle. These numbers are build observations, not runtime performance benchmarks.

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

The prior advanced package-local failure came from a missing architecture-specific optional dependency. The matching macOS ARM64 binding is now explicit in that package and its own runner passes. Other architectures should install their lockfile-resolved optional binding rather than reuse a foreign `node_modules` directory.
