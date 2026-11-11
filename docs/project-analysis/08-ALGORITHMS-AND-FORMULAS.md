# Algorithms and Formulas

## Geodesic distance

TrailGuard uses the Haversine formula:

```text
a = sin²(Δφ/2) + cos(φ1) cos(φ2) sin²(Δλ/2)
c = 2 atan2(√a, √(1-a))
d = R c
```

Latitude/longitude are converted to radians and `R` is Earth radius. As a sanity example, points on one meridian separated by one latitude degree are roughly 111.2 km apart.

## Dijkstra

Initialize the source distance to zero, all others to infinity, repeatedly pop the smallest queued distance, relax permitted outgoing edges, and reconstruct from predecessors. With adjacency lists and a binary heap, expected time is `O((V + E) log V)` and space is `O(V + E)`.

## A*

A* uses the same relaxation but orders nodes by `f(n) = g(n) + h(n)`. `g` is accumulated route cost and `h` is a scaled straight-line estimate. Correctness depends on the heuristic not overestimating the remaining cost. The SDK 58 mobile implementation derives a safe scale from graph costs so distance units and cost units remain compatible. When `h = 0`, behavior reduces to Dijkstra.

## Edge eligibility and cost maps

Closed/restricted edges are omitted. Base distance is multiplied by route-preference penalties (difficulty/surface/safety where supported). This creates a cost map, not merely a geometric shortest line. The displayed physical distance is accumulated separately from optimization cost so a safer route can be longer yet cheaper under the selected objective.

## Segment snapping and temporary graph augmentation

For point `P` and segment `A→B`, the projection fraction is:

```text
t = clamp(((P-A)·(B-A)) / |B-A|², 0, 1)
Q = A + t(B-A)
```

The mobile router evaluates the closest projected point rather than only the closest node. It adds temporary nodes at `Q`, splits the original edge, and assigns proportional distance/cost to each split. If start and destination share an edge, their ordering is respected. This avoids the former whole-edge overcharge and visibly anchors routes at the chosen positions.

## Terrain-aware routing

The advanced prototype samples DEM elevation along candidates and combines multiple terms. Exact coefficients are implementation policy in `terrainRoutingEngine.ts`; conceptually:

```text
totalCost = distance × slopeFactor × surfaceFactor × safetyFactor × difficultyFactor
```

Forbidden transport-mode/edge combinations are excluded rather than assigned a cosmetic penalty. Hiking-time estimation includes a Tobler-style walking-speed relationship:

```text
speed(km/h) = 6 × exp(-3.5 × |slope + 0.05|)
```

DEM sampling outside the study bounds cannot provide authoritative elevation and must be treated as unavailable, not zero-height truth.

## Navigation geometry

The active-navigation engine finds the closest route segment, projects the current GPS point, derives completed/remaining polyline distance, and advances instructions when close enough. Current thresholds are approximately 30 m for progression and 65 m for off-route detection. GPS noise and sparse geometry can therefore affect state transitions.

## Cube algorithms

- A known scramble can be solved by group inversion: `(A B C)⁻¹ = C⁻¹ B⁻¹ A⁻¹`.
- A quarter turn inverse adds/removes `'`; a half-turn is self-inverse.
- Adjacent identical face turns can be reduced modulo four (`R R → R2`, four turns → identity).
- Scramble generation avoids immediately repeating the same face.
- Statistics compute best, average, and rolling averages from stored solve times.

The backend is **not a general Rubik's Cube solver**. For a supplied scramble it returns the exact inverse. For an arbitrary 54-sticker state, validation checks representation/count basics and the returned sequence is a fixed educational placeholder; it does not establish reachability or solve every legal state.

## Boundary cases

Tests cover disconnected graphs, restricted/closed edges, invalid endpoints, same-edge snapping, duplicate/zero-length situations, and algorithm agreement. Remaining risks include GPS jitter, geocoder ambiguity, remote-service failures, DEM boundary interpolation, and physically impossible cube states that pass simple color-count validation.
