# APIs and Integrations

## Cube Solver REST API

Routes are mounted both at `/api` and `/`; clients should consistently use `/api`. `GET /health` and `GET /api/health` report service/database mode.

| Method and path | Authentication | Purpose |
|---|---|---|
| `POST /auth/register` | Public | Create account and return JWT/user |
| `POST /auth/login` | Public | Verify password and return JWT/user |
| `POST /auth/forgot-password` | Public | Generate demo reset instructions/token |
| `GET /user/profile` | Bearer | Profile and solve summary |
| `POST /cube/solve` | Public | Invert supplied scramble or return educational state sequence |
| `POST /cube/validate` | Public | Basic cube-state validation |
| `GET /cube/scramble` | Public | Random scramble |
| `POST /cube/save` | Bearer | Save cube state |
| `GET /cube/saved` | Bearer | List owned cube states |
| `POST /solve/save` | Bearer | Save timed solve |
| `GET /solve/history` | Bearer | List owned solve history |
| `DELETE /solve/:id` | Bearer | Delete owned solve |
| `GET /stats` | Bearer | Personal aggregate/rolling statistics |
| `GET /challenges` | Bearer | Active challenges and participation state |
| `POST /challenges/:id/submit` | Bearer | Submit challenge result |
| `GET /challenges/:id/leaderboard` | Bearer | Ranked submissions |
| `GET /tutorials[/:slug]` | Public | Tutorial list/detail |
| `GET /notifications` | Bearer | Owned notifications |
| `PUT /notifications/:id/read` | Bearer | Mark owned notification read |
| `GET /admin/reports` | Admin bearer | Aggregate reports |
| `GET /admin/users` | Admin bearer | User listing |
| `POST /admin/tutorials` | Admin bearer | Create tutorial |
| `POST /admin/challenges` | Admin bearer | Create challenge |

Requests/responses are JSON. Errors generally use `{success:false,message}`. There is no version prefix, OpenAPI schema, pagination contract, or rate limiting.

## Mapping and geocoding

- OpenStreetMap tile servers provide Leaflet base maps; attribution must remain visible and production tile-use policy must be respected.
- Nominatim/Photon supply search/reverse-geocoding depending on package. Public endpoints impose identification/rate policies and are not an SLA-backed production backend.
- OSRM supplies route geometry and alternatives for the advanced prototype. Responses are converted into internal route types; network/no-route/malformed results must be surfaced as errors.
- Expo Location supplies foreground device position after runtime permission.
- React Native Maps/native map provider renders mobile map geometry; WebView Leaflet is the advanced fallback/alternate renderer.

## Local integrations

- Browser `localStorage` stores root-web saved routes.
- AsyncStorage stores native saved routes/preferences.
- Expo Sharing/FileSystem opens platform share flows for route files.
- MySQL is the durable Cube API database; the fallback adapter is development-only.
- Three.js runs within the Cube client WebView and communicates through posted messages.

## Reliability/privacy boundaries

Coordinates and search text leave the device when sent to tile, geocoding, or routing services. Public services can throttle, change, or fail. The applications need timeouts, retry/backoff, caching where policy permits, explicit attribution, a privacy notice, and production-owned endpoints for dependable deployment.
