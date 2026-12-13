# TrailGuard interface

Mode: Operate. Impeccable colorize and polish applied to the existing native application.

## Confirmed direction

The supplied green TrailGuard logo remains unchanged. The user explicitly requested removal of green from the interface. Use soft slate, cool neutral surfaces and a muted blue action accent. Preserve the map-first composition, native system typography, terrain-aware functionality and the existing Plan / Routes / Profile navigation.

## Roles

Light: canvas #F4F5F7, surface #FFFFFF, secondary surface #ECEFF3, primary text #263240, secondary text #596574, action #4F6684, border #D8DFE8.
Dark: canvas #151B24, surface #1E2733, secondary surface #293545, primary text #EFF2F7, secondary text #B1BECE, action #B8C8DF, border #46566C. Action foreground #1C293A.
Warnings and errors keep their explicit labels and distinct warm status colours. Third-party map tiles retain their factual cartographic colours; they are not recoloured to match interface chrome.

## Composition and type

Use native system fonts. Body 15, controls 14, captions at least 12, screen headings 24. Native text scaling remains enabled. Controls use a minimum 44-point target, primary buttons 48. Interface metrics live in src/theme/ui.ts; palettes live in src/theme/expedition.ts. Keep action, selection, secondary text and surface roles consistent in light and dark modes.

Use measured route-card height and device safe-area inset for map-control clearance. Expanded route information uses one vertical scrolling region. Route alternatives intentionally scroll horizontally and expose selection through accessible button state. Advanced terrain tools retain a fixed Save footer. Avoid decorative gradients, oversized titles, redundant eyebrows, and unnecessary shadows. Native app screens follow the code-first build path with real-device screenshots.

## Verification

See ui-review/redesign-2026-12-13/REVIEW.md and screenshot evidence. Static contrast tests cover normal palette pairs; screenshots and accessibility trees cover the physical iPhone. Do not infer navigation/safety/provider correctness or frame-rate improvements from compilation or screenshots.
