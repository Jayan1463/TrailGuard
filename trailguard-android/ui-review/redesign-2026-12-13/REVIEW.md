# TrailGuard device review — 13 December 2026

Device: connected iPhone 15 Pro, 393 × 852 points. Existing app, no data cleared. Baselines captured through ios-device-mcp; runner signing now works. No commits or pushes authorized.

## Issue inventory

| ID | Severity | Finding and evidence | Implementation / verification |
|---|---|---|---|
| UI-01 | High | Dark Plan retains light planner/search/terrain surfaces (`before/plan-dark.jpg`, `before/terrain.jpg`). | Appearance-aware, memoized style factories across the planner and auxiliary screens; device check pending. |
| UI-02 | High | Minimize 32×32, GPS 36×36, preferences 40 high (`before/plan-tree.log`). | Minimum 44-point planner actions, 48-point preference choices; device check pending. |
| UI-03 | High | Route controls and card use fixed iPhone-specific bottom offsets. | Shared dock metrics plus device bottom inset and measured card height. |
| UI-04 | Medium | Small captions throughout terrain, route and safety panels. | Shared 12-point caption floor; native fonts retained and scaling enabled. |
| UI-05 | Medium | Route details lacks an actionable accessibility role and stable selector (`before/route-ready.txt`). | Named button with expanded state and testID. |
| UI-06 | Medium | Theme colours and elevations differ between screens. | Shared palette and interface metrics; surface/text/control roles migrated in 15 components/screens. |
| UI-07 | Medium | Profile uses a large heading and redundant brand eyebrow (`before/profile.jpg`). | Compact title and grouped settings hierarchy. |
| UI-08 | Medium | Terrain modal close control is 28×28 (`before/terrain.txt`). | 44-point close button and safe-area wrapper. |
| UI-09 | Medium | Map, search, and controls use large repeated rounding and shadows. | Smaller panel/control radii and reduced tab-bar shadow. |
| UI-10 | Medium | Saved routes baseline is empty; export/populated workflows lack baseline evidence. | Keep as unverified until representative route is available. |
| UI-11 | Medium | TrailNetwork screen exists in code but has no root navigation entry and uses sample data. | Audit as unreachable; do not add a misleading production entry. |
| UI-12 | High | Navigation and safety require real GPS/trip state; emergency actions can affect personal data/services. | No distress or message actions invoked. Navigation/safety operational states remain unverified until safe prerequisites exist. |

## Screen and state checklist

- [x] Plan baseline, expanded directions, dark appearance
- [x] Calculated terrain route baseline, multiple alternatives present
- [x] Routes empty baseline
- [x] Profile light and dark baselines
- [x] Safety inactive trip and lower feature list baselines
- [x] Terrain Tools settings and import/data sections baselines
- [ ] Updated light/dark Plan, mode/objective selection, swap
- [ ] Updated route ready/details/alternatives/elevation/terrain
- [ ] Updated Routes empty/populated/export/share
- [ ] Updated Profile and theme persistence
- [ ] Updated Safety inactive screen and feature detail dialogs
- [ ] Coordinate entry and search keyboard/results/error
- [ ] Terrain save closes; import picker cancellation
- [ ] Active Navigation HUD/rest/off-route/arrival (requires safe trip prerequisite)
- [ ] Offline map tiles/provider failures (no device connectivity setting changes)
- [ ] TrailNetwork (unreachable through root navigation)

## Verification policy

TypeScript/lint are code gates, not visual verification. Existing routing tests exercise computation; dashboardUi.test.ts contains static assumptions and is not proof of rendering. No performance improvement is claimed. Record durations from tool logs only as automation latency, not app responsiveness. Instruments/FPS, VoiceOver with a user, other physical screen sizes, real emergency delivery and background execution are not measured.
