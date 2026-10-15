# Planning and prerequisite remediation

Historical implementation evidence recorded before deployment. For the final
status and later runtime fixes, see the [resolution ledger](RESOLUTION.md) and
[staging/production release record](../../docs/validation/clinical-pipeline-audit-production-release-2026-10-14.md).

Implemented ORCH-01, ORCH-02 and ORCH-03 in this checkout. No deployment or
production recovery was performed.

- **ORCH-01:** The parent persists an append-only planning command before any
  child writes. It includes the requested dependency closure, snapshot and
  release identities, original actor/billing owner/role, and a pinned output
  language. Planning and initialized revisions form the admission gate. Request
  retries and cron recreate items, payments, projections, reviews and edges
  idempotently before publishing initialization. Item claims repeat the gate
  atomically. An interrupted initializer can overlap cron without duplicate
  payments or resetting already executing items.
- **ORCH-02:** A larger request appends its complete closure under a revision
  guard. Existing family billing intents are retained; newly added families use
  the extending request's intent. Every accepted request key is durable and
  remains associated with the same refresh after completion. Unfunded extensions
  cancel their new items while preserving existing executions and payments.
- **ORCH-03:** Second opinion resolves its own guideline-analysis dependency
  edge and exact result ID. It verifies patient, snapshot, guideline, language,
  release, policy, model and report versions before dispatch. Payloads carry the
  pinned analysis ID and GA contract versions; the second-opinion consumer uses
  those versions and rejects a snapshot mismatch. Newer unrelated results never
  replace the prerequisite.

Payments retain their item/retry identity throughout dispatch; canonical Workers
settle the payment through the matching current execution generation. This
closes a duplicate-charge window when one initializer resumes after another has
already dispatched the item.

Migration `0091_case_refresh_planning.sql` is required. Old parents with a final
`refresh_planned` event are considered initialized. Old partial parents without
that evidence remain blocked with `planning_command_missing`; cron cannot
recover an original family selection that was never persisted. An authorized
request must supply it. The read-only inventory and recovery procedure are in
[Case Refresh planning recovery](../../docs/operations/case-refresh-planning-recovery.md).

Verification includes database-backed public requests, interruption immediately
after every durable planning write, recovery through requests and the real cron
reconciler, simultaneous admission during initialization, concurrent overlapping
extensions, a recommendation waiting for review, stable language despite profile
changes, unchanged payment identity after dispatch, an unfunded paid extension,
worker settlement, competing prerequisite languages/guidelines/versions and a
mismatched canonical release. Existing Case Refresh and payment tests were
updated only where fixtures now need to express a published plan or exact
prerequisite rather than an incomplete parent/global latest analysis.

Checks completed:

- Installed Vitest binary: `tests/case-refresh*.test.ts`,
  `tests/clinical-pipeline/planning-recovery.test.ts`, and
  `tests/payment-finalization.shared.test.ts`: **13 files, 48 tests passed**.
- Final legacy-gate regression rerun: **7 tests passed**.
- Installed TypeScript compiler: `tsc --noEmit --pretty false`: **passed**.
- Biome on the 14 changed implementation/test files: **passed**.

Use installed binaries or the repository's pnpm dependency-verification override
in this workspace; plain `pnpm exec` attempted an automatic dependency install
and aborted without a TTY. No dependency files were changed for this slice.

Integration follow-up:

- Extracted durable plan materialization to
  `app/lib/services/case-refresh-planning.server.ts`, preserving the public
  service interface and keeping both modules within the size gate.
- Registered migrations 0090–0092 in the Drizzle journal and generated chained
  snapshots from the current schema. Added the dirty-head retry index to the
  schema to match 0090. Metadata tests: **21 passed**.
- Added the bounded SELECT-only
  `scripts/clinical-pipeline-audit-inventory.mjs`, with **3 database-backed
  synthetic tests** for cohort selection, malformed metadata, pagination,
  cutoff/kind filtering, cursor escaping and output privacy.
- Added [rollout and historical review](../../docs/operations/clinical-pipeline-audit-rollout.md),
  including the coordinated 0092 writer cutover, font/PDF delivery requirements,
  limitations of candidate inventories and preservation of historical uncertainty.
- Updated the existing runtime recovery fixture to represent initialized
  parents/items; its **8 tests passed**. No production queries, deployments or
  historical repairs were performed.

DS03 integration follow-up (document attempt publication):

- Extracted `workers/doc/attempt.ts` and `insight-publication.ts`. Both ordinary
  ingestion and multipage recovery capture the document revision before claiming
  work, CAS into processing, and fence insight inserts/upserts, progress, terminal
  state, failure, retry bookkeeping and manual-review writes by the current
  attempt, document revision and latest job. Active publication also requires a
  processing claim, so a revoked/requeued attempt cannot publish before the next
  delivery increments the attempt counter.
- Insight artifacts use attempt-specific unique keys. Supersession retains
  earlier insights and source bytes for historical resolution. A losing pointer
  write removes only its own newly staged bytes; an ambiguous database error
  retains them because the pointer might have committed.
- Structured persistence accepts the captured document revision instead of
  authorizing an old attempt against a fresh read of a manual editor's revision.
  The worker requires its processing claim inside each fact write. Snapshot
  publication uses its own head CAS; only its job bookkeeping uses the document
  claim scope, avoiding an obsolete scope that could prevent head repair.
- Database-backed interleavings run two real queue deliveries against the same
  job. They cover late pointer publication, failure and manual-review status for
  both ingestion paths, manual claims before successor job insertion at two
  publication boundaries, and revocation without an attempt increment.
- Final document regression run: **5 files / 46 tests passed**, including the
  **12 new interleaving cases** and **14 document/snapshot regressions**.
  [Test output](remediation-document-attempt-tests.log).
- TypeScript, Biome for the 12 touched worker/service/test files, and the module
  size gate pass. The document Worker bundles successfully with the installed
  Wrangler's `deploy --dry-run --config wrangler.doc.jsonc`; no Worker was
  uploaded. [Local bundle output](remediation-document-worker-dry-run.log).

The Wrangler check follows the installed CLI help and
[Cloudflare's bundling documentation](https://developers.cloudflare.com/workers/wrangler/bundling/).
It establishes local packaging only, not deployed-resource or clinical validation.
