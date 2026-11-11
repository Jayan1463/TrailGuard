# Security and Permissions

This is a source review, not a penetration test. Secrets and credential values are intentionally not reproduced here.

## Findings

| Severity | Finding | Impact | Required remediation |
|---|---|---|---|
| Critical | Backend contains a hardcoded JWT-secret fallback | Anyone with source can forge tokens when production omits the environment value | Remove fallback, require a high-entropy secret at startup, rotate any used secret |
| Critical | Demo account credentials/hashes are embedded in fixtures/schema and client demo flow | Known credentials can become privileged access if deployed unchanged | Remove auto-login and demo accounts from production; rotate and seed only in isolated demo environments |
| High | Forgot-password endpoint returns the generated reset token for registered accounts | Account recovery token disclosure | Deliver a cryptographically random, expiring, single-use token out-of-band; never return it in production |
| High | CORS is permissive and API is mounted at two path roots | Broadens browser attack surface and policy ambiguity | Allowlist origins/methods/headers and expose one canonical API prefix |
| High | No request-rate limiting or login/reset abuse controls | Brute force and resource exhaustion | Add per-IP/account limits, cooldowns, monitoring, and generic responses |
| High | In-memory DB can acknowledge unsupported writes | False persistence and authorization/test drift | Disable fallback outside explicit demo mode and return clear unsupported errors |
| Medium | 10 MB JSON body allowance is global | Avoidable memory/DoS exposure | Apply small route-specific limits and input schemas |
| Medium | Input validation is ad hoc | Type/range/format errors may reach business logic | Add centralized schemas and strict response contracts |
| Medium | Public map/geocode/route services receive user coordinates/searches | Location privacy and third-party retention risk | Add consent/privacy disclosure, minimize requests, proxy or self-host where appropriate |
| Medium | Saved route data is unencrypted in browser/device application storage | A local compromise/backup may expose locations | Classify data, minimize retention, offer deletion, use platform secure storage for sensitive values |
| Low | Request logging is unconditional | Future changes could accidentally log sensitive metadata | Structured redacted logging with environment-specific levels |

## Existing controls

- Passwords are bcrypt-hashed and SQL values are generally parameterized.
- JWT middleware validates bearer tokens and admin middleware verifies role.
- Ownership filters are used for user-specific histories/notifications.
- Forgot-password returns a generic response for unknown addresses, reducing enumeration.
- Mobile location access requests foreground permission; no background tracking is established in the reviewed source.
- No private API keys were required by the bundled public routing/geocoding integrations.

## Required environment variables

Backend: `PORT`, `NODE_ENV`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, `JWT_EXPIRES_IN`. Cube client: `EXPO_PUBLIC_API_URL`. Values belong in local/secret-manager configuration, never committed source.

## Permission model

TrailGuard browser use needs network/map access but has no account model. Native apps request foreground location when the user invokes relevant features. The Cube API distinguishes public, authenticated-user, and administrator routes. UI hiding is not authorization; backend middleware is the enforcement boundary.

## Production checklist

Remove demo paths; validate all inputs; rotate secrets; restrict CORS; add TLS, rate limits, security headers, audit logging, dependency scanning, token revocation/refresh strategy, secure password reset, database least privilege, privacy terms, location-data deletion, and an incident response process.
