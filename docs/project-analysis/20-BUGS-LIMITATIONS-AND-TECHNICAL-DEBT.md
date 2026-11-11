# Bugs, Limitations, and Technical Debt

## Confirmed defects or misleading behavior

1. **Arbitrary cube states are not genuinely solved.** Basic validation is followed by a fixed educational sequence. Severity: high for product correctness. Implement a real solver (two-phase/Kociemba or verified service) and reachability validation.
2. **Production can silently use a known JWT fallback.** Severity: critical. Fail startup without a secret outside explicit test mode.
3. **Forgot-password returns a reset token.** Severity: high. Replace with expiring cryptographic tokens delivered out-of-band.
4. **Mock DB can report success for unsupported persistence.** Severity: high for data integrity. Disable outside demo and implement explicit repositories.
5. **Resolved: advanced package-local tests previously failed to start.** The matching macOS ARM64 Rolldown binding is now explicit and 87 tests pass; clean-install multi-architecture CI remains needed.
6. **Cube client has a developer-specific fallback API host and automatic demo session.** Severity: high if released. Require environment configuration and real authentication.

## Product limitations

- Silverpine is synthetic; route results cannot guide real-world trekking.
- Advanced DEM/trail coverage is geographically bounded and public OSRM is primarily road-oriented.
- GPS navigation uses simple thresholds and foreground updates, with no map matching filter/background service.
- Offline map widgets/screens do not constitute a complete licensed tile-download/offline-routing system.
- BLE, satellite SOS, mesh/battery/check-in capabilities include planned/simulated UI rather than end-to-end hardware/services.
- Saved data has no synchronization, encryption policy, schema migration, or account portability.
- No guarantee is provided for emergency or life-safety use.

## Maintainability debt

- Three duplicated TrailGuard codebases and two Expo SDK generations.
- No shared graph/routing package despite copied concepts.
- Large screen/components own orchestration and presentation together.
- Scratch data pipelines are not a reproducible, versioned build with provenance hashes.
- Backend controllers combine validation, domain logic, and persistence.
- No OpenAPI contract, schema validator, migration framework, CI, or release automation.
- Root commands discover cross-package tests in surprising ways while packages retain independent dependencies.

## Prioritized roadmap

### P0 — before any public deployment

Remove/rotate hardcoded secrets and credentials, disable demo auto-login/fallback DB, secure password reset, restrict CORS, add rate limits/TLS/input schemas, and clearly label non-production safety/cube functionality.

### P1 — correctness and reliability

Implement a real cube solver or rename the feature; unify/test route cost semantics; add API/database integration tests; handle timeouts/cancellation; repair standalone advanced tests; add monitoring and explicit service fallbacks.

### P2 — architecture

Split products or formalize workspaces; extract a shared TrailGuard core; introduce repositories/migrations/OpenAPI; consolidate Expo SDKs; spatially index networks and tile large datasets.

### P3 — experience and operations

Accessibility/visual/E2E tests, production offline maps, account sync, deep links/native navigation, benchmark budgets, CI/CD, privacy/export/delete workflows, and reproducible geodata builds.
