# Project Overview

## Exact repository purpose

The checkout is an educational/research workspace with two domains:

- **TrailGuard** explores graph-based trekking, mobile map interaction, offline-capable trail topology, terrain-aware routing, and navigation.
- **Cube Solver** explores a full-stack learning/timer application with authentication, 3D cube manipulation, tutorials, statistics, challenges, and administration.

There is no shared domain model, shared runtime, or API between these domains.

## Intended users

- Root TrailGuard: students, evaluators, and developers demonstrating A*/Dijkstra on a controlled dataset.
- SDK 58 mobile TrailGuard: iOS/Android users demonstrating GPS-assisted trail routing and native export/storage.
- Advanced Android TrailGuard: research/demo users exploring road routing, DEM elevation, terrain cost, and active navigation.
- Cube system: learners, speedcubers, tutorial authors, challenge participants, and administrators.

## Functional requirements actually implemented

TrailGuard web and mobile accept graph endpoints or coordinates, exclude non-open segments, compute a route, render geometry, calculate distance/time, save locally, and export standards-based formats. The advanced Android package additionally calls external geocoding/routing services, analyzes DEM data, generates route alternatives by transport mode/profile, and progresses live navigation steps.

The Cube system accepts credentials, scrambles, cube states, timed solves, tutorial/challenge/admin inputs, and returns UI state, JWT-protected API responses, persisted rows or volatile fallback records, statistics, and cube move sequences.

## Non-functional characteristics

- TypeScript is used throughout for static type checking.
- Core TrailGuard graph routing is deterministic and client-side.
- Mobile interfaces are designed for portrait touch interaction.
- Root web is responsive through Tailwind breakpoints.
- Error paths return structured route/API states rather than fabricated routes.
- External services introduce network availability and privacy dependencies.

## Assumptions and constraints

- Coordinates use WGS84 decimal degrees.
- Internal TrailGuard geometry is usually `[latitude, longitude]`; GeoJSON/OSRM use `[longitude, latitude]` and are explicitly converted.
- Silverpine edge distance is the optimization cost in metres.
- Mobile snapping thresholds are hardcoded per implementation.
- Public service endpoints are demonstration-grade and not covered by an SLA.
- No CI, EAS build profile, Docker configuration, or production hosting manifest exists in this checkout.

## Implemented versus planned

Implemented: route engines, map display, route export, local persistence, GPS permission/current position, Cube API/client flows, advanced DEM and navigation utilities.

Partial: advanced TrailGuard public-service routing profiles; the public OSRM demo server may not provide genuinely distinct foot/bike datasets. Cube arbitrary facelet solving is synthetic. Advanced Android package-local tests now pass after its architecture binding repair.

Planned/display-only: mobile emergency/BLE/satellite/control-centre modules, production offline raster packs, certified live hazard feeds, cloud sync, background safety tracking.

## Repository history and ownership signals

The current `main` branch is aligned with `origin/main` at commit `364837b` (`fix(routing): improve trail snapping, pathfinding accuracy, route costs, and map rendering`). The visible five-commit history progresses from the Cube Solver initial commit through the TrailGuard upload, UI refactor, and routing correction. `git shortlog` identifies two contributors, with most commits attributed to Mrithyunjayan M and one to Eniya-oss. This is authorship evidence, not a reliable team-role specification; no `CODEOWNERS` or formal ownership document exists.
