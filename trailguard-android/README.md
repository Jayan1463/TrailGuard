# TRAILGUARD — Mobile Location, Route Planning and Navigation App

> **Repair status (11 November 2026):** weighted terrain A* now uses a proved per-request lower-bound heuristic and agrees with Dijkstra in regression tests; unavailable/directed edges are honored; reverse geometry and gain/loss are direction-correct; terrain cost requires complete DEM samples; and off-route warnings require accuracy-aware consecutive observations. Package-local tests pass 87/87. This remains a geographically bounded research prototype—not certified navigation. See [`../docs/REPAIR_AUDIT.md`](../docs/REPAIR_AUDIT.md), [`../docs/TERRAIN_COST_MODEL.md`](../docs/TERRAIN_COST_MODEL.md), and [`../docs/REMAINING_LIMITATIONS.md`](../docs/REMAINING_LIMITATIONS.md).

**TRAILGUARD** is a genuine Android mobile application built with React Native, Expo, and TypeScript. It provides accurate physical GPS device location detection, worldwide source and destination selection, real road and pedestrian route calculation via the Open Source Routing Machine (OSRM), a Google Maps-like active navigation HUD, and an informational roadmap showcase of 10 upcoming safety features explicitly labeled **“Will be implemented later.”**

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

## 💻 Exact PowerShell Commands

Navigate to the project directory:

```powershell
cd trailguard-android
```

### 1. Install Dependencies
```powershell
npm install
```

### 2. Run Test Suite (Vitest)
```powershell
npm test
```
*Executes 41 automated tests covering routing formatters, instruction generators, OSRM responses, error handlers, navigation step progression, off-route detection, and safety feature specification.*

### 3. Verify TypeScript Compilation
```powershell
npx tsc --noEmit
```

### 4. Launch on Android
```powershell
npx expo start --android
```
Or start interactive Expo bundler:
```powershell
npx expo start
```

---

## 📲 Testing on a Physical Android Phone

1. Install **Expo Go** from Google Play Store on your Android phone.
2. Connect your phone to the same Wi-Fi network as your computer (or connect via USB with USB debugging enabled).
3. In PowerShell, run:
   ```powershell
   npx expo start
   ```
4. Open the camera or Expo Go on your Android phone and scan the displayed QR code.
5. Grant Location Permission when prompted.
6. Verify your real device GPS position appears with the blue pulsing marker and actual latitude/longitude in the header.
7. Test selecting endpoints anywhere in the world and calculating genuine routes.
8. Press **Start Navigation** to experience live Google Maps-like turn guidance.
