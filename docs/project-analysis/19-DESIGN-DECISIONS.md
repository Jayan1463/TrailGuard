# Design Decisions

## Decisions visible in source

### Synthetic local graph for teaching and determinism

The root web and SDK 58 mobile app use a compact Silverpine network. This makes algorithms inspectable, testable, offline, and fast, but it is not worldwide real-trail coverage.

### A* and Dijkstra side by side

Two algorithms enable comparison and a correctness oracle: under compatible costs, they should return equal optimal cost. Maintaining both adds code/tests but is valuable educationally.

### Segment-aware mobile snapping

Temporary nodes split real edges instead of rounding endpoints to nodes. This fixes visible route anchoring and partial-edge cost accuracy at modest implementation complexity.

### Separate advanced research prototype

OSRM, DEM, navigation, transport modes, and OSM compilation live in `trailguard-android` rather than the simpler mobile product. The separation limits coupling but causes duplicated graph/UI code and SDK drift.

### Platform-specific map renderers

Native and web renderer modules share props while using appropriate platforms. This improves portability but makes parity testing essential; WebView behavior is not identical to native maps.

### Public routing/geocoding providers

They provide zero-infrastructure prototyping. Tradeoffs are privacy, rate limits, availability, terms, and response variability.

### Express controllers with a query abstraction

The Cube backend is simple to trace and can demo without MySQL. The fallback's SQL-string pattern matching, however, is not a sound production repository abstraction and can hide failures.

### State-driven Cube client navigation

A custom screen enum avoids a navigation dependency and is easy to read. It sacrifices native back stacks, linking, nested routes, persisted navigation, and standard transition behavior.

### WebView-based 3D cube

Three.js is readily usable in browser HTML. The tradeoff is bridge complexity, offline asset concerns, accessibility limitations, and extra runtime overhead compared with a native graphics solution.

## Repository-boundary assessment

Combining TrailGuard and Cube Solver in one root without workspaces or a product-level monorepo configuration obscures ownership and commands. The recommended decision is either split repositories or formalize npm workspaces with package names, root orchestration, shared libraries, and product-scoped CI.
