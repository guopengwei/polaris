# Payments, research, configuration, and verification review

Baseline: `c35382d92e77fffc61125c3afe25f086067aaa9b`. Review date: 2026-10-12 (America/Los_Angeles). No production mutations or application-source edits were made.

## Behavioral findings

### O1 — P1: Research exports retain identifiers in timeline titles

**Location:** `app/lib/services/patient-data-export.server.ts:188-194`.

The timeline exporter passes `event.title` directly into the payload while redacting `description`. A title containing `Contact patient@example.com` survives unchanged in `data_exports.anonymized_data`. The same email in the description is removed. Both app and export Worker configs enable `RESEARCH_EXPORT_RELEASE_APPROVED`, so the release gate does not prevent this path in the checked-in deployment configuration.

**Requirement:** `app/lib/anonymization/phi-anonymization.ts:1-7` explicitly requires every free-text field and supported language to pass leakage validation before sponsor export. `docs/product/overview.md` describes consent-governed research exports. Consent is not a transformation that removes identifiers.

**Evidence:** Executable synthetic fixture in `probes/export-privacy-review.test.ts.txt`, using the real export service and database. It verifies the persisted payload, not only a mapper. No real patient data was accessed. Related text fields such as biomarker relevance reasons also deserve the same inventory, but this finding is demonstrated specifically for timeline titles.

**Solution:** Define an allowlisted research-export schema and apply the approved transformation to every retained free-text field, including titles. Remove fields that cannot be validated. Audit the enabled release against that complete schema; retain the gate as fail-closed until leakage fixtures pass. Do not describe the regex helper as complete de-identification.

**Regression checks:** Synthetic names/emails/phone numbers/record identifiers in every free-text field, localized text, and persisted output. Assert consent revocation still cancels work and no raw identifiers enter exported payloads.

### O2 — P1: Payment batches can become permanently undispatched

**Location:** `app/lib/services/payment-batches.server.ts:209-231`; retry exclusion at `:95-101`; scheduled scan at `workers/payouts/index.ts:82-92`.

The service makes a fully built batch `pending`, then sends the queue message. If the process ends at that boundary or the send rejects, the next call considers its ledger entries already assigned and returns `noop`. The payout scheduler selects only entries with no batch item, so it does not recover the pending batch. The payment Worker has no scheduled dispatcher. A similar interruption after all items are written but while the batch remains `building` can disappear from the scheduled candidate set.

**Requirement:** `docs/architecture/overview.md`: “scheduled sweepers recover persisted work that was never successfully enqueued”.

**Evidence:** `probes/payment-dispatch-review.test.ts.txt` creates the exact durable pre-send state and calls the service again with an available queue: result is `noop`, `queued:false`, with zero sends. Source inspection confirms there is no alternate pending-batch recovery path.

**Solution:** Persist dispatch payload/identity and enqueue acknowledgement on the batch, recover unacknowledged pending batches on a cron, and recover building batches independently of unassigned reward rows. Use the same batch ID and provider idempotency key on every replay. Report a durable accepted request separately from successful enqueue.

**Regression checks:** Interrupt after every build write, before send, after send/before acknowledgement, and on queue rejection. Eventual dispatch must occur once logically, without duplicate provider payouts or a second batch.

### O3 — P2: A submitted payment batch can retain pending items permanently

**Location:** `workers/payments/index.ts:387-408`, terminal skip at `:224-234`.

After provider success, the Worker writes `submitted`/`reconciled` to the parent before updating its items. A crash or D1 error between these writes leaves pending items attached to a terminal batch. Queue redelivery returns early based on the parent status, so it acknowledges the message without repairing the items. The stored provider result already contains enough information to resume.

**Requirement:** `docs/architecture/data-and-storage.md` makes D1 the durable financial record; `docs/operations/database.md` requires recoverable multi-statement transitions.

**Evidence:** `probes/payment-review.test.ts.txt` seeds a submitted parent with pending items (the precise interruption state), replays its queue message, and observes an acknowledgement with every item still pending.

**Solution:** Introduce a resumable provider-result/finalization phase. On replay, reconcile item state from the saved provider response without resubmitting the payout; only declare complete once all required projections are reconciled. Guard writes by the current lease/attempt and make all finalization steps idempotent.

**Regression checks:** Inject failure after parent persistence and before/within item finalization for both `submitted` and `reconciled`. Replay repairs items while provider call count remains one.

### O4 — P2: Campaign export retries cannot resume execution

**Location:** `workers/exports/index.ts:166-168,204-213,277-305`; `app/lib/services/campaign-exports.server.ts:251-262`.

Two reachable interruption paths break the same recovery contract. A transient non-domain error stores `failed` but asks the queue to retry. The next delivery only claims `queued`, fails its claim, returns successfully, and gets acknowledged. Generation never runs again and no dead letter is recorded. Separately, termination after `processing` is claimed leaves the row permanently processing: redelivery acknowledges it, and the scheduler scans only queued rows that lack enqueue acknowledgement.

**Requirement:** `docs/architecture/overview.md` requires leases, guarded transitions, and scheduled recovery of expired processing work.

**Evidence:** Two executable fixtures in `probes/campaign-review.test.ts.txt`: one generator exception followed by a recoverable second result still yields one generator call and a failed row; a year-old processing row is acknowledged and ignored by scheduled recovery.

**Solution:** Keep retryable work in an explicitly retryable state with `availableAt`, attempts, and an expiring execution lease; let retries claim that state and the scheduler reclaim expired processing. Only terminalize after budget exhaustion or nonretryable errors. Make export/audit/reward creation idempotent by the durable job identity before enabling replay, because the current generator creates new IDs per call.

**Regression checks:** Transient failure then success, expired processing lease, duplicate/stale delivery, partial export persistence, consent revoked before retry, and exhausted budget with durable dead-letter evidence.

### O5 — P2: Cohort and payout queries exceed D1's parameter ceiling

**Location:** `app/lib/services/cohort-matcher.server.ts:217-224`; analogous unbounded lists in `app/lib/services/payment-batches.server.ts:90,123`.

The cohort matcher inserts all new matches in one statement, with seven parameters per row. Fifteen matches require 105 parameters. Cloudflare D1 documents a limit of [100 bound parameters per query](https://developers.cloudflare.com/d1/platform/limits/). The delete path and payout ledger-ID lookups similarly build unbounded `IN` lists. Routine campaign growth therefore breaks matching and, at 101 pending ledger IDs, payment batch preparation.

**Evidence:** `probes/cohort-limit-review.test.ts.txt` uses the existing SQL.js D1 fixture with `maxBoundParameters:100`; fifteen valid matching profiles reproduce the underlying `105 bound parameters exceeds 100` error. The production interface is called unchanged. Existing cohort tests use tiny fixtures without the optional platform ceiling.

**Solution:** Bound insert chunks by parameters per row (at most 14 for this insert), chunk ID lookups/deletes or use SQL joins/subqueries, and bound work per invocation with a durable cursor. Make resumed matching idempotent using the existing campaign/patient uniqueness constraint. Enable D1 limits by default in the test fixture where practical.

**Regression checks:** 14/15/100+ matches, 100/101+ payout IDs, partial insert interruption, and repeated scheduler execution. Confirm all queries fit the budget and no matches are lost.

### O6 — P1: Payment queue acknowledgement precedes durable terminal state

**Location:** `workers/payments/index.ts:517-524`; same ordering in `workers/exports/index.ts:115-121`.

On exhausted payment failure the consumer acknowledges the message before marking the batch failed and inserting the dead letter. If either D1 write fails, the acknowledged message is lost even though the handler throws. With failure before `markPaymentBatchDeadLettered`, the batch remains pending and has no durable recovery evidence. The payout scanner excludes its assigned entries (O2).

**Requirement:** `docs/architecture/overview.md`: “Report and queue consumers must write failure state before dropping terminal work.” Cloudflare confirms [explicitly acknowledged messages are not redelivered when later batch work fails](https://developers.cloudflare.com/queues/configuration/batching-retries/).

**Evidence:** `probes/payment-review.test.ts.txt` injects a D1 exception at the terminal failure write after a provider 503 on attempt five. The handler rejects, but `ack` has been called, the batch remains pending, and the dead-letter table is empty.

**Solution:** Persist/reconcile terminal state and an idempotently keyed dead letter before acknowledgement. If persistence fails, retain/retry delivery. Alerts may follow durable recording and must not be the recovery record. Apply the same ordering to exports.

**Regression checks:** Fail each terminal-state/dead-letter write separately; no acknowledgement before durable evidence, no duplicated dead letters on replay, and alerts do not control correctness.

## Automated gates and operational gaps

### G1 — Dependency security gate fails

`corepack pnpm security:dependencies` reported **28 advisories: 1 critical, 8 high, 13 moderate, 6 low**. These are dependency-tree advisory counts, not 28 confirmed exploitable application bugs. The critical finding is `shell-quote@1.10.0`; `pnpm-workspace.yaml:15` explicitly overrides old versions to that now-affected release. Its [maintainer advisory](https://github.com/advisories/GHSA-pqg4-j6r4-53mv) identifies 1.11.0 as fixed. The high findings include Undici, brace-expansion, and source-map-js. The report includes peer/tooling paths even with `--prod`; this review has not established Worker reachability for each advisory.

**Solution:** Update direct parents and stale overrides, regenerate the lockfile, and rerun the audit/build/tests. Investigate bundled runtime reachability to determine application exposure; don't equate a registry severity with proven remote code execution in a Worker. Relevant published patched floors from the audit are Undici 7.29.1/8.10.2 (appropriate major), brace-expansion 5.0.11, and source-map-js 1.2.2. Verify compatibility before overriding across majors. Raw evidence: `dependencies.log`.

### G2 — The checked-in unit suite is red because four render suites lack i18n setup

Full baseline run: **4 files failed, 443 passed, 2 skipped; 16 tests failed, 2,971 passed, 3 skipped** (331.68 seconds). All failures report `Missing i18n dictionary`. Affected files: `tests/molecular-tumor-board-generation-card.test.tsx` (1), `tests/mtb-clinical-report-panel.test.tsx` (1), `tests/report-action-menu.test.tsx` (3), and `tests/trial-candidate-assessment.view.test.tsx` (11). The generation-card failure reproduces in isolation. The application root does provide `I18nProvider`, so this evidence establishes test-harness drift rather than proving those production routes crash.

**Solution:** Add/use a shared render helper with the real locale dictionary/provider in these suites. Preserve the assertions and cover a non-English dictionary; do not silence the context error in the production hook. Rerun the four files, then the full suite. Raw evidence: `tests.log` and `extra-probes.log`.

### G3 — Built route CSS fails the repository's size budget

After a successful production build, `corepack pnpm perf:route-budgets` fails at **32,806 gzip bytes versus 32,768 allowed**, 38 bytes over. All representative authenticated routes share the failing CSS; the script also reports the shared Assistant CSS ceiling. JavaScript ceilings pass. This is a small, concrete release-gate failure, not evidence of a user-visible performance regression by itself.

**Solution:** Remove unused CSS/utilities or reduce duplicated rules, then rebuild and rerun the gate. If the budget change is intentional, adjust it explicitly with measured rationale and headroom rather than hiding the failure. Evidence: `route-budgets.log`.

### G4 — No automatic pull-request verification workflow is checked in

The only tracked Actions workflow is `.github/workflows/case-refresh-release-prepare.yml`, triggered by `workflow_dispatch`. It runs lint/test/build for a manual release but not the dependency or route-budget gates. `.github/dependabot.yml` creates update proposals; it does not test them. This conflicts with `docs/development/testing-and-quality.md` describing a CI browser gate. External CI/branch-protection settings were not inspected, so the finding is limited to this repository's configuration.

**Solution:** Add read-only pull-request CI running frozen install, lint, tests, build, route budgets and security hygiene/audit. Keep authenticated browser checks on an authorized environment with synthetic accounts and separate secrets. Require the resulting checks through repository settings if they are not enforced elsewhere, and reconcile the docs.

### G5 — Worker traces are not enabled in any deployment config

All 19 configs enable logs with `observability.enabled:true`, but none sets `observability.traces.enabled:true`. The Workers review skill recommends both. Cloudflare documents [traces as a separate setting](https://developers.cloudflare.com/workers/observability/traces/). This is an observability improvement, not a demonstrated correctness failure or repository-standard violation.

**Solution:** Enable sampled traces through the reviewed config/release process, using PHI-safe attributes and the existing request/job correlation IDs. Verify coverage across queue/service boundaries and evaluate telemetry cost. Do not put patient content or prompts into spans.

## Coverage and limitations

Reviewed current product, architecture, storage, operations, testing, and runtime documentation; payment batch builder/consumer/scheduler; export producer/consumer/generator; cohort matcher; cleanup; Stripe checkout/fulfillment and credit mutation seams; credit triggers; deployment scripts; tracked CI; and 19 Wrangler observability/config targets. Ran full lint, build and tests, dependency audit, repository hygiene, route budgets, and targeted fault/size/privacy probes. Whole-repository hygiene scanned 2,446 tracked files. Lint, build and hygiene pass.

No production/staging queries, provider calls, real payouts, remote migrations, deployment, browser end-to-end session, load test, or independent clinical-expert review was performed. Migrations were exercised by the existing SQL.js fixtures, not newly applied to a remote database. Source review and local fixtures cannot prove every concurrency path or runtime limit in production. This is broad repository coverage, not a claim that every defect has been found.

The scratch probes intentionally assert present defects and must be inverted when promoted into permanent regression tests.
