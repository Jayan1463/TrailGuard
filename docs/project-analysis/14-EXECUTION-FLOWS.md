# Execution Flows

## Web/local mobile route calculation

```mermaid
sequenceDiagram
  actor U as User
  participant UI
  participant S as Snap/Route service
  participant G as Trail graph
  participant A as A* or Dijkstra
  U->>UI: Choose endpoints and objective
  UI->>S: calculateRoute(request)
  S->>S: Validate and snap endpoints
  S->>G: Build/augment permitted graph
  S->>A: Search(start, end, costs)
  A-->>S: predecessor and score maps
  S->>S: Reconstruct geometry/statistics
  S-->>UI: route or explicit failure
  UI-->>U: Draw polyline and details
```

The SDK 58 mobile flow inserts segment projection nodes and apportions edge costs before search. Save/export occurs only after a valid route exists.

## Advanced worldwide/terrain route

```mermaid
flowchart LR
  A[Search or GPS coordinate] --> B{Route domain}
  B -->|Worldwide road route| C[OSRM request]
  B -->|Bundled Alpine graph| D[Snap to trail graph]
  D --> E[Sample DEM and classify edges]
  E --> F[Mode restrictions and terrain cost]
  F --> G[A* / Dijkstra candidates]
  C --> H[Normalize geometry]
  G --> H
  H --> I[Alternatives, profile, map]
  I --> J[Optional navigation engine]
```

Terrain results are authoritative only within bundled dataset coverage. Navigation repeatedly projects new foreground GPS readings onto the active route and updates progress/off-route state.

## Cube authentication and protected request

```mermaid
sequenceDiagram
  actor U as User
  participant C as Expo client
  participant API as Express API
  participant DB as MySQL or demo adapter
  U->>C: Submit email/password
  C->>API: POST /api/auth/login
  API->>DB: Fetch user by normalized email
  API->>API: bcrypt compare; sign JWT
  API-->>C: token and user
  C->>API: GET /api/stats + Bearer token
  API->>API: Verify JWT
  API->>DB: Query owned solve history
  API-->>C: aggregate statistics
```

The current demo client can initialize a known demo session automatically. That path is unsuitable for production.

## Cube solve behavior

`POST /cube/solve` validates input. If a scramble sequence is supplied, tokens are parsed and reversed/inverted, producing a correct inverse for that known sequence. If only a 54-facelet state is supplied, basic counts/centers are checked and a static educational sequence is returned. This second branch is not a search-based solver.

## Failure flows

- Invalid/disconnected route: service returns no-path/validation error; UI must not draw stale geometry.
- Location denied: app retains manual coordinate/search selection.
- OSRM/geocoder unavailable: network wrapper rejects; UI reports retryable failure.
- DEM out of bounds: terrain data is unavailable; it must not silently claim accurate elevation.
- JWT absent/invalid: middleware returns 401; non-admin gets 403.
- MySQL absent: current backend switches to demo memory mode, with limitations documented elsewhere.
