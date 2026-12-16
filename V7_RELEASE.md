# SkillSwap v7 — Collaboration & Learning Toolkit

Built on v6; no added dependencies or database schema migration. If upgrading from before v5, follow V5_RELEASE.md and back up the database before upgrading procedures.

## New features
- Learning toolkit: randomized practice quizzes based on existing flashcards, subject filters, multiple-choice if four distinct answers exist, self-assessed recall otherwise, end-of-round score and corrections. Choices are other user-authored answers, not AI-generated or semantically verified distractors.
- Workspace backup: JSON export/validated import of planner tasks, resources and flashcards only. Restore replaces these collections for the currently signed-in account. Close other tabs before restore; keep an external backup. File size limited to 4 MB. Rollback is best-effort on storage failures. Backup is unencrypted; do not share it publicly. No credentials, meeting notes, bookmarks, or server records included.
- Collaborative whiteboard in private accepted booking rooms. Pointer and touch drawing, four colors, clear own strokes, bounded 150 strokes per participant, validation of numeric coordinate range and palette. Sends completed strokes using the existing authenticated signaling transport, not live cursor movements. Temporary; resets on room epoch changes and is not saved in SQL. Simultaneous overlapping strokes may render in a different order for each participant. Not a keyboard-accessible drawing editor; chat remains available for text explanations.
- Optional same-origin deployment: `npm run build`, set `SERVE_CLIENT=true` in root `.env`, set CLIENT_URL to your actual origin and run `npm start`. Default API-only behavior stays unchanged. Use HTTPS in production and configure TURN for restrictive networks.

## Fixes
- New passwords checked for bcrypt 72-byte limit and null bytes on client and server; existing login compatibility retained (legacy oversized passwords should be changed). Existing bcrypt storage retained to avoid invalidating accounts.
- Avatar file signatures checked against declared type, random filenames, exclusive file writes and best-effort cleanup if database update fails. Signature checks are not full image decoding or malware scanning; production should re-encode/scan images and cap upload storage.
- API response caching disabled, URL-encoded request size and parameter count bounded, synchronous route-handler exceptions forwarded.
- Modal keyboard focus returns to dialog if it escaped, resource URL size checked after canonicalization, invalid flashcard date ranges rejected, planner stored task size and count aligned with UI.
- WebRTC signaling offer/answer checks after asynchronous operations; stale connections cannot send these descriptions after being replaced. Existing fixed tutor-initiator pattern retained; not a complete perfect-negotiation rewrite.

## Online references consulted
- OWASP REST Security Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html — no-store and request limits.
- OWASP Password Storage: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html — bcrypt compatibility and byte limit.
- OWASP File Upload: https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html — signature validation and random filenames as layers of defense.
- W3C modal pattern: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ — focus containment.
- MDN WebRTC perfect negotiation and connectivity: https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Perfect_negotiation and https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API/Connectivity — reviewed for signaling lifecycle; full perfect negotiation remains a future refactor.
- MDN Web Storage: https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API/Using_the_Web_Storage_API — portable local workspace data and storage limitations.

## Verification
43 unit tests, 69 frontend files syntax parsed with TypeScript parser, server JS syntax checked. See V7_TEST_RESULTS.txt. npm registry DNS failed (EAI_AGAIN) and Vite is not installed here. Production build, live SQL, browser rendering, real calls and shared drawing, penetration and load tests are NOT verified. CI workflow remains included; run it in a network-enabled environment. No claim of zero bugs or production readiness.
