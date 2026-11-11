# Frontend and UI

## Root TrailGuard web

```text
App
├── Header → DatasetInfoModal
├── RoutePlanningPanel
├── TrekkingMap
├── RouteSummary
└── SavedRoutesModal
```

The planner selects source, destination, algorithm, and preference; the map visualizes the synthetic network and result; the summary exposes distance/cost/path/export/save. Desktop and responsive Tailwind layouts share one state owner (`App`). Leaflet supplies pan/zoom/tile/network interactions.

## TrailGuard Mobile

`App` wraps theme state and switches among Home, Map, Trail Network, Offline Maps, Safety Centre, Saved Routes, and Settings. The Map screen combines search, source/destination and ordered-waypoint selection, configurable strict access distance, current-location permission state, explicit camera controls, and a route details sheet. Native map markers/polylines are derived from the calculated route.

The home/safety widgets are visually polished status surfaces, but some are plans, simulations, or readiness indicators rather than complete BLE, satellite SOS, live battery mesh, or production offline-map subsystems. `FeatureStatusBadge` and wording should remain explicit about this distinction.

## Advanced TrailGuard

The map screen is the application hub: search → endpoints → transport mode → routing → alternatives → terrain cards → optional navigation HUD. Platform-specific renderer files separate native map APIs from Leaflet-in-WebView. Buttons and cards are wired to state/service calls, while live behavior depends on location permission, connectivity, service availability, and whether a coordinate lies in the terrain study area.

## Cube Solver client

```text
App state router
├── Splash/Auth screens
└── Authenticated shell
    ├── Navbar
    ├── Dashboard / Cube Solve / Timer
    ├── Learn / Statistics / Challenges
    └── Profile / Notifications / Admin
```

The cube view runs Three.js inside a WebView and receives move/reset messages. Contexts synchronize cube controls and authentication. Admin visibility is role-dependent in the UI and independently protected by backend middleware.

## Accessibility and UX findings

- Status, error, and loading states exist across primary flows, but automated accessibility auditing is absent.
- Map color alone should not be the only carrier of trail status/difficulty; labels/legends are important.
- Touch targets and contrast need device testing in both themes.
- Route calculations should always show the actual snapped endpoints and selected objective to prevent false precision.
- Remote failures should preserve user input and present retry guidance.
- The custom state router in the Cube client lacks deep links, native back-stack semantics, and route-level analytics available from a navigation library.

## Responsive/platform behavior

The web app uses CSS/Tailwind breakpoints. Expo clients use React Native layouts and platform modules. WebView-based rendering adds a message boundary and may differ from native performance/accessibility. iOS Expo Go must match the project's Expo SDK; `mobile-app` is currently the SDK 58 package intended for the latest QR workflow.
