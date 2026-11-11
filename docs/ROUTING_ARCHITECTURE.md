# TrailGuard Routing Architecture

## Product boundary

The SDK 58 `mobile-app` is the primary interactive implementation. It routes over the bundled Silverpine graph and now owns arbitrary coordinate selection, ordered waypoints, configurable strict snapping, save/restore, and export. `trailguard-android` owns the Mont Blanc OSM/DEM terrain engine and navigation research. The root web app remains the deterministic node-to-node teaching client.

## Mobile request flow

```text
selected start + ordered waypoints + destination
  → validate WGS84 coordinates and snap policy
  → project each point onto nearest open segment geometry
  → group access points by segment
  → split each affected segment once in along-line order
  → preserve one-way/bidirectional direction on every split
  → run A* or Dijkstra independently for every leg
  → reject any failed leg
  → concatenate nodes, steps, and geometry without duplicate junctions
  → validate totals and return original + snapped points
```

The original graph is never mutated. An access connector drawn between a selected point and its snapped point is a visual disclosure, not a traversable graph edge and not counted as trail distance.

## Search correctness

Dijkstra is the reference. Both implementations use a binary min-heap and ignore stale queue entries by storing the queued score with the node. Edges with non-finite or non-positive costs never enter search.

A* uses:

```text
f(n) = g(n) + h(n)
h(n) = haversine(n, goal) × minimum_valid_cost_per_geographic_metre
```

The scale is clamped to a non-negative lower bound. This preserves admissibility even for imported or weighted graphs whose cost units are smaller than physical metres. The terrain engine computes the lower bound for the selected mode and weight profile; disabling the heuristic produces Dijkstra for direct comparison.

## Reconstruction and validation

Each predecessor stores the exact directed graph edge. Reconstruction reverses stored segment coordinates only when traversal is opposite the stored geometry. Every step must begin/end within five metres of its graph nodes, and adjacent step geometries must meet. A disconnected sequence returns `validation_error`; it is never joined by an invented straight line.

Physical distance is the sum of directed selected edge distances. `totalOptimizationCost` is separate. They are equal for the current Silverpine distance objective but differ for terrain profiles.

## Terrain routing

The advanced engine filters invalid/unavailable segments, honors declared direction, applies mode access, samples DEM terrain at no more than 30 m intervals for cost/profile work, and searches separately for each named profile. Identical segment sequences are deduplicated, so the UI does not claim cosmetic duplicates as alternatives.

## Platform separation

Pure graph, geometry, cost, and reconstruction logic stays in services. React Native components only collect intent and render results. Map camera changes are explicit: calculation no longer automatically refits after every endpoint/preference change. GPS, storage, sharing, tiles, and remote geocoding remain platform adapters.

## Known architectural gap

The three TrailGuard trees still duplicate core algorithms. Extracting one shared package remains planned because doing it safely requires coordinated package/build changes and parity tests; the current repair was incremental to avoid destabilizing working clients.
