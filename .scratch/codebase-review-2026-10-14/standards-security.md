# Standards/security review, 2026-10-14

Reviewed source baseline: HEAD `9e6dcef`, full-source audit rather than a change-only review. No production source was modified. Findings below are code defects observed at this revision; they do not assert that production was probed or exploited.

## Confirmed findings

### SEC-01 — P2 — Include professional source artifacts in account erasure

**Location:** `drizzle/0078_account_artifact_manifest.sql:107` (the `llm_jobs` inventory selects only `pdf_key`).

**Trigger and consequence:** A patient account with a completed professional report is successfully deleted. The deletion trigger inventories its PDF, but not its source artifact. `workers/pro-reports/index.ts:242,305,317,342` writes source-bound HIS JSON and patient education Markdown to `pro-reports/...`, and canonical jobs persist those R2 keys in `llm_jobs.result_ref`. `llm_jobs.patient_id` cascades on account deletion (`app/lib/database/schema.ts:1189-1192`), deleting the only durable pointer. The account cleanup completes successfully while identifiable clinical source material remains in R2 indefinitely. The cleanup Worker only scans trial checkpoint/assessment orphan prefixes and registered deletion jobs; it cannot rediscover these source artifacts.

**Evidence:** The local full-migration probe inserts a completed professional job with a PDF and `resultRef`, performs the real D1 user deletion, and runs `deleteAccountR2Artifacts`. The job disappears, the PDF is removed, and the source remains. This is additional to the October 12 PDF-manifest fix, not a repetition of that fixed finding.

**Solution:** Add a new additive migration replacing the deletion trigger to capture `llm_jobs.result_ref` for the `pro-reports` jobs whose result references are R2 keys. Do not indiscriminately treat every worker's `result_ref` as an R2 key: other families use relational IDs. Include pending durable terminal outcomes/deterministic keys where publication may precede the pointer update. Add a bounded orphan audit for already-deleted accounts because the lost pointers cannot be fixed by the new trigger alone.

**Regression:** Delete an account containing both HIS and education jobs, verify source JSON, source Markdown and PDF keys are in the manifest and disappear; verify relational job references are not passed to R2 deletion. Preserve existing restrictive-retention behavior.

### SEC-02 — P2 — Use the escaped renderer for scheduled task emails

**Location:** `app/lib/jobs/process-email-notifications.server.ts:164-174` (also `:25-30`, `:145-148`, `:182`).

**Trigger and consequence:** A confirmed Manage caregiver creates a patient task with HTML in the title/notes. The task API validates lengths, not a trusted HTML contract, and persists the original strings in `email_notifications.data` (`app/routes/api/patients.$patientId.todos.ts:217-250`). The notification cron calls this separate renderer, which directly interpolates these values into `<h3>`/`<p>` markup and replaces generic template variables without escaping. The actual outgoing Polaris email therefore contains attacker-controlled links/images/markup. This supports forged email content and tracking; it should not be described as browser script execution because email clients have separate HTML sanitizers.

**Evidence:** A pending `todo_created` notification containing a synthetic attacker link and image passes through the real cron processor with a mocked sender. The outgoing `html` contains both executable HTML elements unescaped. The sanitized functions in `app/lib/services/email-notifications.server.ts:78-149,211-...` are bypassed by the cron path.

**Solution:** Consolidate both delivery paths on one template renderer that escapes HTML text and attributes, allowlists URL schemes, handles subject control characters separately and renders plain text separately. Avoid rendering attacker strings twice through a Handlebars-like substitute. Keep raw input strings in the domain model if needed, but escape at the actual HTML boundary.

**Regression:** Use the real task creation payload/cron delivery flow with `<a>`, `<img>`, quotes, ampersands, placeholder-looking text and newline-containing subjects. Assert HTML escaping and safe links in both first-send and retry paths.

### SEC-03 — P2 — Bind notification history to an account principal

**Location:** `app/lib/services/email-notifications.server.ts:805-815`.

**Trigger and consequence:** An account is deleted and a different account later verifies/reuses that email address (for example, a recycled institutional address). Notification records have only `to`, with no owning user FK (`app/lib/database/schema.ts:2943-2950`), so the records survive account deletion. `GET /api/notifications` resolves the new account's email and returns all historic messages addressed to it, including the full serialized `data` containing original task titles, notes and report/patient metadata (`:831-838`). This transfers prior-account clinical notification history across account identities. It also means successful account deletion retains those clinical payloads without an explicit retention decision.

**Evidence:** The local probe saves an old account notification containing private medical notes, deletes the user through the real migrations, creates a new user ID with the same verified email, and calls the production history service. The new account receives the old notes.

**Solution:** Store immutable `recipientUserId` for account-owned notifications and scope history/stats to it; keep `to` solely as a delivery address. Tie deletion/redaction of message payloads to the explicit account retention policy. A report sent to an arbitrary external address should not silently become visible to an unrelated later account with that address. Backfill only provable ownership; do not assign all old rows to whoever currently owns an email address.

**Regression:** Delete/recreate an email address under a different user ID and verify no prior history/statistics/PHI transfers. Verify email changes preserve the correct principal's authorized history and third-party report deliveries remain separate.

### SEC-04 — P2 — Authenticate analytics execution endpoints

**Location:** `workers/analytics/index.ts:101-111`.

**Trigger and consequence:** An HTTP caller requests `/cost`, `/queue`, `/doc-ingestion`, `/stream`, or `/smoke`. The fetch handler executes the corresponding monitor using server-held Analytics credentials and returns internal summaries without checking authentication, method, or rate. `/cost` performs four privileged queries and returns usage/cost statistics; monitor failures/thresholds can also trigger operational alerts. `wrangler.analytics.jsonc` does not disable `workers_dev` or configure a protected ingress. The installed Wrangler configuration schema explicitly defaults `workers_dev` to true (`node_modules/wrangler/config-schema.json:64-68`). Repeated anonymous calls can consume query quotas and amplify operational alerts, as well as reveal internal usage.

**Evidence:** An unauthenticated local fetch to `/cost` returns 200 with internal synthetic usage and performs four mocked upstream requests with the server environment. This verifies code behavior and checked-in deployment defaults; no live domain/Cloudflare Access configuration was queried, so an out-of-repo ingress policy could reduce deployed exposure.

**Solution:** Disable public Workers.dev ingress for operational-only Workers and expose scoped service-bound access, or add a separately provisioned operational bearer/Access JWT verifier before dispatching any monitor. Require POST for manual operations and bound caller frequency. Keep scheduled execution independent of external authentication.

**Regression:** Every monitor rejects missing/incorrect credentials before making any query or alert call; a scoped authorized call runs only its permitted monitor; scheduled handlers still execute. Assert the intended ingress configuration across production and staging.

### SEC-05 — P2 — Scope reminder deduplication to each recipient

**Location:** `app/lib/jobs/todo-reminders.server.ts:55-57`.

**Trigger and consequence:** A due task has a patient and one or more opted-in caregivers. The scheduled job queues the patient first, then each caregiver (`:259-305`). `wasReminderSent` looks only at task ID and template, so the patient's newly pending row makes every caregiver appear already notified. If the patient has notifications disabled, the first caregiver instead suppresses all later caregivers. Normal care-circle reminders are therefore silently lost for all but one recipient. The same predicate also does not include a due-date occurrence, so rescheduling a task may suppress the next reminder of the same kind forever.

**Evidence:** The real scheduled service with one patient, one accepted caregiver and a task due in 23.5 hours produces exactly one patient email and reports `skipped_already_sent=1` for the caregiver.

**Solution:** Use a stable idempotency identity including task ID, reminder kind, due-date occurrence and recipient principal. Claim it via a unique index/insert rather than a read-then-write lookup so simultaneous cron executions cannot duplicate sends. Deduplicate care-team/contact sources before enqueueing and use a caregiver-scoped tasks URL for caregiver recipients (the current fallback `/todos` is not the canonical patient workspace destination).

**Regression:** A patient and two opted-in caregivers each get exactly one reminder across repeated/concurrent cron runs; disabling one recipient does not suppress others; changing the due date creates a new occurrence; no-email recipients do not consume another recipient's claim.

## Verification

`pnpm --config.verifyDepsBeforeRun=false exec vitest run --config .scratch/codebase-review-2026-10-14/vitest.audit.config.ts security-probes.repro.ts`

Result: **5/5 bug-observation probes passed**. The tests intentionally assert current defective outcomes to substantiate this review. They are archived review probes, not proposed permanent regression expectations. SQL uses the complete repository migration chain and isolated sql.js D1 adapter; R2 and provider/email transports are in-memory/mocked. No real notifications, payment operations, deploys, or remote writes were performed.

## Coverage and boundary

Read current repository guidelines, product overview, Worker topology, patient-workspace capability policy, data/storage contracts and October 12 remediation receipt. Traced the canonical capability resolver, request adapter and compatibility access guard; Better Auth custom fields, session guard and deletion hooks; profile/avatar validation/read/delete; proxy contexts and public upload token resolution/atomic claims; report PDF email ingress and notification delivery; Stripe checkout/webhook/credit payment gate; account/document artifact erasure and cleanup; operational analytics/Gemini proxy HTTP handlers; professional report source publication and access; notification history/preferences; task API/email producer and scheduled reminder processing. Reviewed patterns across route inventory and all Worker entrypoints, focusing concrete cross-boundary behavior rather than lint or naming issues.

Not independently audited here: complete clinical matching algorithms, React rendering state/polling, every job orchestration/payment/reconciliation path, live Cloudflare access policies, real Stripe/provider behavior. Those belong to the other review slices/root verification. No speculative findings were filed for suspected bans, public-upload claim interruption, or authorization changes after email enqueue without a sufficiently explicit violated contract.

Additional candidate forwarded to the parent for the relevant slice: `app/lib/services/pro-reports.server.ts:290` selects the latest snapshot by generated timestamp instead of the new current-snapshot-head selector, so A→B→A snapshot reuse can pin professional reports to B.
