# Polaris codebase review and remediation plan

**Reviewed:** `c35382d92e77fffc61125c3afe25f086067aaa9b`, clean starting checkout. **Date:** October 12, 2026, America/Los_Angeles.

This was a repository-wide review, not a branch diff. The highest-impact findings concern unauthorized R2 deletion, destructive account-deletion failures, stale clinical state, lost asynchronous work, and omitted message/report content. Current docs supplied the behavior contracts; historical delivery plans were not treated as current specifications.

**Result: 30 actionable findings — 11 P1, 18 P2, 1 P3 — plus five separately scoped tooling/operational observations.** Standards has 8 findings; Spec has 22. The detailed reports retain evidence and limits for each one.

Findings are separated into the code-review skill's Standards and Spec axes. Priorities mean **P1: fix urgently** and **P2: fix in a planned near-term change**; they are supported by a concrete trigger, not a hypothetical worst case. Tooling and observability gaps are reported separately from application defects. No claim is made that a finite review of this codebase can discover every issue.

## Remediation status

Resolved in `79fcd15c` and deployed to production after explicit approval of
export schema `structured_allowlist_v2`. Migrations 0078–0085 and all 19 Workers
are live. Final verification: 3,040 tests passed (three existing skips), 20 live
HTTP checks passed, and post-deployment database checks were clean.

See [the remediation work log](REMEDIATION.md) and
[production release receipt](../../docs/validation/code-review-production-release-2026-10-12.md)
for implementation evidence and verification limits. The findings and archived
bug-observation probes below preserve the original review baseline. Repository
branch protection, synthetic staging browser credentials, and broader live
qualification remain the external follow-ups recorded in those documents.

## Standards axis: shared UI and interaction review

**8 findings: 3 documented UI-contract breaches and 5 functional defects discovered while reviewing shared UI. No subjective code-smell-only findings.** Complete evidence, source locations, fixes and validation: [Standards report](standards.md).

| ID | Priority | Issue | Proposed solution |
| --- | --- | --- | --- |
| S1 | P1 | [Markdown task-list instructions disappear](/Users/gw/Documents/polaris/app/components/ui/markdown-renderer.tsx:288) because the renderer returns at the checkbox token. | Append the checkbox and continue rendering all subsequent tokens; test complete text and nested lists. |
| S2 | P1 | [Long conversations load the oldest messages](/Users/gw/Documents/polaris/app/lib/services/messaging.server.ts:404), hide new replies, prepend pages in the wrong order and mark unseen replies read. | Fetch latest messages first, use stable before-message cursors, reverse for display and mark only the visible read boundary. |
| S3 | P2 | [Old polling responses reach the new resource's callback](/Users/gw/Documents/polaris/app/lib/hooks/use-targeted-polling.ts:129). | Abort and invalidate requests when URL/enabled identity changes; scope callbacks to their request generation. |
| S4 | P2 | [Conversation profile/archive/block actions do nothing](/Users/gw/Documents/polaris/app/components/messaging/redesign/conversation-view.tsx:200). | Connect supported actions to authorized routes and remove unsupported controls. |
| S5 | P2 | [Message polling misses deletion/read-state changes](/Users/gw/Documents/polaris/app/lib/services/messaging.server.ts:772). | Poll a server-issued mutation version instead of latest-message creation time. |
| S6 | P2 | [Message deletion announces success before the response](/Users/gw/Documents/polaris/app/components/messaging/message-actions-menu.tsx:57). | Retain pending/error state and announce success only after confirmed deletion. |
| S7 | P2 | [Task completion ignores refreshed props and failed optimistic updates](/Users/gw/Documents/polaris/app/components/todos/todo-item.tsx:46). | Derive settled state from the authoritative task; maintain a separate pending value and reconcile failures. |
| S8 | P2 | [Messaging actions have unnamed buttons and invisible keyboard focus](/Users/gw/Documents/polaris/app/components/messaging/redesign/message-bubble.tsx:84). | Add localized accessible names and focus-within visibility; test actual keyboard interaction. |

## Spec axis: access control, clinical state, and operations

### Web and account behavior

**11 confirmed findings.** Full evidence: [Web and authorization report](web.md).

| ID | Priority | Issue | Proposed solution |
| --- | --- | --- | --- |
| WEB-01 | P1 | [A View caregiver can delete a patient's R2 document via avatar metadata](/Users/gw/Documents/polaris/app/lib/auth/auth.server.ts:252). | Authorize avatar keys against immutable owner identity in every read/delete path; restrict raw auth image updates. |
| WEB-02 | P1 | [Account deletion erases clinical files before D1 rejects deletion](/Users/gw/Documents/polaris/app/lib/auth/auth.server.ts:186) for resolution-history/proxy foreign keys. | Use a durable erasure workflow with explicit audit/proxy disposition, a saved artifact manifest, and a safe relational transition before irreversible cleanup. |
| WEB-03 | P1 | [Successful account deletion leaves generated clinical PDFs in R2](/Users/gw/Documents/polaris/app/lib/services/account-data-deletion.server.ts:45). | Inventory every artifact family before cascading row deletion; process the manifest through durable cleanup. |
| WEB-04 | P2 | [First-time caregiver invitations prevent normal credential signup](/Users/gw/Documents/polaris/app/lib/services/caregiver-access.server.ts:110). | Separate invitations from auth identities or securely provision credentials for verified invited placeholders. |
| WEB-05 | P2 | [Backslashes bypass the same-origin redirect check](/Users/gw/Documents/polaris/app/lib/auth/redirects.ts:16). | Parse against an allowed origin, reject backslashes/control characters and return only normalized local paths. |
| WEB-06 | P2 | [Public upload tokens survive proxy deletion](/Users/gw/Documents/polaris/app/lib/services/managed-patient-upload-link.server.ts:183). | Revoke links and check current patient/owner/ownership validity again in atomic upload claims. |
| WEB-07 | P2 | [Confirmed Manage caregivers cannot use Assistant](/Users/gw/Documents/polaris/app/routes/api/chat.ts:165) despite the granted capability. | Use the central assistant.use policy for granted and proxy patients, and expose the scoped interactive workspace. |
| WEB-08 | P2 | [Uploaded avatars return 404](/Users/gw/Documents/polaris/app/routes/images.ts:26) because the stored cache query differs from the requested key. | Separate canonical owned avatar keys from cache versions while preserving WEB-01's authorization fix. |
| WEB-09 | P2 | [Account reauthentication redirects are swallowed](/Users/gw/Documents/polaris/app/routes/settings/account.tsx:109), and auth layout blocks signed-in reauthentication. | Rethrow redirect Responses and explicitly support authenticated reauthentication with a safe return path. |
| WEB-10 | P2 | [Password changes discard the replacement session cookie](/Users/gw/Documents/polaris/app/routes/settings/password.tsx:45). | Forward Better Auth response Set-Cookie headers so the initiating browser receives the new session. |
| WEB-11 | P3 | [Recovered public uploads omit promised receipt reference/time](/Users/gw/Documents/polaris/app/routes/api/managed-patient-upload-links.$token.recovered-reports.ts:169). | Return the same external receipt schema as ordinary public uploads. |

### Clinical execution and currentness

**5 confirmed findings.** Full evidence: [Runtime report](runtime.md).

| ID | Priority | Issue | Proposed solution |
| --- | --- | --- | --- |
| R1 | P1 | [Stale attempts mutate report owners before their guard is checked](/Users/gw/Documents/polaris/workers/shared/llm-jobs/terminalizer.ts:229); payment effects also precede rejection. | Claim a durable guarded terminal intent before effects; fence owner/payment writes and resume interrupted settlement idempotently. |
| R2 | P1 | [An old completion overwrites a newer current artifact](/Users/gw/Documents/polaris/workers/case-refresh/orchestrator.ts:631). | Separate historical provenance from current projection and condition promotion on refresh revision and snapshot/release ownership. |
| R3 | P1 | [Clinical state A→B→A leaves B selected as latest](/Users/gw/Documents/polaris/app/lib/services/patient-context.server.ts:189). | Maintain one durable current-snapshot pointer or occurrence revision, separate from reusable immutable content identity. |
| R4 | P2 | [A crash after document completion skips snapshot refresh permanently](/Users/gw/Documents/polaris/workers/doc/index.ts:902). | Persist snapshot/outbox work before terminal document completion; clear it only after snapshot and event publication. |
| R5 | P2 | [Three observations of a pending PDF permanently fail the refresh](/Users/gw/Documents/polaris/workers/case-refresh/orchestrator.ts:707). | Model PDF readiness as a nonterminal dependency with its own durable success/failure outcome. |

### Payments, research and platform limits

**6 confirmed findings.** Full evidence: [Operations report](operations.md).

| ID | Priority | Issue | Proposed solution |
| --- | --- | --- | --- |
| O1 | P1 | [Research export copies timeline titles without redaction](/Users/gw/Documents/polaris/app/lib/services/patient-data-export.server.ts:191), retaining identifiers in persisted export data. | Apply a validated, allowlisted transformation to every exported free-text field; validate the enabled release against leakage fixtures. |
| O2 | P1 | [Payment batches become pending before enqueue and cannot recover missed dispatch](/Users/gw/Documents/polaris/app/lib/services/payment-batches.server.ts:209). | Persist dispatch intent/acknowledgement and sweep pending/building batches independently of unassigned ledger rows. |
| O3 | P2 | [Terminal payment parents leave pending items unrepaired](/Users/gw/Documents/polaris/workers/payments/index.ts:387). | Resume finalization from the persisted provider result and reconcile children before declaring completion. |
| O4 | P2 | [Export retries cannot reclaim failed or abandoned processing jobs](/Users/gw/Documents/polaris/workers/exports/index.ts:204). | Add retryable state, leases and recovery; use job-keyed idempotent export/audit/reward writes. |
| O5 | P2 | [15 new cohort matches exceed D1's 100-parameter limit](/Users/gw/Documents/polaris/app/lib/services/cohort-matcher.server.ts:217); payout ID lists are also unbounded. | Chunk inserts and list queries by parameter count, and bound/resume scheduled work. |
| O6 | P1 | [Payment messages are acknowledged before terminal state persists](/Users/gw/Documents/polaris/workers/payments/index.ts:517). | Persist terminal state and an idempotent dead letter before acknowledging; retry persistence failures. |

## Verification and operational observations

| Check | Result |
| --- | --- |
| Full lint (Biome, locale checks, D1 write-model, module size, TypeScript) | Passed |
| Production build | Passed |
| Full baseline Vitest suite | **16 failed, 2,971 passed, 3 skipped**; 4 failed files, 443 passed, 2 skipped |
| Reproduction evidence | **44 checks passed across 8 local suites**, including 27 bug-observation probes; these demonstrate current defects |
| Repository hygiene | Passed; 2,446 tracked files scanned |
| Production dependency audit | **Failed:** 28 advisories: 1 critical, 8 high, 13 moderate, 6 low |
| Built route-size budget | **Failed:** CSS 32,806 gzip bytes versus 32,768 allowed; JavaScript ceilings passed |

The 16 baseline test failures all lack i18n context in four component suites. A representative failure reproduces alone; the app root does provide the context. Repair their shared test render setup, retaining the behavioral assertions. See [baseline test log](tests.log).

The dependency advisory counts do **not** establish exploitability in deployed Workers. The critical `shell-quote` advisory affects the version pinned by an old override; update that override and other affected dependency parents, then rebuild, audit and test. See [audit log](dependencies.log) and G1 in the operations report for maintainer references and patched versions.

The CSS failure is 38 bytes over budget, so it is a concrete gate failure rather than evidence of a large UX slowdown. Reduce the CSS or explicitly justify a changed budget. See [route-budget log](route-budgets.log).

Two additional configuration observations require follow-through: the checked-in GitHub workflow runs only on manual release dispatch (no automatic pull-request gate), and all 19 Workers enable logs but omit the separate traces setting. External CI settings were not inspected. The latter is a Workers best-practice recommendation, not a proved application defect. G4/G5 in the operations report provide scoped solutions.

## Remediation work packages

1. **Storage ownership and deletion integrity:** fix avatar ownership validation and the account-deletion state machine together. Capture an exhaustive durable artifact manifest, resolve retention/FK policy before erasure, revoke access, and perform resumable object deletion. Test raw auth endpoints as well as page actions.
2. **Clinical state integrity:** implement guarded terminal settlement, current-artifact promotion and a single current-snapshot selection seam. Reproduce stale attempts and reordered events deterministically. Preserve historical artifacts and payment auditability.
3. **Durable asynchronous recovery:** make document snapshot follow-up, payment dispatch/finalization, export execution and PDF dependencies resumable. Inject interruption after each persistent write. Keep provider, export and financial side effects keyed to durable identities.
4. **Research export and D1 scaling:** close the demonstrated free-text leak, review the complete export schema, chunk queries within D1 limits and enable realistic limits in relevant fixtures.
5. **Shared UI and account journeys:** preserve Markdown content, correct messaging pagination/read state, reconcile optimistic tasks and polling, complete accessible actions, and repair invitation/reauth/password/caregiver flows.
6. **Restore release confidence:** update vulnerable dependencies, repair the four render suites and CSS budget, then run all standard gates. Add automatic CI and authenticated synthetic journey checks in the authorized environment; validate concurrent job and deletion behavior in the Workers runtime before release.

Each detailed finding specifies the precise regression cases needed. Avoid a broad refactor as a substitute for fixing these invariants; keep fixes in reviewable changes with focused behavior tests. The review does not modify application code, deploy, change secrets or migrate live data.

## Coverage and reproducibility

Inventory: 2,446 tracked files, including 839 under `app`, 163 under `workers`, 455 under `tests`, 52 tracked operational scripts, 76 config files and 138 migration/meta files. Much of that inventory is generated metadata or dictionaries; counts do not mean every line was manually read. Four review passes used repository-wide searches and targeted end-to-end source traces, with deeper inspection of shared authorization, storage, financial, job, snapshot, report and UI seams. Detailed reports list inspected areas and excluded claims.

Local execution used the pinned pnpm through `corepack pnpm`; the environment's fallback `pnpm` initially attempted dependency maintenance and aborted. No dependency installation was performed. Test fixtures apply repository migrations to isolated SQL.js databases. Fault probes use synthetic identities/content, mocked bindings/providers and real application interfaces.

Reproduction sources are retained as text under [probes](probes/) so tests that assert today's bugs do not enter normal test discovery. Run them locally with:

```sh
node .scratch/code-review-2026-10-12/run-probes.mjs
```

The runner materializes temporary tests, executes the installed Vitest, and removes them afterward. A passing probe demonstrates the current defect; invert its assertions when turning it into a permanent regression test. Final combined output is in [reproductions.log](reproductions.log).

Not performed: live production/staging inspection, authenticated browser end-to-end/accessibility audit, load testing, real provider/payment calls, remote migrations, independent clinical validation, or proof of runtime reachability for every dependency advisory. No exhaustive guarantee is possible; these findings are the verified result of this repository-wide pass.

Axis totals: **Standards 8** (highest priority P1: lost checklist/message content); **Spec 22** (highest priority P1: authorization/data-loss and stale clinical-state defects). Operational observations G1–G5 are counted separately.
