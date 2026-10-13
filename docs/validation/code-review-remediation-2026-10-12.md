# October 12 review remediation

Scope: the 30 findings and five operational observations in
[the repository review](../../.scratch/code-review-2026-10-12/REVIEW.md).
Implementation validation is recorded below. Production rollout was authorized
after the operator explicitly approved `structured_allowlist_v2`: "export schema
approved. apply migration and deploy". Deployment evidence is recorded in the
[production receipt](code-review-production-release-2026-10-12.md).

| Findings | Implementation | Regression evidence |
| --- | --- | --- |
| S1 | Continue rendering tokens after Markdown checkboxes | Nested tasks, text, and inline formatting |
| S2 | Newest-page loading, stable cursor pagination, retained-history reconciliation, scroll anchoring, delivered-ID read marking | 225 tied-timestamp messages across three pages; unread IDs preserved |
| S3 | Invalidate and abort polling on URL/enabled changes | Late responses ignored after resource change and disabling |
| S4 | Wire archive/unarchive; remove unsupported profile/block actions | Real menu interaction and authorized service actions |
| S5 | Poll database mutation versions | Same-second read, delete, and archive changes |
| S6 | Keep deletion pending/errors visible; toast on server success | Real confirmation dialog, failure, and successful retry |
| S7 | Derive settled task state from props and pending state from submitted input | Revalidation, failure rollback, and pending input |
| S8 | Localized names and focus-within visibility | Keyboard interaction with actual menu primitives in Spanish |
| WEB-01, WEB-08 | Immutable avatar ownership for writes/reads/deletes; canonical query-free keys | Raw auth rejection, malicious legacy metadata, and owned avatar loading |
| WEB-02, WEB-03 | Atomic relational deletion plus durable artifact manifest; safe retention conflict | Saved PDF purge; audit conflict preserves credentials, rows, and objects |
| WEB-04 | Invitations independent of auth identities; verified-email binding | Raw signup, credential creation, no pre-verification grant, pending View after verification |
| WEB-05 | Reject backslashes/control characters; normalize same-origin paths | External redirect regression |
| WEB-06 | Revoke invalid upload links and atomically recheck patient/owner validity | Deleted proxy cannot resolve or claim a saved token |
| WEB-07 | Central Assistant capability policy and interactive scoped workspace | Manage authorization, proxy guards, and existing thread isolation suites |
| WEB-09 | Preserve freshness redirects and allow signed-in reauthentication | Raw stale-session redirect and auth layout |
| WEB-10 | Forward replacement session headers | New password cookie resolves a valid session; prior session revoked |
| WEB-11 | Return public receipt reference/time without internal document/batch IDs | Recovered upload route assertions |
| R1 | Guarded durable terminal intent before owner/payment effects | Stale attempt rejection; existing interrupted settlement tests |
| R2 | Fence current projection promotion by item, revision, snapshot, and release | Late completion preserves newer artifact; valid current completion publishes |
| R3 | Durable current-snapshot pointer with revision guard | A→B→A returns A |
| R4 | Persist snapshot follow-up marker at document completion | Scheduled snapshot/event repair |
| R5 | Wait for asynchronous PDF without burning analysis retries | Repeated pending PDF followed by successful completion |
| O1 | Omit narratives and allowlist all research text fields; explicitly approve schema v2 | Persisted payload leakage fixture; release config invariant |
| O2 | Recover durable payment dispatch intent | Interrupted building/pending batches enqueue without duplicate membership |
| O3 | Repair terminal payment children from saved provider outcome | Submitted-parent replay |
| O4 | Export execution leases, retries, job-keyed export/audit/reward writes | Transient retry, abandoned processing reclaim, duplicate delivery |
| O5 | Parameter-bounded queries and durable scheduled checkpoints | 160 cohort profiles and 225 reward entries under enforced 100-parameter limit |
| O6 | Durable terminal state/dead letter before acknowledgement | Injected persistence failure leaves message unacknowledged |
| G1 | Update vulnerable dependencies and overrides | Production dependency audit clean |
| G2 | Shared test renderer with real i18n context | Four previously failing suites; Spanish interaction coverage |
| G3 | Scope Tailwind scanning to app sources | Existing route budgets pass; no increased limits |
| G4 | Automatic PR verification and separately gated synthetic staging browser job | Workflow configuration; staging execution remains external |
| G5 | Explicit one-percent trace sampling in all 19 Workers | Wrangler configuration and build validation |

## Verification

The original archived probes passed all 44 bug-observation checks before edits.
Permanent regression tests now assert the corrected behavior. Local Wrangler
applied the complete migration chain through `0085` against an isolated D1
runtime. In particular, artifact capture uses separate bounded SELECT statements
to stay within D1's compound-select limit.

The final release suite passed 3,040 tests with three existing skips across
456 passing files. It includes the additional conversation-history regression
previously verified in the 11-test focused UI run.
Lint/typecheck, production build, route budgets, and the production dependency
audit passed. The local D1 smoke check captured a generated PDF while excluding
a malicious avatar reference.

Final gate results are recorded in the adjacent
[work log](../../.scratch/code-review-2026-10-12/REMEDIATION.md).

## Rollout constraints

Apply migrations before deploying new code. Existing restrictive audit, Clinical
Rework, and proxy ownership references intentionally require a retention/transfer
review before account deletion. No retention rule was removed. The locale-aware
account route explains that the account and files remain intact.

The operator approved the new research export schema on 2026-10-12; its
checked-in release flags are enabled. Leakage tests are not a regulatory
certification. Trace sampling takes effect with deployment. Branch protection
and synthetic staging credentials were not changed remotely.

Live authenticated browser journeys, distributed Worker interruption/load tests,
and real payment-provider behavior remain deployment qualification steps. Local
service, raw-auth, UI, migration, and queue tests use synthetic data and mocked
external bindings.
