# Terrain Cost Model

## Inputs and units

The terrain engine optimizes over real OSM-derived segment geometry within the bundled Mont Blanc graph and the bundled Copernicus-derived DEM grid. Distance is metres; elevation gain/loss is metres; slope is dimensionless internally and percent in UI; time is seconds/minutes; optimization cost is reported as `weighted_meters` and must not be labeled physical distance.

The off-trail engine instead treats every valid DEM cell as a node with eight-directional adjacency. It does not require OSM/trail geometry. Diagonal movement is rejected when it would cut between blocked orthogonal cells. NoData, imported blocked cells, and transitions above the configured hard maximum grade are not traversable.

## Eligibility before cost

An edge is excluded when its endpoints are missing, status is unavailable, distance is non-finite/non-positive, required DEM samples have gaps, explicit access forbids the selected mode, or the mode-specific grade/surface/highway rule is violated. Missing surface receives an uncertainty penalty; missing elevation is not replaced with an ideal flat value.

## Formula

For an eligible directed edge:

```text
cost = d·wd
     + terrainPenalty(gain, loss, maximum sampled slope, mode)
     + d·surfacePenalty(surface, mode)·ws
     + trackGradePenalty(tracktype, mode)·wt
```

All weights are finite and non-negative, and at least one must be positive. The result must be finite and strictly positive.

For off-trail transitions, the additive model also includes optional land-cover resistance, hazard penalty, and confidence/uncertainty. `minimumAscent` is lexicographically dominated by cumulative ascent with distance as a tie-breaker. `minimumSteepness` minimizes the maximum traversed grade, then distance. `fastest` uses Tobler-modeled traversal time. Missing overlays are disclosed in the route warning; they are never represented as verified safety data.

Trekking terrain penalty contains direction-aware ascent and descent terms plus a nonlinear steepness term. Vehicle/motorcycle/bike terms use their mode limits and sampled maximum slope. Traversal time is calculated independently per directed segment using Tobler's hiking function for trekking and mode/surface/grade speed policies for vehicles/bikes.

## Presets

- `shortest`: distance weight 1; terrain/surface/track preference weights 0. Mandatory access and grade restrictions still apply.
- `easiest`: lower distance importance and strong ascent, descent, roughness, and track-grade penalties.
- `balanced`: distance remains important while terrain/roughness change selection.
- `fastest`: minimizes modeled traversal seconds using the mode, grade, surface, and DEM samples.
- `minimumAscent`: minimizes accumulated positive elevation change while retaining a small distance tie-breaker.
- `minimumSteepness`: minimizes the maximum sampled grade with distance as a tie-breaker.
- `custom`: uses validated, persisted distance, ascent, descent, steepness, surface, and track-grade weights from the mobile settings panel.
- `vehicle`: prioritizes physically eligible, better-grade vehicle tracks.

These profiles are policy choices, not universal scientific truth. `safer` is not claimed because the dataset has no verified dynamic hazard/risk feed.

## DEM behavior

DEM lookup uses EPSG:4326 bounds and bilinear interpolation. Route/edge profiles use spacing no larger than the requested interval and no finer than native DEM resolution. NoData/out-of-bounds samples reduce coverage; the engine will not bridge the gap to calculate a fictitious slope. Terrain choices require full DEM coverage for their route geometry.

## Heuristic lower bound

Weighted costs can be below one cost-unit per physical metre, so raw Haversine metres are not always admissible. Before A*, the engine evaluates eligible directed edges and chooses the minimum `edgeCost / endpointHaversineDistance`. The heuristic is Haversine multiplied by this lower bound. Automated tests compare the supported objectives against zero-heuristic Dijkstra.

## Limitations

The cost model uses research datasets and heuristic preference coefficients. It is not a legal-access authority, dynamic hazard model, or certified vehicle/trek safety model. Custom weights describe user preference rather than calibrated personal risk. See `REMAINING_LIMITATIONS.md` for production boundaries.
