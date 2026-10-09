# Explore stuck in Processing — 2026-10-08

Status: ready-for-agent

Production patient workspace: `e5cac312-ca85-499b-8174-fe92a7a19c9c`.
Refresh: `cb164c29-299d-4e29-ac18-9a6ecb7eee46`.
Read-only investigation using locked Wrangler 4.125.0, production
`polaris-prod-db` (`cda78400-d9a2-4fa8-8631-7b881c4dce81`).
No production rows, queues, secrets, releases, or deployments were changed.

## Confirmed state

| Work | Durable state | Cause |
| --- | --- | --- |
| Guideline recommendation | review_required; no canonical job | Open missing_condition_evidence review |
| Care guidance | blocked; no canonical job | Requires guideline recommendation |
| Second opinion | blocked; no canonical job | Requires care guidance |
| Clinical trials | failed, attempt 3/3 | provider_transient; payment refunded |
| Genomics / Molecular Tumor Board | failed, attempt 3/3 | mtb_provider_error; canonical provider_failure; payment refunded |

After both executing jobs failed, the parent remained `running`, with two
blocked items, one review-required item, zero runnable items, and zero active
canonical jobs. The care guidance and second-opinion payment records remain
reserved. Both failed independent report payments are refunded.

The bound snapshot has no condition or conditionCandidates metadata. An open
`missing_condition_evidence` task is attached to this refresh's recommendation
item. The patient also has two documents in `manual_review`, nine `ready`
documents, and three open document-review tasks; this does not establish that
those document reviews caused the missing condition.

## Code path explaining the persistent label

1. `app/lib/services/case-refresh.server.ts:312` creates condition review when
   the snapshot lacks a resolved condition. Recommendation is initialized to
   `review_required`; its dependent analyses are initialized to `blocked`.
2. `workers/case-refresh/orchestrator.ts:149` treats blocked items as
   nonterminal. Any completed/failed sibling then selects `running`, even when
   no item can execute. Its `waiting_for_review` branch is reached only when
   every item is terminal, so blocked dependents prevent that branch forever
   until review is resolved or excluded.
3. `app/lib/services/case-refresh-run-all-compat.server.ts:50` maps `running`
   to `processing`. The adapter also maps `waiting_for_review` to
   `waiting_for_recommendation` and `review_required` to `waiting`; merely
   correcting the reducer will not by itself produce an accurate UI.
4. `app/routes/dashboard/explore.tsx:385` considers these compatibility states
   active. Lines 416–421 disable the button and show Processing. Lines 715–730
   map blocked/waiting children to Queued. There is no visible review-required
   presentation for this Case Refresh blocker.
5. The canonical runtime's running/retry transition publisher targets the
   legacy orchestration queue, while the Case Refresh terminalizer emits the
   v2 terminal transition. This explains why the items remained queued while
   their canonical jobs were already processing. Terminal failures did reach
   the items in this investigation.

## Reproduction and verification

Read-only production probe (about two seconds):

```sh
node .scratch/explore-processing-debug/probe.mjs
```

Observed twice through successive production reads:

```text
status=running blocked_items=2 review_items=1 runnable_items=0 active_jobs=0
FAIL: Explore reports active processing with zero executable work;
remaining work requires review.
```

Local deterministic reproduction uses real Drizzle/sql.js state and calls
`admitReadyCaseRefreshItems`. The minimized fixture has a review-required
recommendation, blocked dependent analysis, and failed independent item.
The admission result is zero work, but parent reduction returns running.

The archived source is `repro.test.ts.txt`; it is intentionally outside normal
test discovery. To run it from repository root:

```sh
cp .scratch/explore-processing-debug/repro.test.ts.txt tests/explore-processing-debug.repro.test.ts
corepack pnpm exec vitest run tests/explore-processing-debug.repro.test.ts
rm tests/explore-processing-debug.repro.test.ts
```

Ran twice: one failing test, expected `waiting_for_review`, received `running`;
about 1.1 seconds each. No application code was changed.

Wrangler queue info confirmed deployed consumers for trial matching and MTB.
Live tails showed successful scheduled invocations for both workers.
Production D1 updates confirmed queue delivery, execution attempts, failure
propagation and refunds. No dispatch error was recorded for either job.

## Provider diagnostic limitation

The exact upstream HTTP error is not present in the safe durable error codes.
The jobs' final queue invocations had already started before live tailing;
live tail did not return their errors. The historical Workers Observability
keys endpoint returned HTTP 403 Authentication error with the current Wrangler
OAuth credential. Thus provider failure is confirmed, but a timeout, quota,
authentication, or model-availability cause is not established. The MTB report
records agent `gemini-3.8-flash`; that value alone is not evidence of a bad model.

Cloudflare command reference used:
[D1 execute](https://developers.cloudflare.com/workers/wrangler/commands/d1/#d1-execute),
[Queues info](https://developers.cloudflare.com/workers/wrangler/commands/queues/#queues-info),
[Workers telemetry](https://developers.cloudflare.com/api/resources/workers/subresources/observability/subresources/telemetry/).

## Required follow-up

- Correct parent state when remaining work is transitively review-blocked.
  Preserve active status if independent runnable work remains.
- Preserve Case Refresh review semantics through the compatibility adapter,
  polling and Explore presentation; display the review blocker instead of
  animating queued/processing indefinitely. Cover the complete route seam.
- Resolve or exclude missing-condition evidence through the authorized clinical
  review flow, with actual reviewed evidence. Inspect the document-review tasks.
- Retrieve the historical provider logs using telemetry-authorized access,
  remediate the upstream cause, then use guarded Admin Operations retries for
  failed executions. Preserve original failed jobs and refunded payments.
- Do not reset canonical jobs, invent a diagnosis, rewrite the release pointer,
  or publish improvised queue messages.
