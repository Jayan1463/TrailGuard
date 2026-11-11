# Interview Questions and Answers

## One-minute project explanation

“This workspace contains two product families. TrailGuard demonstrates graph-based route planning across a web app, an Expo SDK 58 mobile app with accurate segment snapping, and a larger terrain/navigation prototype using OSM, OSRM, and DEM data. The second product is a Rubik's Cube learning/timer platform with an Expo client and Express/MySQL API. I verified routing with A* and Dijkstra tests, documented where features are simulated or externally dependent, and identified production blockers such as demo credentials, secret fallbacks, an incomplete general cube solver, and missing backend integration tests.”

## Technical questions

### Why use both A* and Dijkstra?

Dijkstra is a heuristic-free optimal baseline. A* can visit fewer nodes when its heuristic is admissible. Comparing their result costs is also a strong correctness test.

### How did you prevent A* from returning the wrong route?

The heuristic must use the same cost units and never exceed the cheapest possible remaining cost. The mobile implementation scales geographic distance using the graph's minimum cost-per-distance relationship. Tests compare A* with Dijkstra.

### Why is nearest-node snapping insufficient?

A user can stand halfway along a long edge. Nearest-node snapping visually jumps the endpoint and charges the full edge. Projection onto the segment plus temporary split edges preserves the actual position and proportional cost.

### What is the route cost versus distance?

Distance is physical length. Cost is the optimization objective after difficulty, safety, surface, slope, or mode factors. The cheapest route can intentionally be longer.

### How does terrain routing work?

Candidate trail edges are combined with DEM elevation samples. Slope and edge metadata modify traversal cost, forbidden mode combinations are removed, and the result reports both physical and weighted metrics. Coverage limits must be explicit.

### What are the complexity bounds?

Graph search is `O((V+E) log V)` with adjacency lists and a binary heap; storage is `O(V+E)`. Current snapping is `O(E)` and should use a spatial index for large graphs.

### Is the Cube solver complete?

No. It correctly inverts a known scramble. Arbitrary facelets receive basic count/center validation and a placeholder sequence. A production claim needs legal-state validation plus a real algorithm such as Kociemba's two-phase solver.

### How is authentication enforced?

The Express middleware verifies a bearer JWT and attaches identity; admin routes also require the admin role. Ownership filters apply that identity to user records. The current hardcoded secret fallback and demo credentials must be removed.

### Why is the mock database risky?

It pattern-matches SQL and can acknowledge operations without relational/durable behavior. It is acceptable only as explicitly labeled demo data, never as transparent production failover.

### What would you test next?

API/auth integration tests against disposable MySQL, route property tests, native/browser E2E, remote-adapter fixtures, accessibility, migration/restore tests, and real GPS/terrain accuracy measurements.

## Architecture questions

### Why keep three TrailGuard apps?

They currently express different scope levels: teaching web, polished local mobile, and research terrain/navigation. Long term I would share a routing core and converge SDKs, retaining separate shells only where product goals truly differ.

### How would you scale nationwide routing?

Tile/vectorize the graph and DEM, add spatial indexes, precompute hierarchy/landmarks or use a routing engine, move heavy calculations off the UI thread, cache safely, and benchmark p95 behavior.

### What would production deployment require?

Owned/contracted map services, privacy controls, secure secrets/password reset, database migrations/backups, rate limiting, observability, CI/CD, store builds, and strong disclaimers because trekking/navigation can affect safety.

## Suggested demonstration order

1. Show the repository boundary and architecture diagram.
2. Plan the same Silverpine route with A* and Dijkstra.
3. Move a mobile endpoint to the middle of an edge and show correct snapping/cost.
4. Show advanced terrain profile and explain coverage/external-service limits.
5. Run the 117-test suite and production build.
6. Demonstrate Cube login/timer/tutorials, then honestly distinguish scramble inversion from general solving.
7. Close with the P0–P3 roadmap and security fixes.
