# System Architecture

## High-level workspace

```mermaid
flowchart TB
  W[Root TrailGuard Web] --> OSM1[OpenStreetMap tiles]
  M[TrailGuard Mobile SDK 58] --> OSM2[OSM tiles and Nominatim]
  A[Advanced TrailGuard Android] --> OSRM[Public OSRM]
  A --> GEO[Photon/Nominatim/native geocoder]
  A --> DEM[Bundled DEM JSON and alpine topology]
  C[Cube Expo Client] --> API[Cube Express API]
  API --> DB[(MySQL)]
  API --> MEM[(In-memory fallback)]
```

## Root/mobile TrailGuard layered architecture

```mermaid
flowchart LR
  UI[Screen and components] --> ORCH[App or MapScreen orchestration]
  ORCH --> SVC[Route service]
  SVC --> SNAP[GIS snapping]
  SVC --> ALG[A* or Dijkstra]
  ALG --> GRAPH[TrailGraph adjacency]
  ALG --> PQ[Binary min-heap]
  ALG --> RECON[Route reconstruction]
  RECON --> UI
  UI --> STORE[localStorage or AsyncStorage]
  UI --> EXPORT[GeoJSON or GPX]
```

Root web chooses predefined nodes. SDK 58 mobile snaps arbitrary endpoints and ordered waypoints to open segment geometry, groups/splits affected segments without mutating the source graph, preserves direction, and runs the same graph-search pattern per leg.

## Cube architecture

```mermaid
flowchart LR
  Screens --> AuthContext
  Screens --> CubeContext
  CubeContext --> ThreeCube[Three.js WebView bridge]
  AuthContext --> Client[Axios API client]
  CubeContext --> Client
  Screens --> Client
  Client --> Express
  Express --> Auth[JWT middleware]
  Express --> Controllers
  Controllers --> Adapter[DB adapter]
  Adapter --> MySQL
  Adapter --> Mock[In-memory arrays]
```

## Startup flows

```mermaid
sequenceDiagram
  participant Browser
  participant Main as src/main.tsx
  participant App
  participant Graph
  Browser->>Main: load Vite bundle
  Main->>App: render in StrictMode
  App->>Graph: construct Silverpine graph once
  App->>App: load localStorage routes
  App->>App: schedule default A* calculation
  App-->>Browser: render controls, route, Leaflet map
```

```mermaid
sequenceDiagram
  participant Expo
  participant App
  participant Auth
  participant API
  Expo->>App: mount Cube client
  App->>Auth: mount provider
  Auth->>API: automatic demo-user login
  API-->>Auth: JWT and user or network error
  App->>App: show splash state
  App-->>Expo: render auth or main tab state
```

## Deployment architecture

Root web builds to static `dist` and needs any static host. Expo packages run through Metro/Expo Go in development; no EAS profile is committed. Cube API is a stateful Node process plus optional MySQL. Cube client must reach that API by configured network origin.

## State management

No Redux or external state manager is used. Root/mobile TrailGuard lift state into `App`/`MapScreen`. Cube client uses `AuthContext` and `CubeContext`, plus screen-local hooks. Advanced Android holds a large amount of workflow state in `MapScreen`.
