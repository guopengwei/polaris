# Trial matching performance plan

Date: 2026-10-11
Status: Implemented, validated and deployed to production (2026-10-12).

## Outcome

Make Trial Candidate Assessments useful within minutes, preserve the complete
requested candidate coverage, and make progress understandable throughout.
Optimize actual completion time and time to the first validated results.

Proposed performance targets for a 100-candidate run, with a ready Patient
Snapshot and healthy providers:

| Measure | Target after qualification |
| --- | --- |
| First validated candidate results | Within 2 minutes, median |
| Full assessment, including publication | 5–8 minutes, median; under 15 minutes, p95 |
| Exact repeat with valid cached artifacts | Under 30 seconds, excluding upstream waits |
| Completion reliability | At least 99% under the agreed load test |
| Coverage | Every requested candidate accounted for; no silent omissions |

These are engineering targets, not measured guarantees. Provider capacity and
the number and complexity of registry criteria must be part of qualification.
Measure click-to-visible-result separately, including snapshot preparation,
Case Refresh dependencies, admission, and UI refresh. Never hide those waits
by starting the user-visible timer only when assessment begins.

## Evidence and limits

The completed production recovery took about 51 minutes for 100 candidates,
including attempts under the initial 45-second deadline. The current deadline
is 90 seconds. This is one observed run, not a latency distribution. See
`docs/validation/trial-provider-recovery-production-2026-10-11.md`.

Confirmed in current code:

1. `workers/trial-matcher/index.ts:processAssessPhase` runs one durable batch,
   saves its results, then queues the next. Four candidates per batch means
   25 sequential batches for this run. Engine concurrency of five has little
   effect when its caller supplies only one four-candidate batch.
2. `checkpoint.ts:loadManifestCheckpoint` reads every batch input and every
   completed result on every continuation, awaiting artifact reads sequentially.
   For 25 assessment invocations alone, this implies 625 input-object reads
   and 300 completed-result reads, before search artifacts, finalization, or
   retries. Storage latency's actual contribution is not yet measured.
3. `assessment-timeout.ts` splits timed-out batches into sequential halves.
   Successful halves use the validated cache, but the retry partition is not
   durable. A later attempt can spend another deadline on the original batch.
4. `engine.ts:searchClinicalTrials` already fetches registry queries in groups
   of five. Discovery concurrency is therefore not the first optimization.
5. The assessment prompt requests criterion-level findings plus overlapping
   trial-level prose. Model output and thinking token timings are not recorded
   sufficiently to attribute their share of the delay.
6. Provisional discovery rows already exist. Incremental validated assessment
   publication must build on that distinction rather than presenting discovery
   results as completed assessments.

The prior fix traded latency for successful completion by reducing batch size
without changing serial orchestration. Retain its small request size while
removing the serial dependency.

## Measurement and ranked experiments

This request is for a plan. Use the observed production baseline; do not rerun
the patient's workload or implement a fix during planning. At implementation,
first build a deterministic replay harness at the queue/checkpoint seam using
fake provider latency, plus an approved synthetic multilingual evaluation set
for real model measurements.

| Rank | Hypothesis | Falsifiable experiment |
| --- | --- | --- |
| 1 | Serial scheduling dominates completion time | Hold provider latency, batch size and output constant; compare one, three and five in-flight batches |
| 2 | Rehydrating the entire checkpoint adds avoidable delay | Compare object-read count and time for 25 batches against batch-scoped reads |
| 3 | Timeout retries repeat expensive work | Inject a timeout after successful subsets; measure whether any completed candidate is regenerated |
| 4 | Verbose generation dominates individual request latency | Compare current and compact output contracts on identical evidence; measure tokens, time and finding accuracy |
| 5 | Admission and prerequisite waits dominate busy-user experience | Trace request acceptance through snapshot readiness, dispatch, assessment and browser visibility under concurrent load |

Record timestamps for accepted, dependencies ready, admitted, dispatched,
claimed, provider started/finished, validated, persisted, and visible. Record
input/output/thinking token usage when available, cache hits, batch sizes,
split/retry counts, 429/timeouts, object reads, and cost per completed run.
Keep diagnostic records after checkpoint cleanup. Use immutable run creation
time for end-to-end duration: continuation scheduling overwrites queued time.
Avoid patient text, prompts, or provider response bodies in performance logs.

## Delivery 1: durable parallel assessment and less repeated work

This is the highest-priority release. Keep the model, evidence, language rules,
candidate limit, and clinical contract fixed so the timing comparison is fair.

- Replace the single current-batch cursor with independently claimable batch
  work. Begin with three in flight per run, qualify five under load. Dispatch a
  replacement when a slot frees; a slow batch must not stall unrelated batches.
- Extend existing D1 batch records with durable attempts, lease expiry,
  execution generation, next eligible retry time, and safe diagnostics. Each
  message identifies its run and batch. Duplicate delivery, stale leases, and
  late results cannot overwrite a newer generation or publish twice.
- Keep one canonical parent job, one billing owner, and one final publication.
  Parent cancellation and snapshot supersession must fence all child writes.
  Do not enqueue several ordinary messages that compete for the same existing
  canonical-job lease; the current ownership contract is serial.
- Introduce a batch execution module whose interface owns claiming work,
  validated result persistence, and aggregate progress. Queue adapters and
  tests use the same interface; routes do not coordinate batch leases.
- Load only the shared search artifact and the claimed batch input. Persist
  only that batch's result. Aggregate counters in D1; gather all validated
  results once at finalization using bounded reads.
- Persist split partitions and successful child results. On retry, resume the
  missing partitions immediately. Give each batch its own bounded retry budget
  while maintaining a parent deadline and retry ceiling. Respect retry hints;
  reduce concurrency on quota errors. Exhaustion remains an explicit failure.
- Integrate child request admission with existing weighted Case Refresh
  capacity and a provider request/token budget. Enforce fairness across patients
  and other analysis families. Multiplying requests inside a parent reservation
  must not bypass capacity accounting.

Cloudflare queue consumer concurrency controls simultaneous invocations; it
does not remove a serial application dependency. The existing consumer cap is
10 in `wrangler.trials.jsonc`. Raising that number alone is not this fix.
[Cloudflare documentation](https://developers.cloudflare.com/queues/configuration/consumer-concurrency/).

Gemini quotas include requests and input tokens per minute and apply at the
project level. Determine actual available headroom before choosing five-way
concurrency, including traffic from other Workers using that project.
[Gemini rate limits](https://ai.google.dev/gemini-api/docs/rate-limits).

Illustrative calculation, not a benchmark: 25 equally sized batches taking
75 seconds each require 31.25 minutes serially, versus 6.25 minutes at five-way
concurrency before discovery, retries, storage and publication. Unequal batches
and provider contention will reduce the speedup. Do not divide the observed
51-minute recovery by five and call that a prediction.

## Delivery 2: earlier useful results and reusable computation

- Assess the highest-priority discovery candidates first while completing the
  full requested set. Publish each validated batch to a run-scoped partial read
  model. Preserve stable candidate identities and deterministic ordering.
- Show stages such as Preparing records, Searching registries, Assessing
  20/100, Retrying 1 batch, and Finalizing. Counts must describe assessed
  candidates, not confirmed eligibility. Keep pending candidates visibly pending.
- Allow opening completed candidate details during processing. Label the overall
  set incomplete and its ranking provisional until all required work finishes.
  Explore, the result page, and Needs attention must derive status from the same
  run. A retained previous report must be labeled with its older snapshot.
- Extend the existing encrypted response cache to validated per-candidate
  assessments. Key by patient/tenant scope, Patient Snapshot/evidence digest,
  Registry Version, search/derived context that affects the prompt, model,
  prompt/schema/clinical contract, language and criteria parsing version.
  Normalize batch-relative evidence IDs to stable IDs before reuse; never reuse
  `trial:2` evidence references in a different batch without validated remapping.
- Reuse unchanged artifacts on retries and exact repeat requests. Invalidate
  after changed patient evidence, registry criteria/recruitment freshness,
  review decisions, language or method versions. Patient-specific assessment
  artifacts remain private even when source documents look identical.
- Cache public registry responses and normalized criteria separately, with
  source version and explicit freshness limits. Preserve recruitment freshness
  and existing query coverage. Existing discovery concurrency should be tuned
  only if measured registry wait is material.
- Build the governed patient evidence representation once per snapshot. Avoid
  repeated extraction on identical inputs and deduplicate concurrent equivalent
  requests. Preserve source references, conflicts and unknowns.

## Delivery 3: reduce each model request's work

- Benchmark a compact, versioned output contract: criterion ID, finding state,
  evidence IDs, and necessary explanation/unknowns. Derive repeated labels and
  summary lists from validated findings where equivalent. Preserve every
  criterion and clinically material nuance; do not shorten source evidence by
  arbitrary truncation to hit a speed target.
- Batch by measured criterion/output complexity as well as trial count. Put
  unusually long protocols in their own request, using observed latency data
  instead of waiting for a predictable parent timeout.
- Evaluate lower reasoning effort first for narrow search-term extraction, then
  for assessment only against the clinical regression set. The current 65,536
  output-token ceiling is a limit, not proof that that many tokens are generated.
  Changing a ceiling alone is not an established speedup.
- Count language-repair calls. Correct recurring prompt language failures and
  evaluate targeted repair that preserves validated findings, rather than
  repeating full assessment. Include English, Chinese and other supported
  language scripts in qualification.
- Evaluate streaming only if traces show intermediary/read timeouts. Buffer,
  validate and commit complete responses; partial JSON is never an assessment.
  Streaming alone is not an assumed reduction in total model computation time.
- Consider a different model/provider only after the scheduling and output
  experiments. Require equivalent source grounding and complete criterion
  coverage before routing live clinical workloads to it.

## Scope and release constraints

There are two execution paths: Case Refresh `trial-matching`, which produced
the observed slow run, and explicit `trial-candidate-assessment`. Instrument
both, trace their callers, and reuse registry/evidence primitives where their
contracts agree. Do not conflate their job owners, caches, clinical semantics,
or publication rules. Production manifests have async v1 enabled and v2–v5
staging gates disabled. Performance work does not activate those contracts.

Do not obtain speed by assessing only ten of the requested 100 candidates,
treating missing facts as negative evidence, weakening source checks, removing
international coverage, or marking partial work complete. Prioritization changes
processing order; it does not change coverage or clinical eligibility rules.

## Verification and rollout

1. Establish timings with a deterministic queue replay, then at least 30
   representative 100-candidate runs for an initial latency distribution.
   Separate cache-cold/cache-warm runs and provider errors; report sample size.
2. Test multiple simultaneous patients and background analysis traffic. Verify
   global capacity, fairness, no starvation, and stable token/cost budgets.
3. Inject duplicate and reordered messages, lease loss, worker restart,
   cancellation, snapshot changes, 429, timeout, malformed and incomplete model
   output, and finalization races. Completed batches must not be regenerated.
   Publication and billing must each occur once.
4. Compare candidate coverage, criterion coverage, evidence validity, unknown
   handling, and language against the existing contract. Prompt/model changes
   additionally require a reviewed clinical evaluation set and zero critical
   unsupported findings or exclusions before qualification.
5. Ship additive schema/read compatibility first. Pin each run's execution
   version; finish existing serial runs through their current path. Canary new
   runs at concurrency three, then five if quota, latency and reliability pass.
6. Roll back new admission to the serial execution version on worse timeout/429
   rates, publication errors, or quality regression. Drain compatible in-flight
   parallel work; do not reinterpret its manifest with the old cursor code.

Suggested implementation order: measurement and scoped checkpoint reads;
durable parallel scheduling with retry recovery; incremental results and cache
reuse; then individually benchmarked prompt/model optimizations. Record actual
latency, cost and quality changes after each delivery.


## Execution notes — 2026-10-12

Implemented three-way durable assessment batches under the canonical parent,
scoped artifact reads, encrypted validated candidate caching, remembered timeout
partitions, public registry caching, early-result UI in both views, and timing
metrics. Child leases retain the existing billing/cancellation owner instead of
creating additional canonical jobs. Production capacity is three trial batches
across parallel trial runs, not a project-wide token bucket.

The live synthetic benchmark validated all 12 candidates: 78.2 seconds serial
and 36.5 seconds at concurrency three. Ten simulated 100-candidate runs per
configuration measured medians 36.45/12.55/7.3 seconds at concurrency 1/3/5.
These do not establish full clinical-run SLOs. Five-way production concurrency
and model/prompt/reasoning changes remain unqualified and disabled.

Full suite passed 2,977 tests; final focused run passed 75 tests. Staging schema
and worker deployed. Production migrations 0076/0077 and all 19 Workers deployed
from commit 92436ef8. The existing patient report remains complete with 100 candidates. Release record: docs/validation/trial-matching-performance-2026-10-12.md.
