# SE Workspace — TrailGuard and Cube Solver Technical Encyclopedia

This repository is a **multi-project workspace**, not one deployable application. It contains three TrailGuard implementations and a separate Rubik's Cube learning system. Treating every directory as one runtime would be technically incorrect.

## Repository products

1. **Root TrailGuard Web** (`src/`) — React 18/Vite/Leaflet shortest suitable trekking-route demonstrator using the synthetic Silverpine dataset.
2. **TrailGuard Mobile** (`mobile-app/`) — Expo SDK 58 iOS/Android app with segment-level snapping, augmented-graph A*/Dijkstra routing, GPS, saved routes, export, themes, and native map rendering. This is the package used by the current iPhone QR workflow.
3. **TrailGuard Advanced Mobile** (`trailguard-android/`) — Expo SDK 58 custom native app combining off-trail DEM cost routing, active navigation, importable terrain data, timed rest stops, five-attempt safety check-ins, and an iOS/Android BLE nearby-distress relay.
4. **Cube Solver Client** (`frontend/`) — Expo SDK 57 React Native client with authentication screens, 3D WebView cube, timer, tutorials, statistics, challenges, notifications, and admin UI.
5. **Cube Solver API** (`backend/`, `database/`) — Express/TypeScript REST API with JWT authentication, MySQL schema, in-memory fallback, cube utilities, solve history, statistics, tutorials, challenges, notifications, and administration.

The Cube Solver packages do not communicate with TrailGuard. Their presence is a repository-boundary issue documented as technical debt.

## Documentation

The source-verified project analysis is split into focused documents:

- [Documentation index](docs/project-analysis/00-INDEX.md)
- [Project overview](docs/project-analysis/01-PROJECT-OVERVIEW.md)
- [Repository structure](docs/project-analysis/02-REPOSITORY-STRUCTURE.md)
- [Technology stack](docs/project-analysis/03-TECHNOLOGY-STACK.md)
- [System architecture](docs/project-analysis/04-SYSTEM-ARCHITECTURE.md)
- [Feature inventory](docs/project-analysis/05-FEATURE-INVENTORY.md)
- [File-by-file analysis](docs/project-analysis/06-FILE-BY-FILE-ANALYSIS.md)
- [Function reference](docs/project-analysis/07-FUNCTION-REFERENCE.md)
- [Algorithms and formulas](docs/project-analysis/08-ALGORITHMS-AND-FORMULAS.md)
- [Data structures](docs/project-analysis/09-DATA-STRUCTURES.md)
- [Frontend and UI](docs/project-analysis/10-FRONTEND-AND-UI.md)
- [APIs and integrations](docs/project-analysis/11-APIS-AND-INTEGRATIONS.md)
- [Database and storage](docs/project-analysis/12-DATABASE-AND-STORAGE.md)
- [Security and permissions](docs/project-analysis/13-SECURITY-AND-PERMISSIONS.md)
- [Execution flows](docs/project-analysis/14-EXECUTION-FLOWS.md)
- [Testing and validation](docs/project-analysis/15-TESTING-AND-VALIDATION.md)
- [Performance](docs/project-analysis/16-PERFORMANCE.md)
- [Build and deployment](docs/project-analysis/17-BUILD-AND-DEPLOYMENT.md)
- [Dependency analysis](docs/project-analysis/18-DEPENDENCY-ANALYSIS.md)
- [Design decisions](docs/project-analysis/19-DESIGN-DECISIONS.md)
- [Bugs and technical debt](docs/project-analysis/20-BUGS-LIMITATIONS-AND-TECHNICAL-DEBT.md)
- [Interview questions](docs/project-analysis/21-INTERVIEW-QUESTIONS-AND-ANSWERS.md)
- [Rebuild guide](docs/project-analysis/22-REBUILD-GUIDE.md)
- [Glossary](docs/project-analysis/23-GLOSSARY.md)
- [Source traceability](docs/project-analysis/24-SOURCE-TRACEABILITY.md)
- [Completeness audit](docs/project-analysis/25-COMPLETENESS-AUDIT.md)

Implementation repair evidence:

- [Repair audit and durable checklist](docs/REPAIR_AUDIT.md)
- [Routing architecture](docs/ROUTING_ARCHITECTURE.md)
- [Terrain cost model](docs/TERRAIN_COST_MODEL.md)
- [Dataset coverage](docs/DATASET_COVERAGE.md)
- [Current test results](docs/TEST_RESULTS.md)
- [Remaining limitations and next steps](docs/REMAINING_LIMITATIONS.md)

Package-specific operational documentation remains in [mobile-app/README.md](mobile-app/README.md), [trailguard-android/README.md](trailguard-android/README.md), and the source-adjacent configuration files.

## Quick start

### Root TrailGuard Web

```bash
npm install
npm run dev
```

Development URL: `http://localhost:5173`.

### TrailGuard Mobile for iPhone or Android

```bash
cd mobile-app
npm install
npm start -- --tunnel --clear
```

Use an Expo Go build compatible with SDK 58 and scan the generated QR code.

### Advanced TrailGuard native safety prototype

```bash
cd trailguard-android
npm install
npx expo prebuild --clean
npm run ios      # or: npm run android
```

BLE requires the custom development build; Expo Go cannot load the Swift/Kotlin module. After installing the native app once, run `npm run start:dev-client` for QR-based JavaScript updates. See [the advanced mobile README](trailguard-android/README.md) for permissions, build profiles, two-phone BLE testing, routing data, and safety limitations.

### Cube Solver API

```bash
cd backend
npm install
npm run dev
```

Copy `backend/.env.example` to a local ignored `.env`. Never commit credentials. If MySQL initialization fails, the server intentionally falls back to volatile in-memory fixtures.

### Cube Solver client

```bash
cd frontend
npm install
npm start
```

Set `EXPO_PUBLIC_API_URL` to the reachable API origin. A physical phone cannot use the computer's `localhost`; use the computer's LAN address.

## Verified state on 11 November 2026

Executed from the current checkout:

- Root `npm test`: **11 files, 146 tests passed**. The root Vitest discovery includes root, `mobile-app`, and `trailguard-android` test files.
- Root `npm run build`: **passed**, 1,648 modules transformed; JavaScript bundle 381.83 kB before gzip and 112.38 kB gzip.
- `mobile-app`: **25 tests passed** and `npx tsc --noEmit` passed.
- `backend`: `npm run build` passed.
- `frontend`: `npx tsc --noEmit` passed.
- `trailguard-android`: package-local `npm test` passes **9 files and 107 tests**; `npm run typecheck`, `npm run lint -- --quiet`, and the iOS Expo export also pass.

## Safety and accuracy boundaries

- Silverpine is synthetic demonstration data.
- The advanced Android Mont Blanc datasets are research artifacts and are not certified navigation products.
- Public OSRM, Photon, Nominatim, and OpenStreetMap endpoints are external, rate-limited services without project-controlled availability guarantees.
- The safety screens contain roadmap items and are not substitutes for emergency services.
- The Cube Solver facelet-state path validates color counts and centres but returns a fixed educational move sequence; it is not a general arbitrary-state cube solver. Scramble inversion is the genuinely deterministic solution path.

## Environment variables

Documented names only; real values are intentionally excluded:

- Backend: `PORT`, `NODE_ENV`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `JWT_EXPIRES_IN`.
- Cube client: `EXPO_PUBLIC_API_URL`.
- TrailGuard requires no secret environment variables. The advanced package optionally accepts public `EXPO_PUBLIC_*` tile-provider URL and attribution values documented in `trailguard-android/.env.example`.

## License status

The root package has no repository-level license file. The Expo Cube client and advanced Android package contain package-local license files. Do not assume one package's license applies to the whole workspace.


changes made by jayan
this is new change
this is a new change
i am shivani

this is jayan