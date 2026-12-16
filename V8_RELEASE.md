# SkillSwap v8 — AI Study Coach

Based on v7. Node 22 recommended. No new dependencies or database migrations. Existing meeting, whiteboard, booking and learning features retained.

## Enable AI
1. Copy existing root .env; obtain an API project key at https://platform.openai.com/api-keys and configure billing and spending limits.
2. Set OPENAI_API_KEY and optionally OPENAI_MODEL (default gpt-6-luna; use a Responses-compatible text model available to your account). Never use VITE_ variables for API secrets. Restart server.
3. Open Student dashboard > AI study coach. Consent before sending text. The provider receives the entered text, selected learning mode/level and bounded recent conversation, not account details or automatic access to your records. Responses are requested with store:false; provider retention policies still apply. Chat is in component memory only, cleared on navigation/mode change/account change. Saved cards use existing local storage.
4. No key is needed for the rule-based local plan or existing toolkit. No claim of offline generative AI.

Modes: interactive multi-turn tutor, Socratic practice, study planning, note summarization, generated flashcards (review and save), generated multiple-choice quizzes (feedback and score). Browser speech synthesis can read tutor answers aloud when supported; this is not a live voice call, and browser voices may use network services.

## Guardrails and limits
Authenticated student-only endpoint; fixed provider URL; server-only key; bounded input and output; 45-second provider timeout; validates structured generated items; 20 attempted requests per user per UTC day, 200 globally, four concurrent, one per user. These counters are in memory, reset on restart, and are not a billing guarantee. Cancellation stops the browser waiting, not necessarily provider execution. Generated study content can be incorrect. Do not submit confidential notes. No AI tools, browsing, or external actions are enabled in the coach.

## Verification
Run npm run test:unit (51 tests passed in this environment, eight new tests; provider calls mocked). Backend syntax checked; frontend syntax parsed with TypeScript parser. Production build blocked because Vite/dependencies are not installed. No real API key, SQL Server or browser integration test was available. Test with a configured account before deployment. No guarantee of zero bugs. See V8_TEST_RESULTS.txt.

References: https://platform.openai.com/docs/api-reference/responses and https://platform.openai.com/pricing/.
