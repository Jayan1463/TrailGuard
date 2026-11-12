# Remaining Limitations and Next Steps

Last updated: 12 November 2026

## Completed in the advanced terrain package

The previously listed routing and mobile-delivery gaps are now implemented in `trailguard-android`:

- mode-aware closest-point snapping to segment geometry, including request-local directed edge splitting;
- persisted custom terrain weights plus shortest, balanced, easiest, fastest, minimum-ascent, and minimum-steepness objectives;
- validated GPX, GeoJSON, JSON DEM, and EPSG:4326 GeoTIFF import;
- a bounded spatial index used by regional graph snapping and route map matching;
- projected along-route navigation progress with accuracy-, continuity-, and heading-aware intersection matching;
- mobile-first terrain controls, provider selection, imported-network rendering, and draggable endpoints;
- configurable satellite, contour, and hillshade providers, with public NASA/IGN defaults and attribution;
- Maestro settings-flow coverage and an Appium W3C multi-touch gesture runner.
- DEM-cell off-trail least-cost routing with hard NoData, blocked-cell, corner-cut, and maximum-grade exclusions plus portable constraint overlays.
- persistent ETA/stationary safety sessions, five interactive local reminders, timed GPS rest stops, and a native iOS/Android BLE GATT nearby-alert relay.

The native test flows are checked into the repository, but they still need to be executed on a configured simulator or physical device. This workstation has no installed iOS Simulator runtime, Maestro, or Appium server, so this document does not claim a native-device pass.

## Current product boundaries

1. **Shared core:** graph and routing logic remains duplicated across the root web and two SDK 58 mobile packages. Extract it only after cross-client parity fixtures exist.
2. **Imported topology:** the importer intentionally does not invent intersections where two lines merely cross. Producers must split real junctions or provide shared endpoint coordinates.
3. **GeoTIFF scope:** imports accept north-up EPSG:4326 single-band elevation rasters. Projected, rotated, multi-band, and unsupported-compression rasters must be converted before import.
4. **Provider coverage:** NASA Blue Marble is a low-resolution global context layer. The included IGN contour and hillshade layers are limited to the provider's published coverage; custom licensed tile URLs can be configured in `.env`.
5. **Regional scale:** the spatial index avoids a full scan for nearby candidates, but very large national datasets still need tiling, streaming, and memory profiling on low-end phones.
6. **Field validation:** the engine is geographically generic, but it can only reason over the imported evidence. A bare DEM does not identify cliffs, vegetation, water, access law, live weather, or recent hazards; those cells need authoritative overlays. Algorithms are regression-tested with deterministic fixtures, not certified against every terrain, GPS chipset, weather condition, or legal-access change.

## Safety limitations

The new BLE relay is implemented but remains a best-effort peer signal, not a verified rescue or emergency-communications service. It requires another nearby TrailGuard phone with Bluetooth permission and active scanning. iOS/Android may throttle background radio work; range varies substantially; a powered-off, force-quit, damaged, or depleted phone cannot relay. Alerts are intentionally anonymous and are not authenticated against a rescue authority, so a received packet must be assessed rather than treated as verified dispatch information. No dynamic hazard, closure, weather, rescue, satellite, SMS, or emergency-services integration exists. TrailGuard must not label a route as safe, and it does not replace a PLB, satellite messenger, registered trip plan, or official local guidance.

## Recommended production work

1. Run the checked-in Maestro and Appium flows on supported iOS and Android devices and retain screenshots/logs as release evidence.
2. Field-test projected progress and intersection matching using recorded GPS traces with accuracy and heading metadata.
3. Benchmark imported graphs on target low-memory devices and add tiled/streamed storage when datasets exceed the measured memory budget.
4. Obtain production tile-provider agreements where higher-resolution satellite or wider contour/hillshade coverage is required.
5. Create a formal migration registry for future saved-route, preference, and imported-workspace schema changes.
6. Run two-phone iOS/Android foreground and background BLE matrices, measure discovery latency/range/battery use, and retain device logs before any field release.
