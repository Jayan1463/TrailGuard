# 🛡️ TRAILGUARD — Module 1: Shortest Suitable Trekking Path Planning

> **TRAILGUARD: An Intelligent Offline-Capable Trekking Safety and Route Intelligence System**  
> **Module 1 Scope:** Shortest Suitable Trekking Path Planning via Graph-Based Algorithms (A* and Dijkstra).

---

## 📌 Executive Summary

**TRAILGUARD** is an offline-ready trekking safety and route-planning system. For this phase, **Module 1** delivers a complete, production-quality, graph-based route-planning web application.

Rather than calculating a straight line between two points or substituting ordinary highway navigation, TRAILGUARD builds a topological network from connected, approved wilderness trekking trails. It computes the **shortest suitable path** across real trail geometry, enforces critical safety restrictions (automatically bypassing closed and hazardous segments), renders the route on an interactive Leaflet map, provides route telemetry (distance, waypoints, estimated walking time), and allows routes to be persisted locally and exported to industry-standard **GeoJSON (RFC 7946)** and **GPX 1.1** formats.

---

## 🛠️ Technology Stack

- **Framework:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS (Dark forest green, slate/navy, and light gray GIS aesthetic)
- **Interactive Map:** Leaflet 1.9 + React-Leaflet 4.2 with OpenStreetMap tiles & custom SVG DivIcons
- **Algorithms:** Modular TypeScript implementations of **A\*** (with admissible Haversine heuristic) and **Dijkstra** (uniform-cost reference search) using an $O(\log N)$ Binary Min-Heap Priority Queue
- **Export Formats:** RFC 7946 GeoJSON (`[longitude, latitude]` coordinate order) and GPX 1.1 XML
- **Persistence:** Browser `localStorage` with error handling and validation
- **Testing:** Automated test suite with **Vitest** (13 comprehensive tests covering all edge cases)

---

## 🚀 Setup & Execution

### Prerequisites
- Node.js (v18+ recommended, tested on v24)
- npm (v9+)

### Installation
```bash
# 1. Install all dependencies
npm install

# 2. Run the automated test suite
npm run test

# 3. Start the local development server
npm run dev

# 4. Create an optimized production build
npm run build

# 5. Preview the production build locally
npm run preview
```

The application runs locally at `http://localhost:5173`.

---

## 🗺️ Demonstration Dataset Format

The demonstration trail network model is defined in [`src/data/sampleTrailData.ts`](file:///c:/Users/Eniya/OneDrive/Desktop/SE/src/data/sampleTrailData.ts). It represents the **"Silverpine Alpine Reserve"**, a high-altitude wilderness reserve with 18 nodes and 24 curved trail segments.

### Node Data Structure (`TrailNode`)
```typescript
interface TrailNode {
  id: string;              // Unique node identifier, e.g., 'N-01'
  name: string;            // Display name, e.g., 'Pine Valley Trailhead'
  lat: number;             // WGS84 Latitude
  lng: number;             // WGS84 Longitude
  type: TrailNodeType;     // 'trailhead' | 'junction' | 'viewpoint' | 'campsite' | 'shelter' | 'destination'
  elevationMeters?: number;// Alpine elevation in meters
  description?: string;    // Geographic description and amenities
}
```

### Segment Data Structure (`TrailSegment`)
```typescript
interface TrailSegment {
  id: string;              // Unique segment identifier, e.g., 'S-01'
  name: string;            // Trail name, e.g., 'Pine Valley Approach'
  startNodeId: string;     // Outbound junction node ID
  endNodeId: string;       // Inbound junction node ID
  distanceMeters: number;  // True physical walking distance in meters
  status: TrailStatus;     // 'open' | 'closed' | 'restricted'
  statusReason?: string;   // Reason for closure (e.g. rockfall, flood, avalanche)
  difficulty: TrailDifficulty; // 'easy' | 'moderate' | 'challenging' | 'alpine'
  bidirectional: boolean;  // Travel permitted in both directions
  coordinates: [number, number][]; // Ordered [lat, lng] vertices along curved trail bends
}
```

### Topology Characteristics
- **Total Nodes:** 18 (3 Trailheads, 7 Junctions, 3 Campsites, 2 Shelters, 2 Viewpoints, 1 Summit Destination).
- **Total Segments:** 24 connected trail segments.
- **Closed Segments:**
  - `S-07`: *Old Couloir Shortcut* (Closed: Active rockfall danger).
  - `S-22`: *Glacier Chasm Footbridge* (Closed: Suspension bridge washed out).
  - `S-23`: *Echo Ridge Canyon Path* (Closed: Catastrophic landslide).
- **Restricted Segments:**
  - `S-14`: *Glacier Direct Couloir* (Restricted: Serac collapse & snow cornice avalanche hazard).
- **Unreachable Sector:** Nodes `N-17` (*Blackwood Chasm Outpost*) and `N-18` (*Sentinel Crag Observation Point*) are completely isolated from the western park network because all incoming access trails (`S-22` and `S-23`) are closed.

> **Demonstration Notice:** The dataset is synthetic demonstration data created for algorithm verification. It is not intended for real-world physical navigation without official alpine survey validation.

---

## 🧠 Algorithm Design

### 1. A* Shortest-Path Algorithm (`src/services/routing/astar.ts`)
- **Cost Metric:** Accumulated trail segment distance in meters $g(n)$.
- **Admissible Heuristic:** Great-circle geographic distance $h(n)$ computed using the **Haversine formula**:
  $$a = \sin^2\left(\frac{\Delta \phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta \lambda}{2}\right)$$
  $$c = 2 \cdot \operatorname{atan2}\left(\sqrt{a}, \sqrt{1-a}\right), \quad d = R \cdot c$$
- **Proof of Admissibility:** The great-circle distance on the Earth's sphere is the shortest possible path between any two geographic coordinates. Because physical mountain trails curve around ridges, contour valleys, and avoid cliffs, physical trail distances are always greater than or equal to the straight-line Haversine distance:
  $$h(n) \le d_{\text{trail}}(n, \text{dest})$$
  Therefore, $h(n)$ **never overestimates** true remaining distance, guaranteeing that A* finds the mathematically optimal shortest suitable path.
- **Priority Queue:** Backed by an efficient binary Min-Heap (`PriorityQueue<T>`), achieving $O(\log N)$ extraction of the lowest $f(n) = g(n) + h(n)$.

### 2. Dijkstra's Algorithm (`src/services/routing/dijkstra.ts`)
- Implemented independently as a uniform-cost baseline search ($h(n) = 0$).
- Uses the identical graph structure, edge weights, and safety constraints.
- Used both in the UI and in automated tests as a reference implementation to verify A* optimality. Across all test pairs, both algorithms return identical minimum total cost.

### 3. Route Reconstruction & Geometry Stitching (`src/services/routing/routeReconstruction.ts`)
- Traverses parent pointers from destination to origin.
- Reverses intermediate trail segment coordinates when a segment is traversed in the reverse direction (`endNodeId → startNodeId`), producing a **directionally seamless polyline**.
- Deduplicates adjacent junction coordinates to prevent zero-length rendering artifacts in Leaflet.

---

## 🔒 Route Suitability & Safety Rules

1. **Safety Exclusions:** Closed (`status === 'closed'`) and restricted (`status === 'restricted'`) trail segments are filtered out during graph initialization. The search algorithms cannot traverse these edges under any condition.
2. **Deterministic Fallback:** When a destination cannot be reached (e.g. isolated node `N-18`), the algorithm reports a clear `no_route` status explaining that no safe, open trail path exists, rather than fabricating a straight line.
3. **Identical Node Validation:** Prevents selecting the same node for both start and destination, displaying a helpful validation alert.
4. **Curved Geometry Integrity:** Route geometry strictly follows the actual polyline coordinates stored in the trail dataset rather than interpolating straight lines between trail junctions.

---

## ⏱️ Trekking Duration Calculation

Estimated trekking duration is computed using a documented, configurable base walking speed model:
$$\text{Duration (minutes)} = \frac{\text{Total Distance (km)}}{\text{Base Speed (km/h)}} \times 60$$

- **Pace options in UI:**
  - Leisurely pace: $3.0\text{ km/h}$
  - Moderate standard pace: $4.0\text{ km/h}$ (Default)
  - Brisk pace: $5.0\text{ km/h}$
- The UI explicitly highlights this duration as an **estimate, not a guarantee**, noting that alpine elevation gain, pack weight, technical trail conditions, and mountain weather will affect physical travel times.

---

## 💾 Route Saving & Standards-Compliant Export

### Local Storage Persistence (`src/services/storage/savedRoutesStorage.ts`)
- Planned routes are saved to browser `localStorage` under `trailguard_saved_routes_v1`.
- Saved data includes route ID, user-defined or generated name, start/dest nodes, distance (km and m), estimated time, algorithm used, creation timestamp, and coordinate array.
- The **Saved Routes** modal enables users to inspect past routes, reload them directly onto the interactive map, export them, or delete them.

### GeoJSON Export (`src/services/export/routeExport.ts`)
- Conforms strictly to **RFC 7946 GeoJSON**.
- Formats coordinates in the mandatory `[longitude, latitude]` order.
- Generates a `FeatureCollection` containing:
  1. `LineString` feature for the continuous trail geometry with route metadata.
  2. `Point` feature for the Start node.
  3. `Point` feature for the Destination node.
  4. `Point` features for all intermediate waypoints.

### GPX Export
- Conforms to **GPX 1.1 XML Schema**.
- Generates `<wpt lat="..." lon="...">` elements for waypoints and `<trk><trkseg><trkpt lat="..." lon="...">` elements for each coordinate along the path.

---

## 🧪 Automated Testing

Automated testing is configured using **Vitest** in [`src/tests/routing.test.ts`](file:///c:/Users/Eniya/OneDrive/Desktop/SE/src/tests/routing.test.ts). Run all tests with:

```bash
npm run test
```

### Verified Acceptance Criteria (13 / 13 Passing)
1. **A\* Shortest Path:** Finds shortest path in a multi-branch graph.
2. **Dijkstra Shortest Path:** Finds shortest path in the same graph.
3. **Optimal Cost Equivalence:** Both algorithms return identical minimum total distance.
4. **Closed Trail Exclusion:** Bypasses closed segment `S-07` via Lower Falls Rest Camp.
5. **Restricted Trail Exclusion:** Bypasses restricted segment `S-14` via Timberline Pass and North Saddle.
6. **Disconnected Destination:** Confirms unreachable node `N-18` outputs `no_route` status.
7. **Identical Nodes:** Validates error handling when `start === destination`.
8. **Endpoint Matching:** Route begins and terminates precisely at the chosen nodes.
9. **Segment Connectivity:** Verifies that consecutive steps share connected junction nodes.
10. **Distance Consistency:** Total distance equals the exact sum of edge distances.
11. **Heuristic Admissibility:** Proves that Haversine straight-line distance is $\le$ trail distance across every segment in the network.
12. **GeoJSON RFC 7946:** Verifies that exported coordinates are valid and in `[lng, lat]` order.
13. **Multi-Pair Validation:** Cross-checks A\* and Dijkstra across 9 diverse start-destination pairs to ensure 100% cost agreement.

---

## ⚠️ Known Limitations & Out-of-Scope Items

In accordance with project specifications:
- **Module Scope:** Only Module 1 (Shortest Suitable Trekking Path Planning) is implemented in this phase.
- **Future Modules:** Live GPS tracking, SOS emergency alerts, BLE mesh communication, satellite telemetry, battery optimization, user authentication, and the Trekking Control Centre belong to subsequent project modules.
- **Offline Map Display:** The graph data and routing engine run 100% client-side and offline. Displaying online raster map tiles requires internet access unless pre-cached map tile packages (e.g., MBTiles) are integrated in a native mobile wrapper. If tiles fail to load, vector trail paths and routing remain completely functional.

---

## 👥 Authors & License

- **Project:** TRAILGUARD Route Intelligence
- **Module:** Module 1 — Shortest Suitable Trekking Path Planning
- **License:** MIT
# TailGuard
