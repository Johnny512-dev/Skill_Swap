# SkillSwap v10 — Appearance and stability

Based on the v9 UI release, preserving existing React, Express, SQL Server and AI functionality. No database migration or new application dependencies required.

## Appearance
- Light, Dark and System modes. Default is System. Device-wide browser preference (not a server/account setting).
- Header control on public, admin and student layouts; Settings → Appearance includes three preview cards.
- Early external bootstrap initializes the document before React renders; prepaint CSS and browser theme-color metadata match the selected mode. The store catches unavailable storage, invalid values and missing/legacy matchMedia APIs.
- Native color-scheme for inputs and menus, system preference changes, synchronized browser tabs, persistent local choice and stable snapshots. Theme changes update CSS only, without remounting the application or altering authentication, call, draft or planner state. The latter is an architectural property, not an end-to-end test result.
- Dark palette uses charcoal canvas, raised surfaces, indigo accents and readable semantic success/warning/error colors. Existing v9 light styling is retained. Existing hardcoded utility classes have dark-mode mappings, while media-specific surfaces are kept intentionally distinct.
- Theme-aware toasts, cards, dialogs, forms, navigation, charts, AI messages, flashcards, quiz answers, notifications, meeting chat, notes, and admin controls. Whiteboard remains white so shared ink is consistent regardless of participant appearance.
- Responsive header adjustments and keyboard focus styling. Not verified in a running full application.

## Run
Copy your existing .env into this extracted folder (do not publish secrets). `npm run install:all`, then `npm run dev`. Open http://localhost:5173. No new migration for an existing v9 database. Use `npm run test:unit` and `npm run build`.

## Verification
62/62 automated unit tests passed (53 inherited and 9 appearance tests). Frontend syntax, backend syntax, CSS parsing and theme bootstrap syntax passed. Representative dark palette contrast pairs meet the 4.5:1 normal-text benchmark; this is not a full accessibility audit. Full Vite build blocked because dependencies are not installed. Chromium fixture navigation was blocked by execution-environment browser policy; no rendered UI or mobile screenshots are claimed. No live database, AI, or WebRTC tests were performed. The optional static fixture under client/tests/browser checks the bootstrap and stylesheet in a browser independently of React, not the complete application. Run `python client/tests/browser/check_appearance.py` with Python Playwright and Chromium available; see script. Validate every page in both themes, including dialogs, native selects, screen sharing, flashcards and active AI prompts before deployment. Test browser reload, OS preference changes, multiple tabs, mobile widths and storage disabled. No claim of zero bugs.

See V10_TEST_RESULTS.txt for results.
