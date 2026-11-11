# Rebuild Guide

This guide describes a clean, production-oriented reconstruction rather than copying current weaknesses.

## 1. Establish repository boundaries

Choose separate repositories or npm workspaces: `trailguard-web`, `trailguard-mobile`, `trailguard-core`, `trailguard-data`, `cube-mobile`, `cube-api`. Define ownership, versioning, release, and supported Node/Expo versions.

## 2. Build the shared TrailGuard core

1. Define typed node, edge, route, objective, and failure contracts.
2. Implement/test Haversine, a stable min-heap, adjacency graph, Dijkstra, A*, and reconstruction.
3. Enforce non-negative finite costs and excluded-edge rules.
4. Add segment projection and graph splitting with same-edge cases.
5. Property-test A* against Dijkstra and route contiguity.
6. Publish the pure TypeScript core for web/native consumers.

## 3. Build geodata adapters

Create versioned import pipelines for OSM and DEM with source URLs/licenses, timestamps, bounds, hashes, topology validation, and deterministic output. Add a spatial index. Separate worldwide remote road routing from local trail/terrain routing and label coverage.

## 4. Build clients

The web shell adds Leaflet planning, result details, save/export, errors, and responsive/accessibility support. The Expo shell adds native maps, permission-aware foreground GPS, search, segment-snapped planning, secure settings/storage, and navigation. Use a standard navigation library and align on one supported Expo SDK.

## 5. Build reliable navigation/offline behavior

Introduce GPS filtering/map matching, background-location design only with explicit consent, route recalculation, deterministic instruction generation, downloaded map/data regions with license-compliant storage, version checks, quotas, and deletion. Never market prototype SOS/offline UI as operational hardware/service integration.

## 6. Build the Cube domain correctly

Define a legal cubie representation, notation parser, move engine, reachability validator, and verified solver (or integrate a well-maintained solver behind an adapter). Test known cases and `state → solution → solved`. Keep timer/tutorial/challenge features independent of solver implementation.

## 7. Build the API

Use versioned routes, request/response schemas, service/repository layers, versioned migrations, transactional ownership checks, pagination, OpenAPI, structured errors, logs/metrics/traces, and readiness/liveness endpoints. Integration-test with an ephemeral real database.

## 8. Secure it

Require managed secrets, strong password hashing policy, verified email/reset flow with expiring hashed tokens, restricted CORS, TLS, security headers, rate limits, audit logs, least-privilege DB accounts, token expiry/revocation strategy, privacy/export/delete functions, and dependency/secret scanning.

## 9. Delivery pipeline

For every package: clean lockfile install → lint/type check → unit/integration/E2E → build → SBOM/security scan → signed artifact. Promote immutable artifacts through staging, run migrations and smoke tests, observe, and support rollback.

## 10. Definition of done

- All declared features have a real implementation or explicit planned label.
- All external services have error/timeout/privacy/attribution behavior.
- Algorithms have correctness properties and performance budgets.
- Fresh-machine builds are repeatable.
- Store/web/API releases are monitored, recoverable, and documented.
- Security P0 findings in this analysis are closed and independently reviewed.
