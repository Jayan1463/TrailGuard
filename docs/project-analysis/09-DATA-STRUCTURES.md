# Data Structures

## TrailGuard domain

- `TrailNode`: stable identifier, name, coordinate, and optional elevation/metadata.
- `TrailEdge`: endpoint identifiers plus distance, difficulty, surface, safety/status, direction, and optional terrain attributes.
- `TrailNetwork`: node/edge collections and dataset metadata.
- `Route`: ordered nodes/coordinates/edges plus distance, cost, duration, elevation, algorithm, and selection metadata depending on package.
- `Map<string, Node>` provides constant-time node lookup; `Map<string, Edge[]>` stores adjacency.
- `Map<string, number>` stores distance/score maps; predecessor maps reconstruct routes; `Set<string>` records finalized/visited nodes.
- A heap-backed priority queue stores `{item, priority}` entries. Stale queue entries may exist and are ignored through score checks.

The mobile augmented graph creates transient node/edge objects without mutating the bundled dataset. Advanced terrain routing adds elevation samples, surface/slope statistics, mode, route alternatives, and navigation progress.

## UI state

React hooks hold screen selection, form input, loading/error flags, current route, alternatives, modals, and location. Contexts hold themes or cross-screen authentication/cube state. This state is process-local unless explicitly sent to a storage adapter.

## Cube representation

- Facelet strings/arrays model 54 colored stickers.
- Move tokens model a face plus modifier (`R`, `R'`, `R2`).
- History stacks support undo/reset in the client.
- A solve record includes duration, scramble, solution/moves, date, and optional rating/notes.
- User, challenge, tutorial, notification, statistics, and leaderboard DTOs mirror API responses.

## Database tables

`users`, `solve_history`, `saved_cubes`, `tutorials`, `challenges`, `user_challenges`, `notifications`, and `admin_audit_logs` are linked primarily by user/challenge foreign keys. Indexes support identity and history lookups. The in-memory fallback uses JavaScript arrays/objects and is neither relationally complete nor durable.

## Serialization

- Browser routes: JSON in `localStorage`.
- Native routes/preferences: JSON through AsyncStorage.
- Route interchange: GeoJSON and GPX text.
- Remote APIs: JSON over HTTPS/HTTP depending on configuration.
- OSM/DEM compiled datasets: JSON shipped with the advanced application.

## Invariants

Edge endpoint IDs must exist; route geometry must be ordered; costs must be finite/non-negative; saved objects must remain schema-compatible; cube state must contain exactly the expected stickers/colors; authenticated backend ownership checks must use the token identity rather than a client-provided user ID.
