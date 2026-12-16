# SkillSwap v9 — review-informed UI and reliability

Based on v8-AI. No new dependencies or database migration.

## Design decisions
- Linear: grouped sidebar, compact controls, keyboard-driven navigation and subtle active states. Review evidence: https://www.g2.com/products/linear/reviews (4.6/5, 135 reviews at research time); https://www.producthunt.com/products/linear/reviews.
- Notion: quiet surfaces, organized learning workspace, clear grouping. Review evidence: https://www.g2.com/products/notion/reviews (4.6/5, 14,047 reviews at research time). Reviews also flag learning curve; retain explicit actions rather than hiding features.
- Quizlet: focused review card, simple interaction and clear study entry points. https://www.g2.com/products/quizlet/reviews?qs=pros-and-cons (4.5/5, 291 reviews); https://www.capterra.com/p/202775/Quizlet/reviews/.
- Adapted patterns into original SkillSwap styles, not a pixel-perfect reproduction or imported proprietary assets. User reviews are product-level qualitative evidence, not a controlled usability experiment on SkillSwap.

## Changes
Opaque white surfaces, neutral canvas, restrained indigo accents, compact grouped sidebar and account footer, page breadcrumb, dashboard welcome panel and direct links, responsive mobile layout, revised AI empty state and composer, focused flashcards, updated public hero and shared controls, keyboard shortcut palette with autofocus, arrows and Enter, skip link and focus indicators.

## Reliability
Booking filter request sequencing and latest-filter reloads after mutations, numeric booking ID comparison, preserve status filter on deep-link cleanup, notification polling sequencing and mark-all refresh, malformed AI provider response envelope validation, AI chat text validation before clearing input, new-session draft clearing, avoid nested main landmark in AI workspace. Two new mock provider regression tests.

## Run
`npm run install:all`, configure existing `.env`, `npm run dev`. Existing v8 database unchanged. `npm run test:unit` and `npm run build` to verify. Configure a compatible AI model and server-side key if needed. No API key included.

## Verification limits
53 unit tests passed, 71 frontend files parsed with TypeScript parser, server JS syntax checked. Production build attempted but Vite unavailable; browser rendering, responsive behavior, SQL integration, real AI calls and two-device meetings not verified. No claim of zero bugs, full accessibility compliance, or pixel-perfect replication. Frontend race fixes are source-reviewed, not browser regression-tested. See V9_TEST_RESULTS.txt.
