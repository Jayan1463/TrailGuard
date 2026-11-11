# Performance

## Complexity

- Graph construction: `O(V + E)` time/space.
- Dijkstra/A*: `O((V + E) log V)` with the binary heap; route reconstruction `O(path length)`.
- Naive nearest-segment snapping: `O(E)` per point.
- DEM profile sampling: `O(S)` for `S` samples, plus interpolation/index work.
- Navigation update: `O(P)` over route segments unless spatially indexed.
- Cube move application: effectively constant for the fixed 54-sticker state; solve-history aggregation is `O(N)` after rows are loaded.

## Current strengths

Adjacency maps and heap queues avoid full-node scans during graph search. The mobile cost heuristic is unit-scaled. Data is bundled for deterministic local trail routing. React components generally derive lightweight view state, and remote-world routing is delegated to OSRM.

## Bottlenecks and scaling risks

- Snapping every GPS update against every edge will not scale to country-sized graphs; add an R-tree/geohash index.
- Multiple alternative searches and DEM sampling can block the JavaScript thread; memoize profiles or move heavy work to a worker/native module.
- Large JSON OSM/DEM imports increase startup memory and bundle size; use tiled/binary data and on-demand loading.
- WebView maps/cubes have serialization and rendering overhead.
- Backend statistics load rows and aggregate in application code; use indexed SQL aggregates/materialized summaries for large histories.
- Unbounded list endpoints and request logging increase memory/network cost; add pagination and structured sampling.
- Repeated public geocoder/OSRM requests need debouncing, cancellation, policy-compliant caching, and timeouts.

## Measured evidence

The root production build completed and emitted a primary JavaScript asset of about 380.32 kB (112.07 kB gzip). No FPS, cold-start, energy, database throughput, p95 latency, memory, or route-search benchmark was present. Therefore performance claims beyond asymptotic analysis and build size are hypotheses, not measurements.

## Recommended budgets

Measure route calculation p50/p95 by graph size, map FPS during navigation, native cold start, JS memory, battery drain per hour, API p95/error rate, database query plans, and bundle sizes. Define budgets before optimization so changes are evidence-driven.
