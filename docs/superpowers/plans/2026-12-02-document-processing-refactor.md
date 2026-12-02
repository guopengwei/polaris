# Start each document independently and resume interrupted extraction

Proposed implementation plan, December 2, 2026. The starting revision is `0accebce`, the Flash transcription change deployed to the production document Worker.

**Give each accepted document job its own Cloudflare Workflow.** The upload handler should wait only for durable acceptance. The Workflow should run extraction, save the completed stages, and publish through the existing clinical evidence checks. Ship independent execution with today's models first. Measure extraction changes separately.

## What the redesign must improve

Two production PDFs were accepted nine seconds apart. Production job timestamps, ingestion metadata, and queue metrics gave the following breakdown. The Flash measurement includes file preparation at the provider. The remaining processing time includes clinical extraction, any date repair, and persistence.

| Upload | Accepted to worker start | Flash transcription | Remaining processing | Accepted to outcome |
| --- | ---: | ---: | ---: | ---: |
| A | 8 s | 109 s | 80 s | 197 s, Ready |
| B | 191 s | 38 s | 51 s | 280 s, clinical date review |

The queue ran at one concurrent consumer for the first three minutes despite a configured maximum of ten. B arrived after A's batch had started. The worker awaited the model calls before returning from that batch. Cloudflare evaluates scale-out after a batch finishes. Existing concurrency tests cover several messages delivered *together* and miss these staggered arrivals. [Queue handler](../../../workers/doc/index.ts) · [Existing batch test](../../../tests/document-queue-concurrency.test.ts) · [Cloudflare queue scaling](https://developers.cloudflare.com/queues/configuration/consumer-concurrency/)

Independent starts can recover most of B's 191-second wait when provider capacity is available. A still used 189 seconds after pickup. Its execution path transcribes the PDF with Flash, then calls Hydrogen for structured facts. Both request high thinking effort. A previous 524 also exposed a separate failure mode in which several slow calls can consume minutes and end as manual review. [Transcription](../../../workers/doc/gemini.ts) · [Structured extraction](../../../app/lib/documents/structured-extraction.ts)

## Execution and data ownership

```mermaid
flowchart LR
  Upload["Upload or authorized reprocess"] --> Job["D1 job and dispatch intent"]
  Job --> Launch["Start Workflow by stable job ID"]
  Repair["Reconcile undelivered intents"] --> Launch
  Launch --> Text["Obtain source text"]
  Text --> Facts["Extract facts and validate dates"]
  Facts --> Publish["Publish guarded result"]
  Publish --> Ready["Ready and downstream refresh"]
  Publish --> Review["Needs attention"]
```

1. **Accept and dispatch.** Keep the existing binary storage, upload idempotency, source checksum, Billing Owner, and payment checks. Pin the execution engine and extraction policy on the job. Mark it dispatchable only after its payment or authorized free-recovery record is durable. All producers call one internal function, `ensureDocumentExecution(jobId)`. It starts the Workflow through a binding using a deterministic instance ID derived from the job and execution generation. The response carries the existing document/job receipt. The provider call runs outside the upload request and the legacy queue consumer. [Upload creation](../../../app/lib/services/document-storage.server.ts) · [Recovery dispatch](../../../app/lib/services/document-retry-dispatch.server.ts) · [Workflow instance creation](https://developers.cloudflare.com/workflows/build/workers-api/)
2. **Recover the handoff.** D1 owns eligibility and terminal status. A bounded, indexed reconciler repairs the gap between a committed job and Workflow creation, including a crash after payment and a lost launch acknowledgement. Use the same instance ID on retry, verify the instance belongs to the current job generation, and preserve the first dispatch acknowledgement. Record later dispatch attempts separately. A terminal D1 job makes redelivery a no-op. A failed instance with an active D1 job must be reconciled to an explicit retry or terminal outcome.
3. **Checkpoint expensive work.** Add a stage receipt keyed by job, generation, stage and chunk, with attempt timings, input digest, model/prompt version, output reference and completion state. Keep document contents in the approved patient-scoped R2 store. Workflow parameters, step results and logs carry opaque identifiers, safe error codes and counts. Each stage verifies the source revision and digest, then reuses a completed receipt or computes the missing output. Check the external-processing gate before each provider call, including resumed work. A scoped date confirmation can reuse compatible transcription while rerunning date-dependent extraction. Include language, title inputs, source correction and policy version wherever they affect reuse. [Existing artifact publication](../../../workers/doc/insight-publication.ts) · [Cloudflare step replay rules](https://developers.cloudflare.com/workflows/build/rules-of-workflows/)
4. **Publish once under current ownership.** Keep the latest-job, document revision and attempt predicates inside each D1 write. Store attempt-specific immutable R2 objects before conditionally publishing their pointers. On an ambiguous write, reconcile the pointer before cleanup. Stage replay may repeat a provider request if its response was lost before a checkpoint. It must yield at most one accepted result, one user charge or refund as applicable, and one logical downstream dispatch. Only validated evidence becomes Ready and eligible for a Patient Snapshot. Keep repairable snapshot refresh and AI follow-up after publication. [Attempt ownership](../../../workers/doc/attempt.ts) · [Finalization](../../../workers/doc/finalization.ts) · [Clinical evidence contract](../../architecture/clinical-evidence.md)

## Delivery sequence

### 1. Establish the baseline

Extend the existing document job metrics with first dispatch, first useful work, capacity wait, file upload/activation, transcription, structured extraction, date repair, publication and terminal time. Capture model, attempt and outcome for failed and successful calls. Keep first enqueue time separate from sweeper redispatches. [Job schema](../../../app/lib/database/schema.ts) · [Current extraction metadata](../../../app/lib/documents/metadata-contracts.ts)

**Acceptance.** Account for elapsed time through every terminal outcome, including manual review. Build a regression test that holds A's provider request open, admits B nine seconds later in a separate delivery, and measures when B actually begins work.

### 2. Decouple pickup from extraction

Add the engine discriminator, recoverable dispatch intent and Workflow binding. Share the extraction body across both engines. Start with ordinary PDF/image uploads. Bound provider concurrency across the new runs with expiring reservations claimed atomically in D1. Size the allowance against available provider quota and concurrent legacy traffic, with room for two documents from one patient. Release reservations during backoff and on completion. The existing 30-minute processing lease and one-minute sweeper belong to the legacy engine. Give Workflow stages their own ownership checks. [Worker configuration](../../../wrangler.doc.jsonc) · [Job claim](../../../workers/doc/job-claim.ts) · [Existing admission pattern](../../../workers/case-refresh/admission.ts)

**Acceptance.** With A held open for three minutes and capacity for both, B begins work within 15 seconds of acceptance and can finish first. Test concurrent launches, interrupted dispatch, expired reservations and saturated capacity.

### 3. Make expensive stages resumable

Checkpoint transcription, structured extraction by chunk, optional date repair and publication. Pin the model and input contract per stage. Set a persisted deadline for the overall run based on measured successful short and long reports. Derive each call's timeout from its remaining budget, including Files API upload and polling. One layer owns provider retries across the SDK, Workflow and recovery path. Start staging with at most one repeat for a transient call. Honor retry hints and stop when too little budget remains. Route exhausted technical failures through service recovery and its billing settlement. [Shared Gemini deadline helper](../../../workers/shared/gemini-request.ts) · [Date repair](../../../app/lib/documents/structured-date-repair.ts)

**Acceptance.** Inject a 524, a 429 with a retry hint, a crash after transcription, and a late response after archival. Check elapsed time, checkpoint reuse, settlement and rejection of stale writes. Retain the existing limit of one source-grounded date correction pass per eligible chunk.

### 4. Expose progress and recovery in the Patient Workspace

Extend the document list and polling responses with stage, last progress time and next retry time. Localize “Waiting for capacity”, “Reading document”, “Extracting findings”, and “Checking dates”. Offer **Retry processing** for eligible technical failures, **Review dates** for unsupported dates, and **Reprocess** for eligible completed records. Recognize an unambiguous stored provider timeout on an older manual-review record. Route requests through existing server-side Effective Access, idempotency, billing and retry-limit checks. [Needs attention](../../architecture/patient-actions.md) · [Document list](../../../app/components/documents/documents-client.tsx) · [Job polling](../../../app/routes/api/poll.document-jobs.ts)

**Acceptance.** A patient or authorized managing caregiver can recover the original record. View-only and cross-patient requests are denied. Reloads and repeated clicks yield one accepted command. An outage opens service recovery, and a missing clinical date opens the source-linked review.

### 5. Shorten extraction for suitable PDFs

Pilot page-preserving native text extraction for digital PDFs. Check every page for readable text, ordering, table alignment and image-only findings. Route uncertain layouts, mixed scans and images through visual extraction. For qualifying text, use the verified source directly for structured extraction and generate the localized summary and document type in that pass. Preserve output redaction and the Markdown/full-text contracts. Separately benchmark lower Flash thinking effort and a faster model for structured facts. Promote each change on its own evidence. [Existing PDF text reader](../../../workers/doc/gemini.ts) · [Date validation contract](../../reference/clinical-date-handling.md)

**Acceptance.** Check page coverage, clinical values, units, negations, date attribution and redaction against reference fixtures. A page that fails the native-text checks must trigger visual extraction. Apply the same review and publication checks on both paths.

## Verification and release

- **Proposed latency targets.** Under available capacity, target p95 of **15 seconds from acceptance to useful work** for cold, staggered pairs and bursts of five. Count a stage that actually begins reading the document or calling the provider. For the common digital-text PDF cohort, target p95 of **120 seconds to Ready**. Measure expected clinical-review cases separately from acceptance to actionable review. Report sample counts, p50/p95, timeouts and cost per processed document by input class. Compare scans and long reports against their own baseline. The two incident files motivate these targets and do not establish a production percentile.
- **Quality and load tests.** Use the same scored, synthetic fixtures for each candidate. Include multilingual digital reports, multi-column tables, scanned and mixed pages, long reports, corrected sources, repeated negative findings, and absent or ambiguous dates. Run cold, staggered and saturated cases. Accept a faster path only when it preserves critical facts, does not invent dates, and does not increase technical failures or incorrect Ready/review outcomes on that corpus. Test 50 MiB inputs against Worker CPU and memory limits. Also measure provider calls per job so a faster result cannot conceal a retry explosion.
- **Replay and compatibility tests.** Exercise a crash before and after each durable side effect, duplicated starts, competing revisions in the same second, archival during a provider call, checkpoint corruption, and a late callback from a superseded run. Verify the prior accepted source and history, the billing ledger, Clinical Review Tasks and Patient Snapshot eligibility. Include a disabled external-processing gate and a credential failure. Extend the existing [attempt tests](../../../tests/clinical-pipeline/document-attempts.test.ts), [upload sweeper tests](../../../tests/document-upload-sweeper.test.ts), and [date-confirmation tests](../../../tests/document-date-confirmation.test.ts).
- **Rollout order.** Include the deployed Flash commit in the release base. Apply additive migrations first. Deploy readers, legacy consumers and sweepers that recognize job ownership before enabling any Workflow writer. Verify the Workflow class and bindings for each producing environment with the pinned Wrangler version, generated types and an actual staging run. Pin the engine at job creation. Start with synthetic staging jobs, then a small cohort of new production uploads. Expand after reviewing timings, error rates, quality and provider spend. Keep legacy rows, queued messages, multipage recovery batches, Word-compatible inputs, and in-flight date confirmations on their original path until each passes its compatibility tests. Update the document runbook and record the release through the existing deployment procedure. [Deployment](../../operations/deployment.md) · [Workflow limits](https://developers.cloudflare.com/workflows/reference/limits/)
- **Rollback.** Disable new Workflow admissions or the candidate extraction policy independently. Continue serving the recorded engine, step definitions and model policy for in-flight jobs. Drain or reconcile those jobs under existing ownership before retiring bindings or reverting to a Worker that predates the discriminator. Preserve accepted artifacts and historical records.

The first staging demonstration is a second document finishing while the first document's provider request is deliberately held open. That establishes the scheduling improvement before changes to model behavior affect the comparison.
