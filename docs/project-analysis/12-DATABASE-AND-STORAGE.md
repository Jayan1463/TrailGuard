# Database and Storage

## MySQL schema

`database/schema.sql` defines:

- `users`: identity, bcrypt hash, role, avatar, streak/activity, reset token, timestamps.
- `solve_history`: user-owned scramble, duration, moves, solution, cube type, timestamp.
- `saved_cubes`: named cube state/metadata owned by a user.
- `tutorials`: categorized ordered learning content and algorithms.
- `challenges`: type, scramble, targets, points, active dates/status.
- `user_challenges`: user submissions/results linked to challenges.
- `notifications`: user-owned messages/read status.
- `admin_audit_logs`: administrator action records.

Foreign keys model ownership and indexes support common email/user/date lookups. Seed data supports demonstration. Schema execution is an explicit setup step; the API does not run migrations.

## Query layer

The backend primarily uses parameter placeholders, reducing SQL-injection risk. `initializeDatabase` attempts the configured server/database, while `query` and `execute` abstract reads/mutations. Configuration names are read from environment variables.

## In-memory fallback

If MySQL is unavailable, `db.ts` serves hardcoded JavaScript fixture collections and pattern-matches known SQL strings. It is useful for demonstrations, but:

- data disappears on restart;
- behavior does not cover all SQL semantics;
- several unsupported mutations can report success without durable state;
- constraints, transactions, concurrency, and migrations are not faithfully reproduced.

Production must fail explicitly or use a real database rather than silently accepting mock persistence.

## Client-side storage

- Root web saves route JSON under a localStorage key in the current browser origin.
- Expo packages store route JSON in AsyncStorage on the device/sandbox.
- The Cube client's JWT is held in React memory in the current implementation, so it is lost on restart. This limits persistence but does not make the demo auto-login safe.
- Exported GPX/GeoJSON files leave app storage through the system share sheet and become the user's responsibility.

## Migration, backup, and retention

No migration framework, automated backup, restore test, retention policy, or data-erasure workflow is present. A production rebuild should introduce versioned migrations, least-privilege DB users, encrypted backups, restore drills, deletion/export endpoints, and documented retention for location/solve/account data.
