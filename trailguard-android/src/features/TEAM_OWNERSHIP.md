# Safety feature ownership

This is one application and one repository. The folders below are isolated work areas, not separate projects.

| Owner | Folder | Features |
| --- | --- | --- |
| Member 1 | `offline-navigation/` | Offline Maps, Offline Route Planning |
| Member 2 | `trek-telemetry/` | GPS Trek Tracking, Battery and Connectivity Monitoring |
| Member 3 | `emergency-network/` | SOS Emergency Alert, Emergency Contact Management |
| Member 4 | `safety-operations/` | Satellite Emergency Communication, Trekking Control Centre |

## Shared-code boundary

- Do not edit `safety-core/` while implementing a member-owned feature unless the team agrees on the shared contract first.
- Do not move or duplicate the working BLE and safety check-in services. Their catalogue entries remain in `safety-core/activeSafetyFeatures.ts`.
- Expose a feature's public API from its folder's `index.ts`.
- Add tests beside the feature or under `src/tests/` before changing its status to `Active`.
- Integrate finished branches one at a time and run `npm run typecheck`, `npm run lint -- --quiet`, and `npm test -- --run` after every merge.
