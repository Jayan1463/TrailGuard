# TRAILGUARD — Terrain-Aware Mobile Route Planning and Navigation

> **Current status (12 November 2026):** upgraded to Expo SDK 58 and a custom development build. Off-trail mode builds a bounded elevation cost surface for endpoints outside the bundled/imported DEM. Native iOS/Android BLE central and peripheral roles, persistent arrival/stationary monitoring, five interactive safety reminders, unanswered-alert BLE escalation, and timed GPS rest stops are implemented. Package-local verification passes 10 files/114 tests, TypeScript, Expo lint, Expo Doctor, configuration generation, and a complete iOS simulator native build. This remains a research prototype—not certified navigation or guaranteed emergency communication. See [`../docs/REPAIR_AUDIT.md`](../docs/REPAIR_AUDIT.md), [`../docs/TERRAIN_COST_MODEL.md`](../docs/TERRAIN_COST_MODEL.md), and [`../docs/REMAINING_LIMITATIONS.md`](../docs/REMAINING_LIMITATIONS.md).

**TRAILGUARD** is an iOS and Android application built with React Native, Expo, and TypeScript. It combines worldwide OSRM routing with a bundled/importable terrain graph, DEM-aware optimization, physical GPS navigation, and a mobile-first map interface.

## Advanced terrain capabilities

- Closest-point snapping to eligible trail segments with correct one-way splitting.
- A separate off-trail A* cost-surface engine that traverses valid DEM cells without a trail graph or road-routing fallback.
- Eight-directional terrain movement with diagonal corner-cut prevention, NoData/blocked-cell exclusion, mode-aware hard grade limits, ascent/descent, Tobler time, roughness, hazard, and confidence costs.
- Shortest, balanced, easiest, fastest, minimum-ascent, minimum-steepness, vehicle, and custom objectives.
- Persisted mobile sliders for distance, ascent, descent, steepness, surface, and track-grade preferences.
- GPX and GeoJSON trail import plus JSON DEM and constrained EPSG:4326 GeoTIFF elevation import.
- Portable versioned terrain-package JSON containing a DEM plus sparse blocked, land-cover resistance, hazard, and confidence overlays.
- Spatially indexed candidate lookup for imported regional datasets.
- Projected navigation progress with GPS accuracy, heading, continuity, arrival, and intersection handling.
- Attributed NASA satellite context and IGN terrain overlays, plus optional configured licensed tile URLs.
- Maestro settings-flow and Appium multi-touch map-gesture test definitions.

---

## 📱 System Overview & Architecture

```
                                  TRAILGUARD Android App
                                             │
             ┌───────────────────────────────┼───────────────────────────────┐
             │                               │                               │
             ▼                               ▼                               ▼
     📍 Physical Location           🗺️ Interactive Map              🧭 Real Routing Engine
   (expo-location Android GPS)      (react-native-maps)                  (OSRM Router)
   - Runtime permissions            - OSM Vector Tiles              - Driving / Foot / Bike
   - High-accuracy fix              - Map Tap Coordinates           - Road-snapped Polylines
   - Live GPS subscription          - Global Autocomplete Search    - Turn-by-turn maneuvers
   - No mock/fixed coordinates      - Distinct Pin A & Pin B        - Distance & Travel Time
                                             │
                                             ▼
                             🚘 Active Navigation HUD Mode
                             - Google Maps-style Turn Banner
                             - Maneuver Icons & Distances
                             - Real-time ETA & Remaining Km
                             - Live GPS Step Progression
                             - Off-Route Deviation Detection
                             - Automatic Rerouting
                                             │
                                             ▼
                             🛡️ "More Safety Features"
                             - 10 Dedicated Roadmap Cards
                             - BLE relay and safety check-ins active
                             - Remaining items honestly marked planned
```

---

## 🚀 Key Implemented Features

### 1. Accurate Current Physical Location
- **True Device Hardware GPS**: Requests Android runtime permissions (`ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`).
- **Real Latitude & Longitude**: Displays the user's actual physical coordinates in the header and pin details.
- **Pulsing Blue Radar Marker**: Distinct marker for actual device location on the interactive map.
- **One-Tap Origin/Destination Assignment**: Tap the "Locate" icon to instantly assign your real position as Pin A or Pin B.
- **Recenter Control**: Smoothly animates the map camera back to your real position without clearing planned destinations.
- **Strict Integrity**: **Never** silently substitutes hardcoded Swiss Alps, demo cities, or fake coordinates. If GPS is off or permission is denied, clear user-friendly guidance is shown.
- **Global View Preservation**: If you scroll or search another country (e.g., Tokyo or Paris), the map never pulls you back against your will unless you press the Recenter button.

### 2. Interactive Map & Worldwide Location Selection
- **Global Freedom**: Choose any location anywhere in the world—local neighborhood, across cities, or across borders.
- **Map Tap Selection**: Tap anywhere on the interactive map with dynamic "Choose Source (A)" or "Choose Destination (B)" mode.
- **Reverse Geocoding**: Tapped coordinates are converted into readable physical street names, cities, and countries using on-device Android geocoding and OSM reverse lookups.
- **Worldwide Autocomplete Search**: Integrated search bar powered by Photon & Nominatim allowing you to search landmarks, avenues, and addresses worldwide.
- **Distinct Visual Markers**:
  - **Pin A (Source)**: Emerald Green bubble with bold "A" flag.
  - **Pin B (Destination)**: Crimson Red bubble with bold "B" flag.
  - **Device Location**: Pulsing blue concentric radar ring.
- **Endpoint Tools**: Instant Swap, Clear, and Recenter buttons.

### 3. Real Route Calculation
- **True Routing Service**: Connected to the Open Source Routing Machine (OSRM) global routing engine.
- **Multiple Travel Modes**:
  - 🚗 **Driving**: Road routing with highway and arterial snapping.
  - 🚶 **Walking / Pedestrian**: Footpaths, pedestrian crossings, sidewalks.
  - 🚲 **Bicycle**: Bike paths and cycle routes.
- **Road Snapping**: Snaps endpoints to nearest routable roadways.
- **Visual Polyline**: Renders high-contrast polyline on the map and fits camera to the entire route.
- **Accurate Statistics**: Real distance in meters/kilometers and travel time in minutes/hours.
- **Turn-by-Turn Instruction List**: Expandable sheet showing every maneuver, road name, and step distance.
- **Error Handling**: Gracefully reports oceanic/unreachable crossings (`NoRoute`) or network interruptions. Never draws fake straight lines.

### 4. Start Navigation — Google Maps-Like Experience
- **Dedicated Navigation HUD**: Tapping "Start Navigation" switches to a clean full-screen navigation HUD.
- **Top Green Navigation Banner**:
  - Maneuver icon (turns, forks, ramps, u-turns, arrival).
  - Next maneuver distance ("In 150 m").
  - Clear instruction text ("Turn right onto 6th Ave").
  - Upcoming maneuver preview ("Then continue onto Broadway").
- **Live GPS Progress Tracking**: Uses `watchPositionAsync` to track movement in real time.
- **Automatic Step Advancement**: Advances to next step when within 30 meters of a maneuver point.
- **Live ETA & Remaining Distance**: Dynamic ETA string (e.g. `5:42 PM`) and remaining distance recalculation.
- **Off-Route Detection & Rerouting**: Detects when device deviates > 65m from route corridor, alerts user, and triggers one-tap recalculation from current GPS position.
- **End Navigation**: Safely terminates GPS watch and returns to route planning.

### 5. Trip Safety Monitoring, Rest Stops, and BLE Relay

Starting navigation creates a persisted trip-safety session. It monitors the route destination, expected arrival time, meaningful GPS movement, acknowledgements, and rest periods in both foreground and background modes.

- An arrival-radius match completes the safety session and cancels pending reminders.
- Missing the calculated arrival time plus a five-minute grace period starts a safety check.
- Remaining within an accuracy-adjusted radius for 15 minutes starts a stationary safety check.
- Five local notifications are issued two minutes apart with **I'm OK**, **Resting 15 min**, and **Need help** actions.
- An acknowledgement cancels remaining checks. A rest pauses stationary detection and extends the ETA.
- After all five checks remain unanswered, the phone advertises a compact TrailGuard distress packet over a dedicated BLE GATT service.
- Other TrailGuard phones navigating nearby scan for that service, validate/deduplicate the packet, and show the last known position.
- Android uses a foreground connected-device service. iOS uses CoreBluetooth central/peripheral background modes.

The navigation HUD provides **Add Rest**, optional rest naming, 10/15/30/60-minute durations, an updated ETA, an end-of-rest notification, and a **Resume** action. Rest locations use the current physical GPS fix and are persisted with the trip.

The Safety Features tab contains ten capability cards. The current status is:

1. **Offline Maps** — *Will be implemented later*
2. **Offline Route Planning** — *Will be implemented later*
3. **GPS Trek Tracking** — *Will be implemented later*
4. **SOS Emergency Alert** — *Will be implemented later*
5. **Emergency Contact Management** — *Will be implemented later*
6. **BLE Nearby Safety Alerts** — **Active in a development/production build**
7. **Satellite Emergency Communication** — *Will be implemented later*
8. **Battery and Connectivity Monitoring** — *Will be implemented later*
9. **Safety Check-ins** — **Active**
10. **Trekking Control Centre** — *Will be implemented later*

> [!WARNING]
> BLE is a short-range, best-effort peer alert. The receiving phone must have TrailGuard installed, Bluetooth permissions enabled, and nearby scanning active. Mobile operating systems may delay background discovery, and radio range varies with terrain, bodies, weather, hardware, and battery state. This feature does not contact emergency services and must not replace a PLB, satellite messenger, registered trip plan, or local rescue procedure.

---

## 🌐 API Keys & Network Requirements

| Service | Provider | Key Requirement | Billing / Limits |
| :--- | :--- | :--- | :--- |
| **Routing** | OSRM Public Server | **No API Key Required** | Free public usage. Configurable in code if using private OSRM or OpenRouteService key. |
| **Global Geocoding** | Photon (Komoot / OSM) | **No API Key Required** | Free public rate-limited geocoding. |
| **Reverse Geocoding** | Android Native Geocoder / OSM | **No API Key Required** | On-device native Geocoder on Android, fallback to OSM Nominatim. |
| **Map Rendering** | Leaflet WebView + attributed providers | **No API key for configured public layers** | Production use must follow each provider's licence, attribution, caching, and rate limits. |
| **Nearby Safety Relay** | Native CoreBluetooth / Android BLE GATT | **No API key** | Requires a custom native build and another nearby TrailGuard device. No internet is required for the radio transfer. |

---

## Install and start on an iPhone or Android phone

BLE uses custom Swift and Kotlin code and therefore **does not run in Expo Go**. Install a TrailGuard development build on the phone first. The project is linked to Expo project `5b3c7dbd-bf30-44cc-a447-f3ba2d30d31e`.

Local iOS build on a Mac with Xcode and CocoaPods:

```bash
cd /Users/mrithyunjayanm/Projects/SE/trailguard-android
npm install
npx expo prebuild --clean
npx pod-install ios
npx expo run:ios --device
```

Cloud development builds require intentionally uploading the project source to Expo and appropriate Apple/Android signing credentials:

```bash
npm run build:dev:ios
npm run build:dev:android
```

After the custom development app is installed, start Metro and scan its QR from the TrailGuard development client—not Expo Go:

```bash
npm run start:dev-client
```

Keep the terminal open. Grant notifications, **Always** location, Bluetooth, and Android nearby-device permissions. BLE relay testing requires two physical phones with the same TrailGuard native build; simulators do not provide realistic BLE validation.

## Off-trail routing

For the requested OpenStreetMap, Overpass, Copernicus, WorldCover, IMD, FIRMS, FSI, and Bhuvan sources, see [DATA_SOURCES.md](DATA_SOURCES.md). Terrain tools can download a bounded nearby OSM trail network, find Copernicus DEM catalog items, import a cropped WorldCover class raster, and open official weather, fire, and forest sites. The guide distinguishes route inputs from reference links and sources that require service access.

Open **Terrain tools**, choose **Off-trail terrain**, select a hard maximum slope, save, and choose endpoints inside the active DEM. This mode does not snap to a registered trail and never falls back to OSRM. Cells with missing elevation, imported `blocked` constraints, or grades above the selected limit are excluded. If no valid corridor remains, route calculation fails instead of drawing a straight line.

When both endpoints are outside the active DEM, the app downloads a bounded regional SRTM/Mapzen elevation grid through an OpenTopoData-compatible endpoint and then runs the same local cost-surface algorithm. The public default is rate-limited and intended for testing. Production deployments should set `EXPO_PUBLIC_ELEVATION_API_URL` to a controlled/self-hosted service and prepare offline regional packages before travel.

For any region, import either a north-up EPSG:4326 DEM or a versioned terrain package:

```json
{
  "version": 1,
  "dem": { "dataset": "Regional DTM", "source": "Authority", "crs": "EPSG:4326", "bounds": {}, "dimensions": {}, "resolutionMeters": 10, "verticalAccuracyMeters": 2, "nodataValue": -9999, "elevations": [] },
  "overlays": [
    { "row": 120, "col": 88, "blocked": true, "confidence": 1 },
    { "row": 121, "col": 88, "landCoverMultiplier": 3, "hazardPenalty": 5000, "confidence": 0.8 }
  ]
}
```

`landCoverMultiplier` is 1–100, `hazardPenalty` is non-negative, and `confidence` is 0–1. A bare DEM can calculate a slope-aware corridor, but field use requires authoritative obstacle, access, land-cover, closure, and hazard overlays. The route is always labeled as algorithmically generated and unverified.

## Verification commands

```bash
npm test
npm run typecheck
npm run lint -- --quiet
npx expo install --check
npx expo export --platform ios --output-dir /tmp/trailguard-ios --clear
```

The automated suite contains 114 tests covering route objectives, directed splitting, automatic regional elevation grids, off-trail cost surfaces and hard exclusions, terrain-derived instructions, DEM behavior, imports/CRS validation, the spatial index, providers, navigation projection, trip completion, stationary/overdue detection, rest suppression/reset, and BLE escalation timing.

For native interaction automation, install Maestro or run an Appium server/device first, then use `npm run test:native:settings` or `npm run test:native:gestures`. These device tests are authored but were not executed on this workstation because no simulator/device runner is installed.
