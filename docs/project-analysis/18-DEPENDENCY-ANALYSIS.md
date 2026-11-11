# Dependency Analysis

## Major runtime dependencies

- Root web: React 18, Vite, TypeScript, Leaflet/React-Leaflet, Tailwind, Lucide icons.
- TrailGuard Mobile SDK 58: Expo/React Native, React Native Maps, Expo Location/FileSystem/Sharing, AsyncStorage, gesture/safe-area helpers.
- Advanced TrailGuard SDK 57: the Expo/native stack plus WebView and mapping/routing/terrain support in source.
- Cube API: Express, CORS, MySQL2, bcryptjs, jsonwebtoken, dotenv, TypeScript tooling.
- Cube client SDK 57: Expo/React Native, Axios, WebView, Three.js-based rendering and UI helpers.
- Testing: Vitest and TypeScript checks; package versions are locked in each `package-lock.json`.

Exact resolved versions should be obtained from the owning lockfile (`npm ls`/SBOM) rather than copied into prose, because this workspace has independent dependency trees.

## Risks

- Three Expo trees use two SDK generations, creating Expo Go and native-module compatibility problems.
- Multiple copies of React Native/tooling increase install size and make root commands misleading.
- Public map/geocoder/router services are operational dependencies without owned SLAs.
- Native packages can require architecture-specific optional binaries; the advanced package now pins the matching macOS ARM64 Rolldown binding after its prior missing-binding failure.
- A WebView-hosted Three.js/map stack adds a second runtime and message bridge.
- Dependencies and lockfiles are present, but no automated vulnerability/SBOM/update policy is committed.

## Potentially removable or questionable items

Audit imports with a tool such as `depcheck` plus manual review before removal. The repository contains planned widgets, scratch scripts, multiple map implementations, and package-local tooling that may make a dependency appear unused in the primary runtime while still serving tests/experiments. No package was removed during this documentation task.

## Update strategy

Treat each package independently: select a supported Expo/React baseline, run the official Expo dependency alignment command for Expo packages, update one ecosystem layer at a time, regenerate the lockfile, run type/tests/build, then exercise real devices. Consolidating SDK versions is preferable to maintaining incompatible Expo Go targets.

## Supply-chain controls

Use lockfile-clean installs in CI, Dependabot/Renovate, `npm audit` with human triage, license/SBOM generation, provenance for release artifacts, secret scanning, and minimal dependency permissions. Pin external API contracts behind adapters and fixtures.
