# Review remediation

Status: resolved in the working tree; implementation and final local verification complete.

All 29 findings have code changes and desired-behavior regression coverage. The
original review and defect-observation probes are retained as baseline evidence;
they deliberately assert pre-fix behavior and are not the regression suite. A
local Biome configuration excludes those archived probes from formatting/linting
without changing their contents. Production code and tests retain the repository's
normal checks and module budgets.

## Frontend contracts

| Resolved | Change | Regression evidence |
| --- | --- | --- |
| [x] FE-01 | Key upload state by patient, endpoints and captured form fields; discard unsent work, delayed conversions and retries when scope changes. Accepted requests retain their original target. | `tests/document-upload-panel.test.tsx`: queued A→B uploads, delayed HEIC conversion, recovered-report retry and form/endpoint changes. |
| [x] FE-02 | Stabilize preview refresh and consume each successful action once. | `tests/support-documents-refresh.test.tsx`: actual router mutation and preview reads. |
| [x] FE-03 | Both upload APIs use shared `document.write` access and billing ownership; Manage workspaces expose the uploader. | `tests/document-upload-access-matrix.test.ts`: both APIs across patient, proxy owner, confirmed Manage, View, unconfirmed/revoked and unrelated actors. |
| [x] FE-04 | Patient-scoped tuple cursor and next-page navigation expose support documents beyond 20. | `tests/support-patient-documents.server.test.ts`: tied timestamps, 23 records and cross-patient cursor rejection. |
| [x] FE-05 | Shared Professional Tools panel polls active execution and stops after completion/failure or unmount. | `tests/professional-tools-refresh.test.tsx`: real router and timed completion/failure. |
| [x] FE-06 | Preserve the last published result while replacement runs/fails; expose replacement controls, captured source date and staleness. PDF/email actions retain the published artifact identity. | `tests/services/pro-reports.test.ts`, `tests/professional-tools-refresh.test.tsx`. |
| [x] FE-07 | v5 evidence review uses the governed review/reassessment path, source digest and current patient evidence checks. | `tests/trial-evidence-review-v5.test.ts`: real v5 artifact, review persistence/idempotency, digest rejection and evidence drift. |
| [x] FE-08 | Honor terminal null cursors and reject obsolete pagination/filter responses by request generation. | `tests/trial-pagination-terminal.test.tsx`: final page removes Load more. |

## Worker ownership and artifacts

| Resolved | Change | Regression evidence |
| --- | --- | --- |
| [x] W1 | Deep Search uses canonical attempt identity; completed intent requires a completed report. Invalid historical intent has a narrow, audited repair command. | `tests/codebase-worker-regressions.test.ts`, `tests/deep-search-terminal-repair.test.ts`. |
| [x] W2 | Single-trial jobs terminalize against their own match, with shared payment settlement and no nonexistent batch-owner dependency. | `tests/codebase-worker-regressions.test.ts`, existing owner-terminalizer/terminal-intent tests. |
| [x] W3 | Assessment errors retain only the originally acquired claim and cannot adopt a newer attempt. | `tests/codebase-worker-regressions.test.ts`: lease handover while the old provider fails. |
| [x] W4 | Original-claim predicates fence SQL owner/result/metadata inserts, upserts, updates and deletes; canonical payment effects run after terminal intent. Retry/failure writes retain their claim. | `tests/llm-job-fenced-database.test.ts`, `tests/ai-worker-stale-publication.test.ts`, `tests/codebase-worker-regressions.test.ts`. |
| [x] W5 | Professional requests read the authoritative snapshot head, including A→B→A content reuse. | `tests/services/pro-reports.test.ts`. |
| [x] W6 | Summary replacement creates a fresh immutable owner/canonical identity; a D1 trigger atomically persists dispatch intent. Previous content survives, active requests deduplicate, and terminal failure stops automatic polling retries. | `tests/clinical-summary-request.test.ts`; existing summary/route tests. |
| [x] W7 | Late failures cannot replace a successful PDF pointer; existing deterministic R2 PDFs are reused after publication interruption. | `tests/codebase-worker-regressions.test.ts`; existing PDF worker/generator tests. |
| [x] W8 | Dispatch recovery runs independently before sweeping; poisoned jobs get isolated diagnostics/backoff without aborting other recovery. | `tests/llm-sweeper-isolation.test.ts`. |
| [x] W9 | Summary request/cache identity includes effective language; atomic metadata publication retains other language variants. | `tests/codebase-worker-regressions.test.ts`, `tests/clinical-summary-request.test.ts`, `tests/ai-worker-stale-publication.test.ts`. |

## Runtime reliability

| Resolved | Change | Regression evidence |
| --- | --- | --- |
| [x] RUN-01 | Expired/missing admitted leases resume the same retry generation; existing canonical jobs are relinked by exact generation and capacity is renewed. | `tests/codebase-runtime-regressions.test.ts`: interruption before dispatch and after canonical creation. |
| [x] RUN-02 | Losing item CAS writers retain the winning scheduler's reservation. | `tests/codebase-runtime-regressions.test.ts`: concurrent admission schedulers. |
| [x] RUN-03 | Terminal projections reconcile independently with item/revision guards and retain prior artifacts. | `tests/codebase-runtime-regressions.test.ts`; Case Refresh reconciler/retry suite. |
| [x] RUN-04 | Running analyses no longer suppress new snapshot requests; scheduled drift repair uses snapshot heads and includes work without artifacts. | `tests/codebase-runtime-regressions.test.ts`: A running, B arrives, A completes; B has a successor and prior content remains. |
| [x] RUN-05 | Email reminders use a durable outbox and provider receipt; cron repairs history after interruption. Unsupported SMS/push choices are removed and schedules disabled. | `tests/codebase-runtime-regressions.test.ts`, `tests/reminders.integration.test.ts`. |
| [x] RUN-06 | Report attachments have durable reconstruction/recovery, lease-fenced publication and a five-attempt budget; generic processors exclude them. Invalid legacy payloads terminate visibly. | `tests/report-email-recovery.test.ts`, `tests/notifications.report-email.worker.test.ts`, `tests/api.report-email-route.test.ts`. |
| [x] RUN-07 | Explicit broker retries match the durable provider budget; recovery includes old enqueue receipts and expired submissions, preserving provider idempotency and attempts. | `tests/codebase-runtime-regressions.test.ts`, `tests/review-payment-recovery.test.ts`, `tests/payments.worker.test.ts`. |

## Security and shared-service contracts

| Resolved | Change | Regression evidence |
| --- | --- | --- |
| [x] SEC-01 | Account-erasure manifest includes professional source artifacts, terminal references and deterministic interrupted-publication keys. Bounded historical audit persists orphan candidates without deleting ambiguous objects. | `tests/codebase-security-regressions.test.ts` for both families; `tests/professional-artifact-audit.test.ts` for live, recent, unknown and orphaned objects. |
| [x] SEC-02 | Immediate/scheduled mail share escaped rendering, URL allowlisting, subject sanitization and single-pass substitution. | `tests/codebase-security-regressions.test.ts`; existing email renderer tests. |
| [x] SEC-03 | Notification history belongs to immutable principals; erasure removes owned/legacy-address rows and related patient payloads, including legacy task references. New producers persist principal and patient identity. | `tests/codebase-security-regressions.test.ts`: address reuse/change, third-party payloads and caregiver task history. |
| [x] SEC-04 | Analytics HTTP requests return 404 before queries; public Workers/preview ingress is disabled; cron remains available. | `tests/codebase-security-regressions.test.ts`, `tests/analytics.worker.test.ts`. |
| [x] SEC-05 | Atomic unique task/reminder/due-occurrence/recipient identity prevents recipient suppression and duplicate enqueue; preferences use principal identity. | `tests/codebase-security-regressions.test.ts`: independent recipients, repeat scans and changed due occurrence. |

## Verification

Final command results are recorded below. The local launcher uses
`--config.verifyDepsBeforeRun=false` to avoid the unrelated dependency reinstall;
no dependency or lockfile change was needed.

- Full Vitest suite: **471 files passed; 3,099 tests passed; 2 files / 3 live integration tests skipped** (`remediation-tests.log`). No failed tests, failed suites or unhandled errors; final run completed in 491 seconds.
- Final Case Refresh regression run: **12 files, 44 tests passed** (`final-case-refresh-tests.log`).
- `pnpm lint`: **passed**, including Biome, i18n, D1 writes, module size and TypeScript (`remediation-lint.log`).
- Production build: **passed** (`remediation-build.log`).
- Route asset budgets: **passed** for all six representative routes (`remediation-route-budgets.log`).
- Repository hygiene: **passed**, 2,611 tracked files scanned (`remediation-repo-hygiene.log`).
- Repair CLI syntax: `node --check scripts/jobs/repair-deep-search-terminal-intent.mjs` passed.
- Notification/access follow-up: **4 files, 33 tests passed** (`final-principal-tests.log`).
- Summary follow-up: **2 files, 5 tests passed** (`final-summary-tests.log`).
- An earlier full run hit hook/test/worker startup timeouts; all four affected files passed unchanged on targeted retry (**15 tests**, `full-suite-timeout-retries.log`). The passing final full run used `--testTimeout=30000 --hookTimeout=30000`; test assertions and repository timeout settings were unchanged.

## Rollout and historical data

Four additive migrations (`0086`–`0089`) must precede app/Worker deployment. The
notifications/payments retry settings and Analytics ingress configuration also
require deployment. No new environment variables or bindings were introduced.

Follow [the recovery guide](../../docs/operations/codebase-review-recovery.md) for
staging verification, guarded Deep Search repair, admission/projection recovery,
notification/payment triage and historical artifact audit. The fixes and migrations
are deployed to staging and production; see the
[release record](../../docs/validation/codebase-review-production-release-2026-10-14.md).
Verification did not initiate real notifications, charges, or historical repairs.
Historical wrong-patient
uploads and ambiguous orphan objects require evidence-based review. External
email delivery remains at-least-once across provider-acceptance/receipt-write
interruptions.
