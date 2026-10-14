# Runtime reliability review — 2026-10-14

Baseline: `9e6dcef824a80d8a7e86e46313f6c4169373c38b`. These are confirmed current-source defects, not observations of production incidents. No production code was changed.

## RUN-01 — P1 — Recover admitted items before and after canonical job creation

**Location:** `workers/case-refresh/orchestrator.ts:194-200,285-309,325-330`; `workers/case-refresh/index.ts:101-155`.

The scheduler durably changes an item to `admitted` before calling its dispatcher. If execution stops there, or after creating the canonical job but before linking `canonicalJobId`, the item is permanently stranded. Admission only scans `planned`/`retrying`; terminal reconciliation joins through the missing `canonicalJobId`. Expiring the admission reservation does not reopen or relink the item. The parent remains queued, and an existing active refresh prevents a fresh start.

**Evidence:** Seed the exact persisted state after admission, expire its reservation, run the actual reconciler twice: the item is still admitted with no canonical job, and dispatch is never called. This violates the persist-before-enqueue recovery contract in `docs/architecture/case-refresh.md`.

**Solution:** Give dispatch admission a recoverable lease/phase. Reconcile expired admitted items by deterministic `(refreshItemId, executionGeneration)` identity: attach an existing canonical job, or safely return to dispatchable state. Use a revision/token guard so recovery cannot race a live dispatcher. Test interruptions both before and after job creation and before item linkage.

## RUN-02 — P2 — A losing scheduler releases the winning scheduler's capacity

**Location:** `workers/case-refresh/orchestrator.ts:299-301`; `workers/case-refresh/admission.ts:54-55,151-168`.

An item retry can retain an active reservation. Concurrent queue/cron schedulers both receive `true` from `claimAdmission` for the same reservation. Only one wins the item revision update; the loser calls `releaseAdmission` by item ID, releasing the winner's reservation. Real queued/running work then consumes no accounted capacity, allowing over-admission across the Worker.

**Evidence:** Two concurrent admission calls on a retrying item with a live reservation create exactly one canonical job and leave its item queued but its reservation released.

**Solution:** Return a reservation ownership token and distinguish a lease acquired by this invocation from one merely observed. Release only a reservation this invocation owns, using that token plus the expected item revision/state. A failed item CAS must not release a winning invocation's lease. Regression: concurrent retry admission keeps exactly one live weighted reservation until terminal settlement.

## RUN-03 — P2 — Root terminal outcomes leave Analysis Currentness refreshing

**Location:** `workers/case-refresh/orchestrator.ts:794-840`; `app/lib/services/case-refresh.server.ts:643-678,804-838`.

Requests set `patient_analysis_state.currentness` to `refreshing`. Canonical root failure/cancellation changes the item and parent, but never updates this projection; dependency reconciliation only handles downstream prerequisite outcomes. Direct dispatch outcomes such as `review_required`/`not_applicable` have the same missing projection settlement. The assistant's Analysis Currentness context and automatic release/snapshot planning continue treating ended work as refreshing.

**Evidence:** Process a failed canonical transition and run the reconciler. The root item and parent are failed, while `getPatientAnalysisState` still returns refreshing. See `app/lib/services/assistant-context.server.ts:44,68-79` for a consumer.

**Solution:** Centralize a revision-guarded projection reducer for every item transition, scoped to the current `refreshItemId`. Preserve the last artifact while reporting failed/review/not-applicable/canceled accurately. Reconcile projection drift independently of whether an item is already terminal. Test root failure, direct review/not-applicable, cancellation and a newer refresh that must not be overwritten.

## RUN-04 — P1 — A new snapshot arriving during a refresh never gets replacement analyses

**Location:** `workers/case-refresh/snapshot-refresh.ts:23-29`; `workers/case-refresh/orchestrator.ts:653-656,900-903`.

Snapshot events only select current/stale projections, skipping refreshing ones. When an old-snapshot job later completes, publication correctly refuses to overwrite the projection against the newer snapshot, but the item still becomes terminal. The projection remains refreshing against the old snapshot. The drift reconciler also only selects current/stale rows, so neither path requests the promised replacement. Uploading/reviewing evidence while analyses run can leave the latest evidence unanalyzed indefinitely.

**Evidence:** Start a refresh with a prior artifact, publish a newer snapshot during execution, then process successful completion and run the reconciler. The old item completes; only one refresh exists; the projection retains the old snapshot/artifact and refreshing state.

**Solution:** Track desired snapshot separately from active execution, or mark the projection stale with a pending successor when evidence changes during a refresh. Completion must preserve newer work and schedule/reconcile a successor. Include refreshing and terminal-projection drift in recovery; use the durable snapshot head, not timestamp order. Regression: A-running → snapshot B → A-completed produces one B refresh without losing the readable A artifact or charging a duplicate upgrade.

## RUN-05 — P2 — Reminder deliveries are marked sent without delivery

**Location:** `workers/notifications/index.ts:390-416`.

Every `reminder_delivery` message only updates a row to sent and logs. It never resolves a recipient, builds a digest, sends email/SMS/push or persists an outbox notification. The settings page explicitly advertises those channels and daily digests (`app/routes/settings/notifications.tsx:323-334`; `app/lib/i18n/locales/en.ts:7880-7895`) and displays these rows as sent.

**Evidence:** Invoke the real queue consumer for an email reminder with a mocked email binding. It acknowledges, persists sent, performs zero email sends and creates zero email outbox rows.

**Solution:** Implement a durable delivery adapter for supported channels and mark sent only after a confirmed provider outcome. Disable unsupported channels in the UI/schema until implemented. Preserve per-recipient/occurrence idempotency and recover interrupted sends. Regression: require a provider call and receipt for sent, retain retryable failure state, and assert UI history matches actual delivery.

## RUN-06 — P2 — Generic email cron steals report-attachment retries

**Location:** `app/lib/jobs/process-email-notifications.server.ts:236-258,330-344`; `workers/notifications/index.ts:519-535,579-597,679-690,933`.

Report-email processing persists `template: report_email` and returns it to pending after transient failure. The scheduled generic email processor claims all pending/expired-processing templates, including these rows. It has no `report_email` renderer or attachment path and marks the row failed as an unknown template. The report queue then sees failed and acknowledges without sending. This also breaks recovery after an interrupted report send; generic retry cap three disagrees with the report consumer's cap five.

**Evidence:** A real pending report-email row passed to the generic cron becomes failed with `Unknown template: report_email`; the sender is never called.

**Solution:** Partition ownership by delivery kind and route report rows back through the attachment-aware consumer. Excluding the template alone is insufficient: provide durable report-email redispatch for missing messages/expired leases. Persist all reconstruction fields (including effective language), use one attempt policy and a claim token across dispatchers. Test a transient failure spanning a cron tick, queue exhaustion and process interruption.

## RUN-07 — P1 — Payment retries are dropped before the application's terminal handler

**Location:** `wrangler.payments.jsonc:54-61,98-105`; `workers/payments/index.ts:27,554-560`; `app/lib/services/payment-batches.server.ts:305-320`.

Payment configuration omits `max_retries`, so Cloudflare defaults to three retries/four total deliveries. The consumer only dead-letters at attempt five. A fourth transient failure therefore requests a fifth delivery that will not happen and leaves the batch pending with `queue_enqueued_at` populated. The payout recovery scan excludes that row, and also excludes expired submitting leases. Payments can remain pending forever following a brief provider outage or lost execution.

**Evidence:** Invoke delivery attempt four with a synthetic 503: it retries and leaves pending/attempts=4. Run the actual recovery service: zero messages sent. An expired submitting row is likewise ignored. Queue retry semantics were checked against [Cloudflare's batching/retries documentation](https://developers.cloudflare.com/queues/configuration/batching-retries/).

**Solution:** Align broker retry configuration with the application's attempt budget, but also recover acknowledged-enqueue/no-progress and expired submitting rows using durable execution attempts, provider idempotency and a bounded final failure path. Do not reset provider idempotency when redispatching. Test the configured maximum delivery count, crash-after-provider-success and retry-after-lease-expiry.

## Evidence and scope

Run `pnpm --config.verifyDepsBeforeRun=false exec vitest run --config .scratch/codebase-review-2026-10-14/vitest.audit.config.ts runtime-reproductions.repro.ts`.

**7/7 defect-observation probes pass** against the full migration chain and production service/consumer interfaces. Assertions deliberately describe defective current behavior; replace them with desired-behavior regressions when implementing fixes. Provider/email/queue transports are synthetic. See `runtime-reproductions.log`.

Reviewed Case Refresh admission/events/planning/projection/reconciliation, main Worker scheduling, reminder/report-email consumer and email cron, export consumer/dispatch/recovery, reward payments/payout dispatch/recovery, cleanup/retention paths, cohorts and analytics entrypoints, Worker configuration and shared bindings. Existing repository tests also cover several of these seams. The review rejected timezone scheduling as a defect because the UI explicitly labels reminder time UTC and describes timezone support as future functionality.
