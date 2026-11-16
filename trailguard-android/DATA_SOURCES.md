# TrailGuard advanced terrain data sources

The app uses a bounded live OpenStreetMap trail download through Overpass. The other listed sources supply terrain, land cover, weather, fire, or official access evidence; they are **not** live route inputs yet. A source URL alone is insufficient to treat a route as verified or safe.

## Connected now

- **OpenStreetMap / Overpass:** Terrain tools → **Download nearby OSM trails (2 km)** searches around Pin A, or GPS when Pin A is unset. The query requests mapped `path`, `footway`, `track`, `steps`, `bridleway`, and `pedestrian` ways from `https://overpass-api.de/api/interpreter`. It preserves OSM access tags, converts the returned geometry to GeoJSON, and uses the existing graph importer. The downloaded network is saved on the device. Searches are bounded to 2 km, with a 30 second timeout and size/vertex limits. The OSM editing API at `https://api.openstreetmap.org/api/0.6/` is not used for bulk trail downloads.
- **Copernicus DEM GLO-30:** The bundled Mont Blanc DEM already supplies elevation in its study area. For another region, download and crop a north-up EPSG:4326 single-band DEM GeoTIFF to at most 1,000,000 cells and 32 MB, then import it in Terrain tools. The app can also import its versioned terrain-package JSON. Do not label the existing remote OpenTopoData fallback as Copernicus GLO-30.
- **ESA WorldCover:** Terrain tools → **Add cropped ESA WorldCover GeoTIFF** reads a 2021 v200 EPSG:4326 class raster, aligns it to the active DEM grid, and saves terrain-cell overlays. Crop the raster to cover the DEM with at most 4 million pixels and a 32 MB file. TrailGuard's class multipliers are planning heuristics documented in `src/services/import/worldCover.ts`; water is blocked. Existing blocked and hazard overlays remain in place. This is a historical land-cover map, not a live accessibility assessment.
- **Copernicus Data Space STAC:** Terrain tools → **Find Copernicus DEM tiles nearby** searches the official `cop-dem-glo-30-dged-cog` collection within 2 km of Pin A or GPS. It shows matching catalog item IDs. STAC provides discovery metadata; the assets require separate authorized download and cropping before device import.
- **Public condition references:** Terrain tools opens the official IMD weather site, NASA FIRMS fire map, Forest Survey of India, and Bhuvan in a browser. These links are for manual review and do not change route costs.

## Preparation and access needed

- **IMD Weather:** The IMD API portal publishes forecast and warning endpoints for India. A production adapter needs registered access where required, a service that caches and normalizes issued/valid times and locations, and a UI that displays source and freshness. Weather has not been wired into route costs or safety decisions.
- **NASA FIRMS:** The area CSV API requires a free `MAP_KEY`. Keep it on a server or offline preparation tool, not in an `EXPO_PUBLIC_` mobile variable. Query a small route bounding box and recent date range, retain acquisition time and sensor, and display detections as observations. A detection is not a confirmed fire perimeter or a closure. No FIRMS request is made by the app yet.
- **Forest Survey of India and Bhuvan:** Obtain the relevant forest-cover, land-use, protected-area, and access layers under the authorities' actual distribution terms. FSI provides georeferenced map data through its map-supply process; Bhuvan offers thematic services and datasets with layer-specific access. Both need an identified layer, date, licence, and geographic coverage before conversion to route constraints. These home-page URLs are not generic route or forest-closure APIs.

## Import rules

1. Preserve each source's name, date, licence, coordinate system, and coverage in the preparation record.
2. Reproject to WGS84, clip to a small region, and align raster cells with the DEM. Never treat WorldCover forest classes or FIRMS points as proof of access restrictions.
3. Encode confirmed closures or impassable cells as `blocked`; encode reviewed terrain resistance as `landCoverMultiplier` (1–100); use `hazardPenalty` only with a documented interpretation and expiry. Import the version 1 package through Terrain tools.
4. Recheck live weather, fire, and official forest notices before travel. Missing or stale data must remain visibly unknown.

## Provider references

- [OpenStreetMap API policy](https://operations.osmfoundation.org/policies/api/) and [Overpass instances](https://wiki.openstreetmap.org/wiki/Overpass_API)
- [Copernicus STAC documentation](https://documentation.dataspace.copernicus.eu/APIs/STAC.html) and [DEM access documentation](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM.html)
- [ESA WorldCover data access](https://esa-worldcover.org/en/data-access)
- [IMD API reference](https://api.imd.gov.in/public/api_reference.html)
- [NASA FIRMS API guide](https://firms.modaps.eosdis.nasa.gov/content/academy/data_api/firms_api_use.html)
- [FSI map supply](https://fsi.nic.in/uploads/documents/Map-Supply.pdf) and [Bhuvan thematic services](https://bhuvan.nrsc.gov.in/)
