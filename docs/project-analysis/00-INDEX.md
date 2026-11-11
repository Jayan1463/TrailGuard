# Project Analysis Index

## Scope

This encyclopedia covers project-owned source, configuration, manifests, tests, schemas, datasets, scratch generators, and assets under the repository root. Dependency internals, generated `dist`, caches, `.expo`, binary raster/PDF/PPTX contents, and secret values are excluded from line-by-line treatment but their runtime purpose is documented.

## Coverage checklist

- Repository boundaries and package purposes: complete.
- Direct manifests and configuration: complete.
- Root TrailGuard web source: complete at file and exported-symbol level.
- TrailGuard SDK 58 mobile source: complete at file and exported-symbol level; routing pipeline analyzed in depth.
- Advanced Android source: complete at module level; routing, DEM, navigation, map abstraction, and tests analyzed in depth.
- Cube API routes, controllers, database adapter, schema, and solver: complete at public function/endpoint level.
- Cube Expo UI: complete at screen/component/context/service level.
- Inline React callbacks and StyleSheet properties: summarized by owning component, not enumerated as independent functions.
- Binary DEM, PDF, PPTX, PNG, and raw JSON payloads: metadata/purpose covered; binary contents not exhaustively decoded.
- Dependency internals and transitive graph: direct dependencies complete; important transitive behaviour noted, not every transitive package.
- Live external service behaviour: code paths verified; availability and real-world correctness not guaranteed.

## Reading order

Start with overview, structure, stack, architecture, and features. Use the file and function references for implementation detail. Use algorithms, data, API, storage, security, flow, testing, and performance documents for technical defense. Finish with limitations, interview preparation, rebuild order, traceability, and completeness audit.

## Evidence policy

Claims cite repository-relative files and symbols. Line numbers are included for stable configuration and major entry points where practical; symbol names are the primary anchor because edits move line numbers.
