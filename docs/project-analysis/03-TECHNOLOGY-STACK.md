# Technology Stack

## Root TrailGuard web

- TypeScript 5.7: static contracts and strict checking; used in all `src/*.ts(x)`. Alternative: JavaScript, with weaker compile-time safety.
- React 18.3 and React DOM: component/state rendering. Alternative: Vue/Svelte; migration rewrites all UI.
- Vite 6.1: development/build pipeline. Fast ESM development; production output is static assets.
- Leaflet 1.9 + React-Leaflet 4.2: browser maps and layers. Lightweight but browser-only.
- Tailwind CSS 3.4 + PostCSS/Autoprefixer: utility styling and responsive breakpoints.
- Lucide React: SVG icons.
- Vitest: unit/regression tests.
- Declared but not referenced by root source: `react-router-dom`, `recharts`, `clsx`, `tailwind-merge`. Static non-use is evidence of redundancy but not proof they are safe to remove without product review.

## TrailGuard mobile SDK 58

- Expo 58.0.23, React Native 0.88.1, React 19.3: native runtime.
- `react-native-maps` 1.29.11: MapView, marker, polyline, and URL tiles.
- `expo-location`: foreground permission/current location.
- AsyncStorage 2.2: device-local routes.
- Safe Area Context: notch/home-indicator layout.
- Expo Asset/Font/Status Bar and Metro runtime: Expo Go/native infrastructure.
- Lucide React Native and React Native SVG: icons/vector rendering.
- Vitest 2.1: pure TypeScript service tests.

## Advanced Android SDK 57

- Expo 57.0.27, React Native 0.86.3, React 19.2.3.
- React Native Maps plus WebView/Leaflet bridge for platform-specific rendering.
- GeoTIFF 3.0.5 is declared for raster research workflows; runtime uses generated JSON through `demService`.
- AsyncStorage, Expo Location, Safe Area, Lucide, SVG.
- `@expo/ngrok` is development-only tunnel support.
- Vitest 5; the macOS ARM64 Rolldown binding is pinned as an optional package dependency so package-local tests start reliably on the current machine without making it mandatory on other platforms.

## Cube API

- Node.js + TypeScript 5.5.
- Express 4.19: HTTP middleware/router.
- MySQL2 promise API: pool, prepared execution, schema initialization.
- bcryptjs: password hashing/comparison.
- jsonwebtoken: JWT signing/verification.
- dotenv: local environment loading.
- cors: cross-origin policy; currently configured permissively.
- tsx: development watch/runtime TypeScript.

## Cube client

- Expo 57.0.26, React Native 0.86.3, React 19.2.3.
- Three.js 0.186: 3D cube model embedded in generated HTML.
- React Native WebView: native host for 3D content.
- Expo Vector Icons and Status Bar.
- No persistent token library; JWT is held only in module/context memory.

## Compatibility boundaries

The two mobile TrailGuard packages use different Expo/React Native versions and cannot safely share one `node_modules`. The root uses React 18 while Expo packages use React 19. Cube client and advanced Android use SDK 57; the active mobile app uses SDK 58. Package-local commands must run from the owning directory.
