> Version 5 maintenance release: see V5_RELEASE.md for current setup, timezone, ICE settings and limitations. Older instructions below may be superseded.

# SkillSwap Live — release 3

Builds on SkillSwap Improved. No additional npm packages, database tables, or paid video API are required. All existing features remain in the source.

## Start

1. Extract into a new directory. Run `npm run install:all` from SkillSwap.
2. Copy root `.env.example` to `.env`, fill in your own SQL credentials and JWT secret. Do not replace your real existing `.env` with the sample.
3. If coming from the original project, back up SQL Server and run `npm run db:setup -- --upgrade` (procedure updates from the previous release). If already running the Improved edition, this release needs no database migration. New database: `npm run db:setup`.
4. Run `npm run dev` and open http://localhost:5173.

## Test a real meeting

- Use two separate browser profiles, log in to two distinct student accounts. The tutor must have an offering and availability. Request a session and accept it as the tutor.
- Choose a session starting within 15 minutes of the SQL Server local clock. Both accounts open **Study sessions** or **My bookings**, then **Meeting room**. Select Join video call or Audio only and grant permissions. The tutor's browser initiates WebRTC negotiation automatically; either account can enter first.
- Check two-way audio/video, mute/camera, screen sharing (video mode), text chat, leave/rejoin, notes persistence and calendar import. Test cancelled/pending bookings and a third account with the same room URL (should be denied).
- The server permits only booking participants with an active Student account, accepted booking and a window from 15 minutes before start until 30 minutes after end. A poll checks eligibility again every second (plus request latency). Completion/cancellation ends access; the client stops local media on rejection.
- Localhost is a secure browser context. Use HTTPS for other devices. Do not expose the development server directly to the internet. For other networks configure ICE servers in `client/.env.local` using `client/.env.example`. STUN helps discovery; TURN is often essential on restrictive NAT/firewalls. WebRTC traffic is encrypted in transit; chat uses the application API and should be protected by HTTPS. No video recording is implemented. Audio-only mode does not allow screen sharing; join video mode to share.
- Server signaling and chat are temporary, bounded, held in memory and cleared when the room membership changes. A single Node server is required; multi-instance hosting needs shared signaling state or a dedicated service. Restarting the server interrupts rooms. The latest tab for an account replaces its previous connection. This is one-to-one, not group conferencing. Notes are browser-local, account/booking scoped, not encrypted at rest, not synced; avoid sensitive notes on shared devices. Calendar files use floating local time, consistent with the existing single-timezone booking model. Align SQL Server and browser timezones.

## Tests performed

`npm --prefix client test` — 12 pass; `node --test server/tests/meetingRooms.test.js` — 4 pass. JSX syntax parsed using TypeScript; server JavaScript syntax checked. These are not live media or SQL integration tests. Dependency installation, Vite production build, real browser behavior and actual peer connectivity remain unverified. For a release to users, run `npm run build`, `npm run test:api` against a disposable test database, and the two-account checklist above. Configure HTTPS, rate limits at the proxy, short-lived TURN credentials, and monitoring before public deployment.

## New files

- `server/routes/meetingRoutes.js`: authenticated booking-scoped room API.
- `server/services/meetingRooms.js`: in-memory signaling, membership, chat, expiry and message limits.
- `client/src/pages/meetings/MeetingPage.jsx`: WebRTC call, controls, chat, local notes.
- `client/src/pages/meetings/SessionHubPage.jsx`: upcoming sessions, next session countdown, summary counts.
- `client/src/components/SessionActions.jsx`: meeting access and calendar export.
- `client/src/utils/sessionTools.js`: appointment filtering and calendar generation.
