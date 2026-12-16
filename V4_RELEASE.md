> Version 5 maintenance release: see V5_RELEASE.md for current setup, timezone, ICE settings and limitations. Older instructions below may be superseded.

# SkillSwap v4 — Study workspace and meeting reliability

Based on the complete v3 archive. No additional npm dependencies or database migration required when upgrading from v3. Keep your existing .env outside the ZIP; do not reset your database.

## Changes
- Meeting server now removes acknowledged messages rather than retaining every signal until room reset. Sequence numbers remain monotonic; invalid cursors and third members are rejected. UUID format validated.
- Prevent concurrent chat submissions and screen picker requests; discard stale screen picker result after peer replacement. Chat sending is disabled until both participants join. Room metadata refreshes every 30 seconds before joining while visible.
- Reset meeting component state when account changes. A stale 401 cannot clear a different current token; stale profile results cannot replace current account.
- Download private notes as TXT.
- New dashboard Study planner: deadline/priority sorting, task completion, deletion, progress, 15/25/50-minute focus timer, pause/reset. Account-scoped browser storage only. Rule-based, not AI. Timer does not persist when navigating away.
- Improved planner layout, keyboard focus and long chat text wrapping.

## Run
Use existing v3 setup instructions in README.md and LIVE_SESSIONS.md. Install with `npm run install:all`, configure .env, then `npm run dev`. Open localhost:5173 and choose Study planner in dashboard.

## Verification
`node --test client/tests/*.test.js server/tests/meetingRooms.test.js` — 21 tests. Includes regression coverage of 1200 delivered signals across batches, cursor validation, member limit, priority ranking, timer and corrupted storage. Client source syntax checked via TypeScript parser (59 JS/JSX files); server JavaScript via node --check. No actual production build, browser rendering, camera/mic or SQL integration verified in this environment. Use the two-account test plan in LIVE_SESSIONS.md, including disconnect/rejoin, screen-share cancellation and long chat sessions. HTTPS and suitable STUN/TURN required for many remote networks; signaling remains single-server in-memory and does not survive restarts. Existing timezone convention remains unchanged. No new database tables. Local tasks and notes do not synchronize across devices.
