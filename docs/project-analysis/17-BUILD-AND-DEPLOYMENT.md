# Build and Deployment

## Prerequisites

Use a current Node.js LTS/npm, Git, and network access for package installation/maps. Native development additionally needs Expo Go or platform SDK tooling. Cube API durability needs MySQL and a database/user created with least privilege.

## Root web

```bash
npm install
npm run dev
npm test
npm run build
npm run preview
```

Vite serves development at port 5173 by default. Deploy `dist/` to a static host. Configure SPA fallback if additional client routes are introduced. Preserve OpenStreetMap attribution and apply production CSP/security headers at the host.

## TrailGuard Mobile (SDK 58)

```bash
cd mobile-app
npm install
npm start -- --tunnel --clear
```

Scan the QR with the latest compatible Expo Go on iPhone/Android. LAN mode is faster when computer and phone share a reachable network; tunnel mode handles restrictive networks. For store binaries, configure EAS credentials/profiles and produce reviewed iOS/Android builds; no release pipeline is currently committed.

## Advanced TrailGuard (SDK 58)

```bash
cd trailguard-android
npm install
npx expo start --clear
# or, on a restrictive network:
npx expo start --tunnel --clear
```

The package now targets Expo SDK 58 and is compatible with the SDK 58 iOS Expo Go shown in the original incompatibility screenshot. Keep the terminal open while the phone is connected. The package-local test toolchain includes the explicit macOS ARM64 Rolldown binding.

## Cube API

```bash
cd backend
npm install
cp .env.example .env
npm run build
npm start
```

Populate the documented environment names, execute `database/schema.sql` against MySQL, and never deploy the demo secret/credentials/fallback database. Put the service behind TLS/reverse proxy, restrict CORS, and add health/readiness separation.

## Cube client

```bash
cd frontend
npm install
cp .env.example .env
npm start
```

Set `EXPO_PUBLIC_API_URL` to an address reachable from the device. `localhost` on a physical phone points to the phone, not the development computer. The hardcoded LAN fallback is developer-specific and must not be a release configuration.

## CI/CD recommendation

Install each package from its lockfile; type-check; run deterministic suites; build web/API; scan dependencies/secrets; publish artifacts only from protected branches; inject secrets from the deployment platform; run DB migrations before traffic; smoke-test health and core flows; retain rollback artifacts. No complete CI/CD or infrastructure-as-code setup currently exists.
