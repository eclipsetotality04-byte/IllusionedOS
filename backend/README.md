# IllusionedOS Recovery API

Cloudflare Worker + D1 backend for persistent Stage 3 and Recovery Fragment progress.

## Security model

- The browser receives a random per-player bearer token. D1 stores only its SHA-256 hash.
- Session progress and the accepted-fragment index are authoritative in D1, not localStorage.
- Fragment answers are normalized and checked as HMAC-SHA-256 digests using the Worker-only `ANSWER_PEPPER` secret.
- HIM actions require a separate Worker-only `HIM_ADMIN_SECRET`. The existing browser-side HIM flag only controls whether the admin control is displayed; it is not server authentication.
- HIM overrides are written to `audit_events` with distinct event names.
- CORS allows only the configured GitHub Pages origin. CORS is not authentication; server-side session and admin checks remain mandatory.

## Create Cloudflare resources

From this directory:

1. Install Wrangler if needed: `npm install --save-dev wrangler`.
2. Create the database: `npx wrangler d1 create illusionedos-recovery`.
3. Copy the returned database ID into `wrangler.toml`.
4. Apply the schema: `npx wrangler d1 execute illusionedos-recovery --remote --file=schema.sql`.
5. Set secrets (never put them in Git):
   - `npx wrangler secret put ANSWER_PEPPER`
   - `npx wrangler secret put HIM_ADMIN_SECRET`
6. Deploy: `npx wrangler deploy`.
7. Record the deployed Worker URL for the website integration.

Use a newly generated HIM admin secret, separate from the existing public-facing HIM access code. The current HIM credential is delivered to browsers and cannot authenticate privileged backend actions.

## Provision the three answer hashes

The plaintext answers must never be committed or entered into a public Worker variable. Run the provisioning helper locally with the same pepper configured as the Worker secret and the three full accepted poem texts supplied through environment variables:

```sh
ANSWER_PEPPER='your-private-pepper-value' \
FRAGMENT_1_ANSWER='the complete first accepted text' \
FRAGMENT_2_ANSWER='the complete second accepted text' \
FRAGMENT_3_ANSWER='the complete third accepted text' \
node scripts/hash-fragments.mjs
```

The helper prints only HMAC digests and SQL statements. Apply that output to D1 with `wrangler d1 execute`. Do not commit the command, its environment values, or its output if you choose to keep the hashes private.

## API contract

All routes except `POST /v1/session` require `Authorization: Bearer <session-token>`.

- `POST /v1/session` — create a persistent anonymous session. Store the returned token in localStorage; never store answer data there.
- `GET /v1/progress` — retrieve authoritative progress.
- `POST /v1/stage3/residual-read` — record a residual document read. The server controls the 30-second revision gate.
- `POST /v1/stage3/resync` — accept read-back only after two reads and the server-side delay.
- `POST /v1/stage3/report/open` — mark the report opened and return its report token for display in the report document.
- `POST /v1/stage3/report/verify` with `{ "token": "RPT-..." }` — verify the report.
- `POST /v1/fragments/submit` with `{ "fragment": 1, "answer": "..." }` — verify the next fragment in order.
- `POST /v1/stage3/admin-complete` — server-authorized HIM override of Stage 3 prerequisites.
- `POST /v1/admin/complete-fragments` — server-authorized HIM override of all three fragments; requires Stage 3 report verification.

For admin routes, send `X-HIM-Admin-Key: <Worker-only admin secret>`. Never embed this key in website JavaScript. The admin UI must request it for the override and keep it only in memory for that action.

## Frontend migration

The current `desktop2-recovery.js` still contains poem plaintexts, locally generated ciphers, local answer acceptance, and localStorage progress. These must be removed in the next frontend migration:
- Keep only the three public cipher texts in the client.
- Remove poem plaintext strings and `acceptsIdea()` from browser-delivered code.
- Replace local solved flags with `GET /v1/progress` and server submissions.
- Submit only the current fragment index and decoded answer.
- Preserve the existing UI, animations, ciphers, and styling.
- Mark a fragment solved only after the Worker returns `accepted: true`.
- Migrate Stage 3 local read-back/report flags too; the fragment API is not ready for production until this is done.

## Operational notes

- Sessions persist for one year and are extended when used.
- Per-session failed-attempt throttling is included. Add a Cloudflare edge rate-limit rule before public launch to also protect session creation and distributed attempts.
- A session token represents a browser session, not a verified real-world identity.
- This protects the accepted answers from source inspection, but cannot prevent players from solving the public ciphers or sharing answers.