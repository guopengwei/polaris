# Compatibility register

Source inventory at 2efb1ab6. Environment counts and last-seen times are unknown. The command below runs the aggregate queries against synthetic in-memory relations. Passing `--sql` prints the read-only queries for a separately authorized inventory. Neither mode connects to Cloudflare. A missing measurement is unknown. The jobs.version column is llm_jobs.schema_version (the artifact contract). Only the original writer and envelope establish the queue version, initial phase or replay status. These grouped D1 counts cannot certify queue drain.

```sh
node scripts/quality/compatibility-inventory.mjs
```

## Work creation and recovery

The complete declared phase sequences, defaults and attempt limits are in [the job definitions](../../app/lib/llm-jobs/definitions.ts). The following table identifies where durable initial phases actually come from. Admission checks must distinguish new requests from reconstruction of an already accepted row. Persisted phases may be intermediate or historic.

| Family / job type | New work and first phase | Recovery or compatibility |
| --- | --- | --- |
| AI document_summary and admin_clinical_summary | Document ingestion dispatches summary work with default. The admin summary service also has a legacy AI task and dispatch path. | Document Worker can create a missing canonical record for a preexisting AI task. Check existence and provenance before treating the phase as new. |
| Document ingest | Document queue and multipage recovery use document processing jobs. The catalog declares queued and progress phases. | Claim/attempt fencing and snapshot repair operate on document records. A catalog entry alone does not prove a canonical producer. |
| Deep Search | deep-search-worker.server and patient-historical-deep-search create researching jobs. | Existing report dispatch can reconstruct from stored identity. Completed redelivery can record lineage. |
| Molecular Tumor Board | molecular-tumor-board.server and Case Refresh create default tasks. | Service enqueue, incomplete handoff repair and reuse of existing jobs share the same module. Poll POST can enqueue or advance work. |
| Guideline recommendation and analysis | Case Refresh workloads use initializing. Guideline HTTP handlers also have default-phase creation paths. | Canonical reconstruction and retry use existing guideline job identities. Preserve accepted default phase on historical replay. |
| Second Opinion | Case Refresh uses initializing. The scheduling path in workers/second-opinion/jobs.ts also sets default. | Existing job repair, candid versus patient scope, sync endpoints and historical schema readers must survive a producer cutover. |
| Trial matching | trial-matching.worker.server and Case Refresh create search. | Re-enqueue for an existing record can reconstruct a canonical dispatch. Checkpoint continuation assesses then finalizes. |
| Single trial / candidate assessment | trial-matching.worker.server and trial-candidate-assessment-request create assess. | Pending jobs, publication and subsequent status reads use persisted identities. Candidate publish is a progression. |
| Professional his_export / patient_education | pro-reports.server creates default. | Generation, storage and terminal receipt retain download and owner checks. |

Case Refresh selects the initial phase in app/lib/case-refresh/workloads.ts. workers/shared/llm-jobs/runtime.ts owns durable creation, attempt and dispatch state. workers/shared/llm-jobs/dispatch.ts reads persisted rows. A legacy dispatch and a new command both can have transport version 1. The canonical envelope includes worker, job type, phase and generation, with compatibility defaults in workers/shared/queues.ts. Family document/recovery, AI, reminder, report email, payment, campaign, research, guideline, second opinion, trial and PDF queue codecs retain their own payload conventions. Case Refresh orchestration terminal events use v2.

## Retained contracts

| Owner | Writers and recovery | Historical readers and retirement evidence |
| --- | --- | --- |
| Case Refresh / Run All | Run All v1/v2 orchestrator and its recovery scripts; cutover projects Case Refresh into the Run All shape with orchestration version 3. | Run All dashboard/readers, payment and operator tools retain their versioned records. The compatibility projection currently sets language to en. Before changing it, exercise a non-English persisted run and verify the reader's locale versus artifact language. |
| LLM runtime | AI, MTB, Guideline, Second Opinion and Trial flags in workers/shared/llm-jobs/flags.ts select canonical and legacy paths. Family queues, sweepers, retry and DLQ replay can reintroduce old envelopes. | Check the actual deployment flags and rollback artifacts for each producer and consumer. A disabled flag in a single deployment does not establish retirement. |
| Trial matching | D1 checkpoint/manifests, R2 artifacts and legacy KV recovery in workers/trial-matcher/checkpoint.ts. The checkpoint envelope is v1, and the manifest reader accepts v1 and v2. | Preserve referenced artifacts and codecs for resumable jobs. KV has a one-hour writer TTL; a D1 or R2 reference can remain live beyond it. |
| Report families | Guideline, Second Opinion, Trials, MTB and Deep Search own publication and historical formats. Summary loading can refresh a dirty snapshot and arrange dispatch. | Keep retained report, PDF, execution identity, permission and derivative readers for their full retention periods. See [clinical lineage compatibility](clinical-lineage-compatibility.md) for missing manifests. |
| Worker HTTP and operations | Guideline recommend/analyze and second-opinion POST can execute or schedule work, with companion result GETs. scripts/run-all/snapshot-backfill.mjs, recover-second-opinion.mjs and scripts/queue/replay-guideline-dead-letters.mjs can exercise older state. | An HTTP route may have external callers; inventory authorized traffic and operational runbooks before retiring it. Preserve rollback-compatible consumers until all prior producers and recoveries have drained. |

## Retirement gate

For each row above, the owning team records the environment, immutable active and rollback versions, timestamp, new producer cutoff and aggregate last-seen observations. Stop new legacy creation first. Inspect pending dispatch, queued and leased work, retries, DLQs and replay tooling. Confirm drain across the configured retention, lease and retry windows for that queue. Record any consumers with authorization to read old artifacts, including historical exports. Only remove a writer, recovery path or reader when its own criterion has been met. No production retention window or zero count is inferred from synthetic fixtures.
