# 📱 TRAILGUARD Mobile — Android Application

> **TRAILGUARD: An Intelligent Offline-Capable Trekking Safety and Route Intelligence System**  
> **Module 1 Mobile Edition:** Native Android application for shortest suitable trekking path planning, real-time GPS positioning, arbitrary map coordinate selection, and offline-capable route intelligence.

---

## 🌟 Overview & Mobile Architecture

The **TRAILGUARD Mobile** application is a genuine native Android application built using **React Native with Expo (SDK 52)** and **TypeScript**. It preserves the formal visual design, typography, color palette, and safety algorithms of the original TRAILGUARD web system while delivering a mobile-first interface optimized for field use.

### Key Capabilities
1. **Device GPS Location (Highest Priority):**
   - Requests Android foreground location permissions (`ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`) with transparent explanations.
   - Centers the map on the device's real GPS position.
   - Shows a pulsating location pin.
   - Allows using current GPS position as the route's Start or Destination with a single tap.
   - Fully resilient: if location permission is denied, manual map navigation remains completely operational.
2. **Arbitrary Map Selection (Source & Destination):**
   - Removes predefined node restrictions: users can tap **anywhere on the interactive map** to set or move the Source (Pin A) or Destination (Pin B).
   - Markers are draggable across terrain.
   - Includes quick swap and reset controls.
3. **Intelligent Trail Snapping & Boundary Safety:**
   - Evaluates tapped coordinates against the trail network.
   - Snaps to the nearest trail access point within a safety threshold (1.0 km) and provides clear distance feedback.
   - Prevents drawing straight lines across unknown terrain. If an arbitrary point is outside the reserve boundary, the app alerts the user and identifies the nearest official trailhead.
4. **Graph-Based Shortest Suitable Routing:**
   - Primary **A\*** pathfinding with an admissible Haversine great-circle heuristic.
   - Independent **Dijkstra** algorithm for reference verification.
   - Strict safety exclusions: closed segments (e.g., active rockfall on `S-07`) and restricted segments (e.g., avalanche hazard on `S-14`) are never traversed.
5. **Place Search & Manual Coordinates:**
   - Search bar at the top of the map for instant offline search across all known trailheads, viewpoints, shelters, campsites, and summits.
   - OpenStreetMap Nominatim fallback when online.
   - Manual coordinate input modal (WGS84 Latitude & Longitude).
6. **Offline Storage & Standards-Compliant Export:**
   - Routes persist locally via **AsyncStorage**.
   - One-tap native sharing/export in **RFC 7946 GeoJSON** (`[longitude, latitude]` order) and **GPX 1.1 XML** for handheld GPS units.

---

## 🏗️ Directory Structure

```
mobile-app/
├── src/
│   ├── components/
│   │   ├── common/
│   │   │   ├── Header.tsx                    # Top header with logo, module badge, and coordinate modal trigger
│   │   │   ├── CoordinateInputModal.tsx      # Manual WGS84 Lat/Lng entry dialog
│   │   │   └── LocationPermissionBanner.tsx  # GPS permission explanation and enable banner
│   │   ├── map/
│   │   │   ├── InteractiveMap.tsx            # Native MapView with OSM tiles, custom pins, and polylines
│   │   │   └── MapControls.tsx               # Floating GPS recenter, reserve fit, and route fit buttons
│   │   ├── routing/
│   │   │   ├── RouteDetailsSheet.tsx         # Bottom sheet with distance, pace, waypoints, and export
│   │   │   └── SourceDestinationSelector.tsx # Tap mode switcher (Pin A / B), GPS buttons, and route trigger
│   │   └── search/
│   │       └── LocationSearchBar.tsx         # Search bar with autocomplete for trails and places
│   ├── data/
│   │   └── sampleTrailData.ts                # Silverpine Alpine Reserve dataset (18 nodes, 24 segments)
│   ├── screens/
│   │   ├── MapScreen.tsx                     # Main interactive map screen
│   │   ├── SavedRoutesScreen.tsx             # Offline saved routes browser, reloader, and exporter
│   │   └── TrailNetworkScreen.tsx            # Topology database browser with closure status
│   ├── services/
│   │   ├── export/
│   │   │   └── routeExport.ts                # GeoJSON and GPX format generators
│   │   ├── geocoding/
│   │   │   └── geocodingService.ts           # Local trail search + OSM Nominatim geocoding
│   │   ├── gis/
│   │   │   ├── haversine.ts                  # Great-circle distance calculations
│   │   │   └── trailSnapping.ts              # Arbitrary map coordinate snapping engine
│   │   ├── graph/
│   │   │   ├── PriorityQueue.ts              # Binary Min-Heap Priority Queue
│   │   │   └── TrailGraph.ts                 # Usable trail graph model and validation
│   │   ├── location/
│   │   │   └── locationService.ts            # Expo Location GPS permissions and positioning
│   │   ├── routing/
│   │   │   ├── astar.ts                      # A* shortest path algorithm
│   │   │   ├── dijkstra.ts                   # Dijkstra reference algorithm
│   │   │   ├── routeReconstruction.ts        # Path reconstruction and continuous coordinate stitching
│   │   │   └── routeService.ts               # High-level route planning with snapping
│   │   └── storage/
│   │       └── savedRoutesStorage.ts         # AsyncStorage local persistence
│   ├── tests/
│   │   └── mobileRouting.test.ts             # 11 automated Vitest unit tests
│   └── theme/
│       └── colors.ts                         # Forest green, navy/slate, and neutral palette
├── App.tsx                                   # Root component with Splash screen & 3-tab navigation
├── app.json                                  # Expo app configuration and Android permissions
├── package.json
└── tsconfig.json
```

---

## ⚡ Setup & Execution Instructions

### Prerequisites
- Node.js (v18+ recommended)
- npm (v9+)
- For testing on physical phones: [Expo Go](https://play.google.com/store/apps/details?id=host.exp.exponent) installed from the Google Play Store.
- For Android Emulator: Android Studio with an active AVD (Android Virtual Device).

### 1. Installation
Navigate into the `mobile-app` directory and install dependencies:
```bash
cd mobile-app
npm install
```

### 2. Run Automated Unit Tests
```bash
npm run test
```
All 11 unit tests verify A\* routing, Dijkstra optimality, snapping logic, boundary thresholding, and GeoJSON formatting.

### 3. Launch the Application

#### A. Running on a Physical Android Device (Recommended)
1. Ensure your computer and your Android phone are connected to the same Wi-Fi network.
2. Start the Expo development server:
   ```bash
   npm start
   ```
3. A QR code will appear in your terminal.
4. Open the **Expo Go** app on your Android phone and scan the QR code.
5. The application will build and launch on your phone.

#### B. Running on an Android Emulator
1. Start your Android Emulator in Android Studio.
2. Run:
   ```bash
   npm run android
   ```
3. Expo will automatically detect the running emulator, install the build client, and launch TRAILGUARD.

#### C. Running Web Preview (Optional)
If you wish to inspect the layout in a browser:
```bash
npm run web
```

---

## 🗺️ Map Provider & Geocoding Configuration

### Zero-Cost OpenStreetMap Configuration
To ensure the application functions without requiring a paid API key for demonstrations:
- The native map renders OpenStreetMap raster tiles via [`UrlTile`](file:///c:/Users/Eniya/OneDrive/Desktop/SE/mobile-app/src/components/map/InteractiveMap.tsx#L52):
  `https://tile.openstreetmap.org/{z}/{x}/{y}.png`
- In Expo Go, this runs out-of-the-box on Android devices without any configuration.
- Geocoding queries the public OpenStreetMap Nominatim endpoint with rate-limiting protection and instant offline fallback to local trail network nodes.

### Optional Google Maps API Key Setup (For Standalone APK Production Builds)
If compiling a standalone release APK via EAS Build (`eas build -p android`), Google Maps requires an API key in [`mobile-app/app.json`](file:///c:/Users/Eniya/OneDrive/Desktop/SE/mobile-app/app.json):
```json
{
  "expo": {
    "android": {
      "package": "com.trailguard.app",
      "config": {
        "googleMaps": {
          "apiKey": "YOUR_GOOGLE_MAPS_API_KEY_HERE"
        }
      }
    }
  }
}
```
> **Security Reminder:** Never commit real private API keys into public source repositories.

---

## 🧪 Automated Test Verification

Running `npm run test` inside `mobile-app` passes all 11 test specifications:

```text
 ✓ src/tests/mobileRouting.test.ts (11 tests) 17ms
   ✓ 1. A* finds shortest path in sample graph
   ✓ 2. Dijkstra finds shortest path in sample graph
   ✓ 3. Both algorithms return identical minimum total cost
   ✓ 4. Closed segment S-07 is strictly excluded from routing
   ✓ 5. Restricted segment S-14 is strictly excluded from routing
   ✓ 6. Snapping engine snaps arbitrary nearby coordinates to closest trail node
   ✓ 7. Coordinates far outside the reserve are flagged as out-of-bounds
   ✓ 8. Arbitrary coordinate route planning executes with snapping and boundaries
   ✓ 9. Isolated destination N-18 returns no_route result
   ✓ 10. Same node selection produces validation_error
   ✓ 11. Exported GeoJSON adheres to RFC 7946 [lng, lat] coordinate order

 Test Files  1 passed (1)
      Tests  11 passed (11)
```

Running `npm run test` from the root workspace runs both test suites (24 tests total across web and mobile):
```text
 ✓ src/tests/routing.test.ts (13 tests) 25ms
 ✓ mobile-app/src/tests/mobileRouting.test.ts (11 tests) 23ms
 Test Files  2 passed (2)
      Tests  24 passed (24)
```

---

## 📋 Features Completed vs. Future Roadmap

| Feature | Status | Notes |
| :--- | :--- | :--- |
| **Native Android Interface** | ✅ Completed | Built with React Native & Expo. |
| **Real Device GPS Integration** | ✅ Completed | Integrated via `expo-location` with permission status handling. |
| **Arbitrary Map Point Selection** | ✅ Completed | Tap anywhere to place or drag Pin A and Pin B. |
| **Proximity Snapping & Boundary Check** | ✅ Completed | Snaps coordinates within 1.0 km; warns if out of bounds. |
| **A\* & Dijkstra Routing** | ✅ Completed | Graph-based search excluding closed (`S-07`) and restricted (`S-14`) trails. |
| **Place Search & Manual Coords** | ✅ Completed | Offline trail node search + OSM geocoding + Lat/Lng modal. |
| **Offline Route Storage** | ✅ Completed | Stored in `AsyncStorage` with inspect, load, and delete actions. |
| **GeoJSON & GPX Sharing** | ✅ Completed | Native Android share sheet with RFC 7946 GeoJSON and GPX 1.1 XML. |
| **Live Continuous GPS Tracking** | ⏳ Module 2 | Belongs to later modules in project roadmap. |
| **SOS Emergency Broadcasts / BLE** | ⏳ Module 3 | Scheduled for subsequent development phases. |
| **Trekking Control Centre** | ⏳ Module 4 | Remote incident monitoring workstation. |
