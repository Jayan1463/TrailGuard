# Dataset Coverage and Data Quality

## Silverpine

The root web and SDK 58 mobile application use a synthetic Silverpine Alpine Reserve graph. It is appropriate for deterministic algorithm demonstrations only. It must not be used for real navigation. Map tiles/search can show the world, but routable coverage remains the bundled graph.

The mobile snap selector offers 250 m, 500 m, and 1 km maximum access policies. A point outside the policy returns `out_of_bounds`; no infinite snap or straight-line walking route is created.

## Mont Blanc / Chamonix terrain package

The advanced package ships:

- `src/data/trails/alpineTrailNetwork.json`: compiled OSM-derived topology with 371 nodes and 552 segments, per-mode access, surface/highway metadata, geometry, and elevations.
- `src/data/dem/studyAreaDem.json`: Copernicus DEM GLO-30-derived EPSG:4326 elevation grid with declared bounds/resolution/NoData metadata.

The declared trail/terrain study bounds are approximately 45.876–45.915° N and 6.795–6.875° E. The map viewport is not constrained to these bounds. Worldwide OSRM road routing is a separate capability and does not imply worldwide trail or DEM coverage.

## Three distinct coverages

1. **Viewport coverage:** where the user can pan/zoom and where a configured tile provider renders.
2. **Routable network coverage:** where connected eligible graph/remote-service geometry exists.
3. **Terrain coverage:** where valid DEM samples exist.

A successful road route outside the DEM study area is road-only and must not display verified terrain metrics. A terrain result requires network and complete DEM coverage.

## Validation enforced

Mobile graphs check missing endpoints, duplicate identifiers, invalid coordinates, invalid/non-positive costs, insufficient geometry, and endpoint/geometry mismatch. Advanced routing rejects invalid distances and missing terrain during cost evaluation, honors unavailable/directed edges where metadata exists, and treats geometric crossings as disconnected unless graph nodes establish topology.

## Import pipeline status

The advanced `scratch/` scripts document OSM acquisition, compilation, unification, and topology experiments. They are not yet a supported in-app import pipeline. User GPX/GeoJSON/GeoTIFF import, CRS conversion, license/provenance manifests, dataset signatures, tiled loading, and version migration remain planned. No global DEM is bundled or claimed.

## Attribution and safety

OSM, public routing/geocoding, and Copernicus-derived data retain their respective attribution/licensing obligations. Data can be incomplete, outdated, or wrong. TrailGuard is not certified for emergency, mountaineering, vehicle-access, or life-safety decisions.
