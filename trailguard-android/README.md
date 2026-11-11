# TRAILGUARD — Terrain-Aware Mobile Route Planning and Navigation

> **Current status (11 November 2026):** upgraded to Expo SDK 58 for current iPhone Expo Go compatibility. The app now has both registered-trail graph routing and DEM-cell off-trail least-cost routing. Mode-aware snapping, terrain objectives and sliders, portable terrain packages, spatial indexing, projected navigation, and configurable terrain map layers are implemented. Package-local verification passes 9 files/104 tests, TypeScript, Expo lint, dependency compatibility, and an iOS Expo export. This remains a research prototype—not certified navigation. See [`../docs/REPAIR_AUDIT.md`](../docs/REPAIR_AUDIT.md), [`../docs/TERRAIN_COST_MODEL.md`](../docs/TERRAIN_COST_MODEL.md), and [`../docs/REMAINING_LIMITATIONS.md`](../docs/REMAINING_LIMITATIONS.md).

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
                             - Exact label: "Will be implemented later"
                             - Zero simulated telemetry or fake calls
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

### 5. More Safety Features — Future Roadmap
A dedicated tab and screen featuring **10 clean, professional cards**, each consistently and explicitly labeled **“Will be implemented later.”**:

1. **Offline Maps** — *Will be implemented later*
2. **Offline Route Planning** — *Will be implemented later*
3. **GPS Trek Tracking** — *Will be implemented later*
4. **SOS Emergency Alert** — *Will be implemented later*
5. **Emergency Contact Management** — *Will be implemented later*
6. **BLE Nearby Safety Alerts** — *Will be implemented later*
7. **Satellite Emergency Communication** — *Will be implemented later*
8. **Battery and Connectivity Monitoring** — *Will be implemented later*
9. **Safety Check-ins** — *Will be implemented later*
10. **Trekking Control Centre** — *Will be implemented later*

> [!NOTE]
> These cards are informational placeholders only. They do not simulate fake alerts, fake emergency calls, or false telemetry. Tapping them displays a polite roadmap notice.

---

## 🌐 API Keys & Network Requirements

| Service | Provider | Key Requirement | Billing / Limits |
| :--- | :--- | :--- | :--- |
| **Routing** | OSRM Public Server | **No API Key Required** | Free public usage. Configurable in code if using private OSRM or OpenRouteService key. |
| **Global Geocoding** | Photon (Komoot / OSM) | **No API Key Required** | Free public rate-limited geocoding. |
| **Reverse Geocoding** | Android Native Geocoder / OSM | **No API Key Required** | On-device native Geocoder on Android, fallback to OSM Nominatim. |
| **Map Rendering** | `react-native-maps` + OSM Tiles | **No API Key Required in Expo Go** | Uses OpenStreetMap tiles (`tile.openstreetmap.org`). In Expo Go on Android, native Google Play Maps runs with Expo's built-in key. For standalone APK builds via EAS, provide your `googleMaps.apiKey` in `app.json`. |

---

## Start on an iPhone or Android phone

Install the latest Expo Go app, place the phone and computer on the same Wi-Fi, then run:

```bash
cd /Users/mrithyunjayanm/Projects/SE/trailguard-android
npm install
npx expo start --clear
```

Scan the terminal QR with the iPhone Camera app or Expo Go. If LAN discovery is blocked by the router, use the tunnel command instead:

```bash
npx expo start --tunnel --clear
```

The terminal must stay open while the app is running. Grant location permission when prompted. Both commands launch the SDK 58 advanced package described in this README.

## Off-trail routing

Open **Terrain tools**, choose **Off-trail terrain**, select a hard maximum slope, save, and choose endpoints inside the active DEM. This mode does not snap to a registered trail and never falls back to OSRM. Cells with missing elevation, imported `blocked` constraints, or grades above the selected limit are excluded. If no valid corridor remains, route calculation fails instead of drawing a straight line.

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

The automated suite contains 104 tests covering route objectives, directed splitting, off-trail cost surfaces and hard exclusions, DEM behavior, imports/CRS validation, the spatial index, providers, navigation projection, and existing worldwide routing behavior.

For native interaction automation, install Maestro or run an Appium server/device first, then use `npm run test:native:settings` or `npm run test:native:gestures`. These device tests are authored but were not executed on this workstation because no simulator/device runner is installed.
