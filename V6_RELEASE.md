# SkillSwap 6 — Learning workspace

Built on the supplied V5 maintenance ZIP. The React/Express/SQL Server architecture and existing booking, admin and WebRTC meeting features remain in place.

## New capabilities
- Flashcards: subject collections, active recall, self-rating, review queue and a deterministic spaced-repetition schedule (10 minutes to 30 days). No AI service or data transfer. Limit 500 cards per account/device.
- Personal resource library: save links to articles, videos or externally hosted PDFs, organize by subject, search title/subject/notes/link, remove entries. HTTP(S) only; no embedded credentials or file uploads. Limit 300 links.
- Quick navigation: dashboard search with Ctrl+K / Cmd+K and accessible dialog controls.
- Error recovery: render error boundary with reload/home options; recover from failed session verification without deleting a saved token on transient errors; prevent stale authentication refreshes from overriding newer state.
- Dashboard improvements: tighter sidebar spacing, keyboard focus, reduced-motion support and responsive learning cards.
- WebRTC: combine all inbound tracks in a single remote MediaStream; close stale connections when peer leaves; guard against processing stale polling responses after leave.
- Database setup: reject custom DB_DATABASE values instead of silently running hard-coded SQL scripts against SkillSwapDB; production setup requires --no-seed for a new database. --upgrade remains non-destructive. A fresh no-seed database requires provisioning the initial administrator through a trusted SQL/admin workflow; no public admin registration is added.
- Error middleware avoids writing a second response after headers have been sent.
- Correct timezone guidance in session hub.
- GitHub Actions verification workflow for unit tests and frontend build. It has not been run remotely.

## Run
1. Extract ZIP. Back up database and original project.
2. Run `npm run install:all` in project root.
3. Copy existing `.env` or configure `.env.example`. Keep secrets out of source control.
4. If upgrading V5 with procedures already applied, no new DB migration is required. For older versions use `npm run db:setup -- --upgrade`. Fresh development database: `npm run db:setup`; do not use demo credentials in production. The bundled SQL scripts require database name SkillSwapDB.
5. Run `npm run dev`, then open http://localhost:5173.
6. Run `npm run test:unit` and `npm run build`.

## Verification and limits
34 unit tests passed (26 inherited, 8 new). All frontend source JS/JSX parsed with TypeScript; backend JS checked by Node. No npm dependencies added. No new external API integration added: npm registry DNS unavailable in execution environment. Full Vite build, browser interaction, live SQL integration, security testing and real two-device calls not verified. The CI workflow provides a reproducible build check once uploaded to a GitHub repo. Existing in-memory signaling/token revocation remain single-process; meeting functionality may need HTTPS/TURN. Flashcards, resource library, study goals and notes are local to the browser/account, not synchronized, and clearing browser data removes them. External links may require separate permissions. No claim of zero bugs or production readiness.
