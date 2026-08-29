# Production stabilization and Molecular Tumor Board recovery

Dates: 2026-08-28 through 2026-08-29

Environment: Cloudflare production, with repository and local-test validation

Scope: a dated delivery and operational-evidence record for two days of
analysis-runtime stabilization, analytics retirement, clinical-history rework
tooling, run-all v2 canary preparation, and the production Molecular Tumor
Board incident and UI recovery. Current documentation and executable code
remain authoritative; this file records what was delivered and observed.

## Outcome

- Hardened provider output contracts, refund handling, run-all child outcome
  classification, legacy/canary behavior, and immediate polling reconciliation.
- Retired the five standalone Analytics Workers and retained
  `polaris-analytics` as the sole analytics deployment and schedule owner. See
  [Analytics retirement validation](analytics-worker-retirement-2026-08-28.md).
- Added resumable clinical-history rework inventory/archive/regeneration
  infrastructure and append-only compensation for historical charged failures.
- Corrected the production app D1 binding and made production remediation
  scripts bounded, serialized where required, and explicit about failures.
- Set the production run-all v2 canary to five percent after the readiness and
  recovery changes.
- Diagnosed and fixed an MTB managed-patient route 500 caused by unbounded R2
  artifact fan-out.
- Changed terminal MTB retry from an invisible no-op into a new durable
  replacement generation while preserving terminal history and payment audit.
- Restored visible, accessible queued/processing UI for V2 reports whose
  completed manifest does not exist yet.
- Replaced the MTB desktop split pane with a compact generation card followed
  by a full-width report surface.

## August 28 delivery sequence

| Commit | Delivery |
| --- | --- |
| `bb3799b2` | Hardened analysis output contracts and refunds. |
| `437ee095` | Documented analysis recovery and release checks. |
| `995ada8e` | Retired legacy analytics Workers and dead code. |
| `6b76d238` | Recorded analytics retirement and production evidence. |
| `86310c77` | Made run-all orchestration recoverable and resilient. |
| `c224877b` | Modernized legacy run-all behavior during the v2 transition. |
| `0a9de938` | Re-resolved clinical artifacts safely, added rework state, and accepted transitional report contracts. |
| `51404f32` | Corrected snapshot-backfill environment targeting. |
| `a55d5ede` | Bound the production app to the production D1 database. |
| `50ff1f9b` | Verified append-only MTB compensation ledger results. |
| `d67cd995` | Surfaced D1 remediation failures. |
| `3f26094a` | Bounded production clinical-rework inventory queries. |
| `f56c26c6` | Serialized production inventory queries. |
| `124a60ab` | Inventoried guideline generation units. |
| `e6a87362` | Archived original clinical-rework rows to R2 with checksums. |
| `425c2736` | Set the production run-all v2 canary to five percent. |
| `1c1ca466` | Reconciled run-all polling immediately after observed state changes. |

These commits touched the report contracts, job runtime, rework schema and
scripts, operations documentation, Wrangler configuration, deployment tests,
and focused clinical/runtime tests. The analytics-specific destructive actions
and production release receipt remain documented separately.

## August 29 MTB incident

### Reported symptoms

An authorized managed-patient MTB route returned HTTP 500 for both hard page
loads and the React Router `.data` request. The page also exposed a historical
manifest-version validation message. After the route loaded, Generate Report
submitted successfully but appeared to do nothing. During generation there was
no visible processing surface, and the completed desktop report was constrained
by a two-column layout.

### Diagnostic evidence

- Other managed-patient routes for the same authorized session returned 200,
  isolating the failure to the MTB leaf route.
- The patient-name and task-loading boundaries completed successfully.
- The source loader read 22 ready documents and 22 latest insight revisions,
  then failed during an R2 artifact read.
- All 44 referenced R2 objects were individually readable and totaled about
  0.07 MiB, ruling out missing objects and memory pressure.
- The old source loader used an unbounded `Promise.all`; each document could
  open two R2 reads. A regression fixture enforcing six concurrent reads
  reproduced the failure with eight artifact-backed documents.
- The historical failed prompt-6/schema-2 task predated the transitional
  manifest-compatibility fix. A differential probe failed with the exact old
  validation message before `0a9de938` and passed on current code.
- The Generate POST returned 200 but created no task because the existing
  legacy task and canonical `llm_jobs` row were both terminal failed. The
  canonical claimability guard correctly refused to reopen terminal history,
  but the service returned the old failed task instead of creating a
  replacement.
- The V2 report workspace received a current prompt/schema pair with a null
  manifest during queued/processing work. It rendered the unsupported-version
  branch before mounting the existing MTB processing placeholder.

### Root causes and fixes

1. **Unbounded R2 fan-out.** Source discovery now resolves three documents at
   a time. With at most two artifact reads per document, the request stays at
   or below six simultaneous R2 reads.
2. **Terminal retry no-op.** An active/claimable task is still reused. A
   terminal canonical job now causes a new task, report, payment, canonical
   job, generation key, and queue message to be created with a retry-suffixed
   identity. The original failed task and refund are unchanged.
3. **Pending viewer interception.** `VersionedAnalysisReportWorkspace` accepts
   an explicit pending state and renders the caller's pending viewer before
   completed-manifest validation. Completed malformed or unsupported reports
   remain fail-closed.
4. **Missing accessible status.** The MTB queued/processing placeholder is a
   polite atomic `role="status"` live region and retains reduced-motion support.
5. **Constrained desktop report.** The shared split-pane class was removed from
   the MTB route. Generation controls remain compact above a full-width report.

## Payment and durable-state evidence

The historical failed task remained terminal with its nine-credit payment
marked refunded. After the retry fix, one Generate action created a distinct
replacement identity. Its application task, report row, and canonical job
advanced from queued to processing to completed. The replacement payment moved
from reserved to charged, and a non-empty report body was persisted with no
terminal error.

No production row was manually reset, deleted, or rewritten. No migration,
secret change, release-flag change, or queue reconfiguration was required for
the August 29 fixes.

## Production deployment receipt

August 29 used intentional app-only deployments because Worker interfaces,
bindings, queues, and schema remained compatible.

| App version | Purpose and observation |
| --- | --- |
| `25435671-0129-4251-b6c6-e61a524c2527` | PHI-safe loader-boundary diagnostic; isolated source loading. |
| `6a6f0c45-1bdf-49ab-b50c-146045653f9c` | Deeper source diagnostic; isolated the failing artifact-read stage. |
| `3e09f8fb-7c11-46b3-a8ec-df8d01b51db2` | Clean bounded-R2 fix; hard page and `.data?view=simple` requests both returned 200. |
| `f82a2b7b-db12-41bd-af7a-63b0a54c462a` | Terminal replacement-generation fix; replacement completed successfully. |
| `2a973cd2-c0da-4d0f-ae3c-12d90423f228` | Pending V2 status surface and accessible live-region fix. |
| `afffedc8-74c2-4139-a4e8-0f4d38cd54bd` | Single-column, full-width MTB report layout. |

All temporary `[DEBUG-mtb500]` instrumentation was removed before the clean
runtime deployments. One upload attempt received a transient Cloudflare OAuth
authentication error before version creation; retrying the already-built
bundle succeeded.

## Verification

| Check | Result |
| --- | --- |
| Bounded R2 regression | Failed before the fix with `r2_connection_limit`; passed after limiting resolution to three documents. |
| Terminal replacement regression | Failed before the fix by returning the original task ID; passed with a distinct queued replacement identity. |
| Pending workspace regression | Failed before the fix by rendering the newer/unsupported-format warning; passed by rendering the pending viewer. |
| Accessible processing regression | Failed before the fix because no `status` role existed; passed with `aria-live="polite"`. |
| Full-width layout regression | Failed while the split-pane constant remained; passed after the single-column flow replaced it. |
| MTB service plus managed authorization | Passed: 2 files, 32 tests. |
| Report workspace, MTB UI, route defaults, service, and authorization | Passed: 5 files, 58 tests. |
| Responsive/report layout set | Passed: 5 files, 34 tests. |
| `pnpm lint` | Passed, including Biome, i18n coverage, D1 write-model, module-size, React Router type generation, and TypeScript; existing warning-only diagnostics remained. |
| `pnpm test` | Passed: 385 files and 2,500 tests; 2 files and 3 tests skipped by existing integration/live-test controls. |
| Production build | Passed after each clean runtime/UI change. |
| Production route verification | Hard document request and `.data?view=simple` returned 200 on the bounded-reader version. |
| Replacement execution | Completed across legacy task, report, canonical job, and payment state. |
| Debug cleanup | No runtime/test `[DEBUG-mtb500]` instrumentation or live tail/test processes remained; this receipt retains the tag only as historical evidence. |

The final documentation/source state also passed `pnpm build` after the shared
bounded-concurrency and MTB generation-identity helpers were extracted to keep
the frozen production module-size baselines unchanged.

## Recovery and follow-up

The August 29 app fixes are compatible forward changes. If an app rollback is
required, use the previous immutable app version rather than changing D1 rows.
Rolling back the bounded reader or replacement-generation behavior can restore
the original 500 or retry no-op for high-document-count patients.

Future MTB progress enhancements require durable phase/progress data; the
current contract intentionally exposes only queued, processing, completed, and
failed. Do not synthesize a percentage or ETA from elapsed time.
