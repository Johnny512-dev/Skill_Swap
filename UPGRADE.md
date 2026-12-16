> Version 5 maintenance release: see V5_RELEASE.md for current setup, timezone, ICE settings and limitations. Older instructions below may be superseded.

# SkillSwap — refined edition

This is a reconstruction and targeted upgrade of the supplied text export. The React/Vite frontend, Express API and Microsoft SQL Server architecture are retained.

## Installation

1. Install Node.js and Microsoft SQL Server. Follow the original README for authentication and SQL configuration.
2. Copy `.env.example` to `.env` and enter your own database settings and a new strong JWT secret. The original `.env` is intentionally not included.
3. From the project root, run `npm run install:all`.
4. **Existing database:** back it up, then run `npm run db:setup -- --upgrade` to update only stored procedures. This is required for Smart Match and the scheduling fixes. Do not run the reset option on valuable data.
5. **New database:** run `npm run db:setup`. Setup refuses to recreate an existing SkillSwapDB unless `--reset` is explicitly supplied. The original schema is destructive when rerun.
6. Run `npm run dev`, then open http://localhost:5173.
7. Run `npm --prefix client test` and `npm run build`. With SQL Server running and a suitable test database, run the API integration tests using the original README's instructions.

## Changes
- Smart Match is the default tutor ordering: published weekly availability adds 2 points and ratings use a weighted prior of 3.5 stars across five virtual reviews. The ranking occurs in SQL before pagination. This is explainable rule-based matching, not an LLM or a guarantee of tutor quality or real-time availability.
- Quick filter for the current weekday, personal saved-tutor shortlist (browser-local), and suggested booking agenda prompts.
- Search request sequencing prevents stale responses; error/retry states distinguish failed requests from an empty result. Search query validation and stable SQL ordering added.
- Booking date input uses the local calendar date. Invalid or past intervals are removed, duplicate slots are deduplicated, stale tutor fetches ignored, and preselected subjects validated. Server procedures reject elapsed same-day acceptance and overlapping bookings across both student roles. Weekly availability remains a template; occupied slots are not fetched in real time. Server checks remain authoritative. The existing database-local and browser-local time convention is retained; deploy them in the same timezone (e.g. Asia/Karachi) until explicit timezone support is added.
- Notifications refresh every 30 seconds while visible; unread count is refreshed after marking an item read. API request timeout added.
- Improved visual hierarchy, restrained surfaces, responsive discovery banner, keyboard focus, modal focus trap/restore, reduced motion, and avatar fallback when the source changes.
- Recreated six avatar SVGs and two decorative SVGs because the source export omitted them. Original generated standalone HTML was skipped in the export; regenerate it after installing dependencies with `npm --prefix client run preview:offline` (sample data only).

## Verification and limitations
- 10/10 Node unit tests passed (five existing progress tests and five new scheduling tests).
- All server JS and non-JSX client source JS passed Node syntax checks.
- Dependency installation could not complete from the local npm cache. The React production build, browser interaction/visual testing and SQL Server/API integration tests were not performed. SQL changes are source-reviewed, not runtime verified. This is an upgraded source candidate, not a certified production release.
- Suggested acceptance tests: search with fast consecutive filters; save/remove tutors across account changes; book and accept conflicting cross-role appointments; reject past times; navigate modal using Tab and Escape; verify SQL ranking across pages; test mobile layouts and admin flows.
