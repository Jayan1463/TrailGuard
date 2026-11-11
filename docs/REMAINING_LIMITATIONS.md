# Remaining Limitations and Next Steps

## Highest-priority unfinished work

1. **Shared core:** graph/routing code remains duplicated across three packages. Extract only after parity fixtures cover all clients.
2. **Advanced segment snapping:** terrain routes still snap to eligible vertices rather than splitting the exact segment. Port the proven SDK 58 directed splitter with mode-aware candidates and connectivity selection.
3. **Custom terrain settings:** named profiles work, but sliders/custom weights, fastest/minimum-ascent/minimum-steepness objectives, maximum-grade UI, and persisted terrain preferences are not implemented.
4. **Dataset import:** no supported user GPX/GeoJSON/DEM import or CRS/topology validation workflow exists in the app.
5. **Large-data performance:** snapping remains a full segment scan in mobile and must gain a measured spatial index before regional-scale graphs.
6. **Navigation progress:** off-route filtering is accuracy-aware, but remaining distance still uses step totals rather than precise projected along-route progress; intersection map matching and rerouting hysteresis need expansion.
7. **Native E2E:** tap, drag, waypoint reorder, camera independence, save/restore, and export require Maestro/Detox or equivalent device tests.

## Coverage and provider limitations

Silverpine is synthetic. Mont Blanc terrain is geographically bounded. OSRM worldwide routes are road-service results, not proof of off-road/terrain coverage. Public OSM/Photon/Nominatim/OSRM endpoints can throttle or fail and have privacy/usage policies. Satellite/hillshade/contour layers were not added because no properly licensed/configured production provider was supplied.

## Safety limitations

No verified dynamic hazard, closure, weather, legal-access, rescue, satellite, BLE, or emergency communications service exists. The UI must continue to label prototypes and must not call a route “safe”; at most it can describe static, sourced terrain/access inputs.

## Storage compatibility

New saved routes use schema version 2 and include waypoints, snap policy, dataset identity/version, and optimization metadata. Legacy v1 routes are still accepted with explicit defaults. A future data model change needs a formal migration registry rather than more implicit defaults.

## Exact next implementation sequence

1. Add mode-aware segment candidates/splitting to `TerrainRoutingEngine` and directed same-edge tests.
2. Introduce typed `TerrainRoutingRequest`/validated custom preference schema and a responsive settings sheet.
3. Add spatial index with before/after benchmarks on ≥100k edges.
4. Add projected along-route navigation progress, accuracy/heading-aware intersection matching, and reroute cooldown.
5. Build a signed/versioned dataset import CLI first, then an app import UI.
6. Add native E2E, accessibility, real-device performance, and field-validation protocols.
