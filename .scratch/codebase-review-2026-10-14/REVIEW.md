# Polaris codebase review and remediation plan

Implementation follow-up: all 29 findings were fixed in commit `bf63bdfa` and
deployed to staging and production on October 14. See
[remediation and verification](REMEDIATION.md) for changes and regression tests,
and the [release record](../../docs/validation/codebase-review-production-release-2026-10-14.md)
for deployed versions, migrations, checks and validation limits. The original
review below describes the pre-fix baseline.

Reviewed **`9e6dcef824a80d8a7e86e46313f6c4169373c38b`**, branch `main`, on **2026-10-14**. The starting working tree was clean. Production source is unchanged; this directory contains the review, diagnostic probes and verification logs.

**29 actionable findings: 10 P1 and 19 P2.** P1 means urgent correctness/reliability work; P2 means a concrete defect to schedule. The most serious behavior is wrong-patient upload assignment. Other urgent findings involve stale clinical inputs, stranded analyses/payments and execution races. This review found no reason to treat green baseline tests as evidence that these integration paths are safe.

The review preserves two axes: **Standards** covers privacy/security and documented shared-service contracts; **Spec** covers actual product/runtime behavior. Findings retain the individual reviewers' severity assignments. Each detailed report supplies the triggering scenario, exact source locations, consequence, solution, evidence and regression test to add.

## Standards

Five P2 findings. Detailed evidence: [Standards and security](/Users/gw/Documents/polaris/.scratch/codebase-review-2026-10-14/standards-security.md).

| ID | Priority | Defect and primary location | Proposed solution |
| --- | --- | --- | --- |
| SEC-01 | P2 | [Account erasure misses professional report source artifacts](/Users/gw/Documents/polaris/drizzle/0078_account_artifact_manifest.sql:107). The PDF disappears but clinical JSON/Markdown survives after its only D1 pointer is deleted. | Add a family-aware result-reference deletion inventory through a new migration; audit previously orphaned professional artifacts. |
| SEC-02 | P2 | [Scheduled task email uses unescaped HTML](/Users/gw/Documents/polaris/app/lib/jobs/process-email-notifications.server.ts:164). User-supplied titles/notes become links/images/markup in Polaris email. | Share one context-aware escaped renderer between immediate and scheduled delivery. |
| SEC-03 | P2 | [Notification history is authorized by email address](/Users/gw/Documents/polaris/app/lib/services/email-notifications.server.ts:805), so a new account using a deleted account's address inherits old clinical message data. | Scope history to an immutable recipient principal; define payload deletion/redaction on account erasure. |
| SEC-04 | P2 | [Analytics HTTP handlers run privileged queries without authentication](/Users/gw/Documents/polaris/workers/analytics/index.ts:101). Checked-in defaults enable public ingress; deployed external access policy was not inspected. | Disable public ingress or verify scoped operational credentials before any query/alert; keep cron separate. |
| SEC-05 | P2 | [Task reminder deduplication ignores the recipient](/Users/gw/Documents/polaris/app/lib/jobs/todo-reminders.server.ts:55), so the patient suppresses caregivers and rescheduled occurrences can be suppressed. | Uniquely claim each task/reminder/occurrence/recipient identity. |

All five have passing local defect-observation probes. The highest-impact Standards findings concern retained clinical artifacts and clinical notification history crossing account identities; HTML injection and unauthenticated operational execution also need remediation.

## Spec

Twenty-four findings: ten P1 and fourteen P2.

### Frontend–backend contracts

Detailed evidence: [Frontend contract review](/Users/gw/Documents/polaris/.scratch/codebase-review-2026-10-14/spec-frontend.md).

| ID | Priority | Defect and primary location | Proposed solution |
| --- | --- | --- | --- |
| FE-01 | P1 | [Queued uploads use the newly selected patient's target](/Users/gw/Documents/polaris/app/components/documents/document-upload-panel.tsx:383). Navigating A → cached B while A files wait can attach A's medical files to B. | Capture patient, endpoint and form scope immutably per queued/retried upload; reset patient-scoped UI on navigation. |
| FE-02 | P1 | [A successful support document action loops preview reads and audit writes](/Users/gw/Documents/polaris/app/routes/dashboard/support.patients.$patientId/documents.tsx:210). The refresh callback changes on every resulting render. | Stabilize the callback and consume each successful action exactly once. |
| FE-03 | P2 | [Upload APIs reject confirmed Manage grants as non-proxy patients](/Users/gw/Documents/polaris/app/routes/api/documents.ts:64), contradicting the documented `document.write` capability. | Authorize through the shared patient-workspace capability/billing result and expose the shared uploader in granted workspaces. |
| FE-04 | P2 | [Support Documents stops at 20 records](/Users/gw/Documents/polaris/app/routes/dashboard/support.patients.$patientId/documents.tsx:56) with no pagination or truncation indication. | Add cursor pagination/total awareness and test access to document 21+. |
| FE-05 | P2 | [Professional Tools does not poll execution status](/Users/gw/Documents/polaris/app/routes/dashboard/support.patients.$patientId/professional-tools.tsx:122); completed/failed jobs remain Processing until reload. | Put patient-scoped execution polling and terminal revalidation in the shared panel. |
| FE-06 | P2 | [Completed professional reports hide the replacement action](/Users/gw/Documents/polaris/app/components/explore/his-export-card.tsx:147); HIS also labels an old result using the newest guideline date. | Display the artifact's own snapshot/source provenance, stale state and deliberate replacement action. |
| FE-07 | P2 | [Evidence-review API rejects every v5 assessment](/Users/gw/Documents/polaris/app/routes/api/patients.$patientId.trial-candidate-assessments.$assessmentId.evidence-reviews.ts:125) although staging v5 exposes review controls. | Implement v5 governed review/reassessment or intentionally disable the unsupported controls. |
| FE-08 | P2 | [Trial pagination replaces terminal null with the initial cursor](/Users/gw/Documents/polaris/app/components/dashboard/trials/clinical-trial-results-experience.tsx:1475), looping Load more or sending a cursor for the wrong filter. | Distinguish an absent server page from an authoritative null next cursor; invalidate obsolete requests. |

Wrong-patient upload, repeated preview reads and terminal pagination were reproduced with actual React components/router behavior and synthetic transport.

### Worker execution and artifact ownership

Detailed evidence: [Worker job review](/Users/gw/Documents/polaris/.scratch/codebase-review-2026-10-14/worker-jobs.md).

| ID | Priority | Defect and primary location | Proposed solution |
| --- | --- | --- | --- |
| W1 | P1 | [Deep Search recovery mistakes a fresh delivery for a duplicate](/Users/gw/Documents/polaris/workers/deep-search/index.ts:481), then pins completed intent against an unfinished report. | Use the canonical execution claim/attempt and terminalize only a genuinely completed result. |
| W2 | P1 | [Single-trial failure requires a nonexistent owner row](/Users/gw/Documents/polaris/workers/shared/llm-jobs/owner-terminalizers.ts:233), stranding canonical failure and refund. | Define owner/result/payment terminalization for this specific job type. |
| W3 | P1 | [An old trial-assessment error adopts a newer execution's guard](/Users/gw/Documents/polaris/workers/trial-matcher/current-assessment-consumer.ts:122) and fails/reschedules the replacement. | Retain and use only the original acquired claim; never acquire ownership in the error handler. |
| W4 | P1 | [Legacy result/payment writes precede canonical fencing](/Users/gw/Documents/polaris/workers/guideline/index.ts:377), so a rejected stale invocation has already corrupted owner state or settlement. | Fence every owner/result/payment mutation through the original claim and durable terminal intent; include retry effects. |
| W5 | P1 | [Patient education chooses snapshot creation order instead of the current head](/Users/gw/Documents/polaris/app/lib/services/pro-reports.server.ts:290). A → B → A reuse produces clinical output from obsolete B. | Use the authoritative snapshot-head reader and carry that identity through request keys and output provenance. |
| W6 | P2 | [Clinical-summary regeneration tries to reopen immutable terminal jobs](/Users/gw/Documents/polaris/app/routes/admin/patients.$patientId.tsx:580), clearing the summary while the trigger silently prevents dispatch. | Create a replacement job identity; preserve prior content until accepted replacement and check dispatch disposition. |
| W7 | P2 | [A late PDF failure overwrites a successful PDF key](/Users/gw/Documents/polaris/workers/pdf/data-loaders.ts:817). The existing artifact becomes undiscoverable. | Reuse completed PDFs and condition success/failure publication on current generation ownership. |
| W8 | P2 | [One poisoned terminal row aborts the entire recovery sweep](/Users/gw/Documents/polaris/workers/shared/llm-jobs/sweeper.ts:176), including unrelated pending dispatch recovery. | Isolate failures per job, persist actionable retry diagnostics, and run dispatch recovery independently. |
| W9 | P2 | [Clinical-summary cache identity omits language](/Users/gw/Documents/polaris/app/lib/services/clinical-summary.server.ts:17); the first viewer's language is reused for later viewers. | Persist and select summary variants by snapshot, prompt version and effective language. |

Seven execution/artifact findings have direct local reproductions. W8 is additionally established by the demonstrated whole-sweep failures and call ordering; W9 is established by the complete request/cache/worker dataflow.

### Case Refresh, notifications and payments

Detailed evidence: [Runtime reliability review](/Users/gw/Documents/polaris/.scratch/codebase-review-2026-10-14/runtime-reliability.md).

| ID | Priority | Defect and primary location | Proposed solution |
| --- | --- | --- | --- |
| RUN-01 | P1 | [Admission persists a state that recovery never scans](/Users/gw/Documents/polaris/workers/case-refresh/orchestrator.ts:194). Interruption before canonical linkage leaves the refresh queued forever. | Reconcile expired admitted phases using item/generation identity; attach existing jobs or safely resume dispatch. |
| RUN-02 | P2 | [The losing admission scheduler releases the winner's reservation](/Users/gw/Documents/polaris/workers/case-refresh/orchestrator.ts:299), defeating weighted capacity accounting. | Return and enforce lease ownership tokens; a failed item CAS must not release another invocation's lease. |
| RUN-03 | P2 | [Root failure ends the job but leaves Analysis Currentness refreshing](/Users/gw/Documents/polaris/workers/case-refresh/orchestrator.ts:836). Direct review/not-applicable outcomes have the same projection gap. | Apply all transitions to the current projection with revision guards and reconcile terminal projection drift. |
| RUN-04 | P1 | [New snapshots are skipped while an analysis is refreshing](/Users/gw/Documents/polaris/workers/case-refresh/snapshot-refresh.ts:23). Old work completes, but no replacement for the new evidence is ever scheduled. | Track desired snapshot/pending successor independently of execution and recover drift after terminal completion. |
| RUN-05 | P2 | [Reminder consumer marks sent without sending](/Users/gw/Documents/polaris/workers/notifications/index.ts:398). Email/SMS/push history reports fictitious delivery. | Implement durable channel delivery; expose only supported channels; require provider confirmation for sent. |
| RUN-06 | P2 | [Generic email cron claims report-attachment rows it cannot render](/Users/gw/Documents/polaris/app/lib/jobs/process-email-notifications.server.ts:236), marking recoverable report emails failed. | Assign delivery-kind ownership and provide attachment-aware durable redispatch/retry. |
| RUN-07 | P1 | [Payment retry budget exceeds the configured broker budget](/Users/gw/Documents/polaris/workers/payments/index.ts:554); no recovery covers already-enqueued pending or expired submitting rows. | Align retry budgets and recover durable execution progress using provider idempotency and bounded final settlement. |

All seven have direct local reproductions. Cloudflare's documented default of three retries is material to RUN-07; see [queue retry semantics](https://developers.cloudflare.com/queues/configuration/batching-retries/). This is a repository configuration conclusion, not a measurement of a live queue's dashboard overrides.

## Implementation plan

Keep changes small enough to validate each boundary, while sharing the necessary ownership rules.

1. **Patient context isolation:** fix FE-01 with an immutable upload submission context, then cover cached A → B navigation, retry and delayed HEIC conversion. Apply the common capability policy for FE-03. Fix FE-02 independently with a one-result/one-refresh contract.
2. **Execution ownership and recovery:** repair W1–W4 and W8, then RUN-01/RUN-02 around the shared canonical claim contract. Every callback retains its original execution identity; owner state, artifacts and payment effects obey it. Add crash/lease-handover tests through real consumer entrypoints. Use new identities for W6 instead of weakening terminal immutability. Repair RUN-07 with broker-budget and provider-idempotency tests.
3. **Clinical freshness and publication:** fix W5, RUN-03/RUN-04 and FE-06 together with explicit artifact/source provenance and desired-current-snapshot behavior. Audit timestamp-only readers, including the snapshot-drift SQL in `workers/case-refresh/orchestrator.ts:892-899`, against `patient_snapshot_heads`. Preserve old readable reports while replacements run. Add W7 generation-safe PDF publication and W9 language-specific summary variants.
4. **Notification and privacy contracts:** unify rendering/delivery ownership for SEC-02/SEC-05 and RUN-05/RUN-06. Add principal ownership for SEC-03 and source-artifact inventory for SEC-01 through additive migrations. Authenticate or remove SEC-04's external operational routes. Verify recipient-specific dedupe, deletion, reassigned addresses and attachment recovery end to end.
5. **Complete the visible workflows:** implement document pagination, professional execution polling and replacement state, v5 review parity, and terminal cursor handling (FE-04–FE-08). Exercise user actions through the real route/worker/status contract rather than isolated view models.

Existing-data recovery needs a separate, scoped plan after the code fixes: inventory admitted orphans, impossible terminal intents, terminal/refreshing projection mismatches, exhausted payments, failed attachment emails and orphaned professional artifacts. Preserve audit/payment history; do not bulk reopen terminal jobs. Wrong-patient upload remediation requires evidence-based identification of affected records, not automatic reassignment inferred only from filenames. This review performed none of those mutations.

## Verification

| Check | Result | Evidence |
| --- | --- | --- |
| `pnpm lint` | Passed, including i18n, D1 write model, module size and TypeScript | [Log](/Users/gw/Documents/polaris/.scratch/codebase-review-2026-10-14/lint.log) |
| Existing Vitest suite | **456 files passed; 3,040 tests passed; 2 files / 3 tests skipped** | [Log](/Users/gw/Documents/polaris/.scratch/codebase-review-2026-10-14/tests.log) |
| Production build | Passed | [Log](/Users/gw/Documents/polaris/.scratch/codebase-review-2026-10-14/build.log) |
| Production dependency audit | No known vulnerabilities reported | [Log](/Users/gw/Documents/polaris/.scratch/codebase-review-2026-10-14/dependency-audit.log) |
| Repository hygiene | Passed; 2,611 tracked files scanned | [Log](/Users/gw/Documents/polaris/.scratch/codebase-review-2026-10-14/repo-hygiene.log) |
| Built-route asset budgets | Passed for all six representative routes | [Log](/Users/gw/Documents/polaris/.scratch/codebase-review-2026-10-14/route-budgets.log) |
| Isolated review probes | **22 passed across 6 files** | [Log](/Users/gw/Documents/polaris/.scratch/codebase-review-2026-10-14/audit-probes.log) |

The local pnpm launcher attempted an automatic dependency reinstall on the first invocation; it was bypassed using `--config.verifyDepsBeforeRun=false`. Dependencies and lockfile were not changed. The baseline suite ran through the installed Vitest binary. The three skipped tests are live auth/provider integration tests.

Reproduce all review probes without adding them to the ordinary test suite:

```bash
pnpm --config.verifyDepsBeforeRun=false exec vitest run \
  --config .scratch/codebase-review-2026-10-14/vitest.audit.config.ts
```

**These probes assert the current defective behavior. Passing means the reproduction succeeded, not that the bug is fixed.** Keep them as review evidence; write desired-behavior regression tests when implementing the fixes. They use the actual migration chain and production functions/components with isolated sql.js, in-memory storage and mocked external transports. They do not prove behavior of live D1/R2/providers or a deployed Cloudflare Access policy.

## Coverage and limits

The source inventory includes 847 app files, 163 Worker files, 465 test files and 52 script files; deployment topology has 19 root Wrangler targets plus a maintenance-backfill config. Review covered that topology and traced the highest-risk authentication, patient context, upload, asynchronous analysis, retry/payment, artifact, read-model, polling, notification and deletion paths. Current docs were used as the behavior reference; historical plans were checked against source rather than accepted as current truth. Each slice report records its coverage and rejected hypotheses.

This was a broad, source-based review with targeted reproductions, not a line-by-line proof of every file or a clinical validation of generated medical content. No production/staging requests, real emails/payments, deployment, remote migration or patient-data inspection were performed. Browser/device E2E, live provider behavior and external access-policy verification remain release-validation work. No finite review can establish that every possible issue has been found.

**Axis totals:** Standards — 5 findings, all P2, with clinical-data retention/account-identity exposure the highest-impact concerns; Spec — 24 findings (10 P1, 14 P2), with wrong-patient file assignment the most serious observed behavior.
