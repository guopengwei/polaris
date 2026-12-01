# WF-12-FINALIZE implementation result

Implementer: logging agent  
Independent reviewer: integration agent  
Start: `b22eaa87`  
Commit: `063ba7673b1e92984164c3d651e13b99e5e2995f`  
Conclusion: independently reviewed by integrator and integrated at `e600eec3`

## Caller closure and deletions

The ordinary upload queue now passes its claim, document revision, extraction and terminal type to finalizeDocumentAttempt. The result distinguishes completion, manual review and loss of ownership. The original inline publication and finalization sequence was deleted from workers/doc/index.ts.

| Entry or dependency | Treatment |
| --- | --- |
| processDocumentMessage | Delegates ordinary post-extraction persistence, manual review, success, failure and superseded cleanup to finalization.ts. Broker-level retry classification and deterministic final refund remain in the queue consumer. |
| finalizeDocumentAttempt | Publishes through the existing R2-bytes-before-D1-pointer operation, persists validated structured data when present, wins the ready/manual-review write, settles payment and writes the terminal type. A ready claim records snapshot_refresh_pending before refreshing the snapshot and dispatching follow-up work. |
| AI follow-up | The claim and completed document revision now fence the task insert/upsert and writes to the canonical outbox. A guarded eligibility read precedes dispatch. The task ID comes from the won insert/upsert. A successor arriving during snapshot publication suppresses the old follow-up. Empty manifests still skip dispatch. |
| Attempt, status and insight SQL | Existing write fences retained. Recovery and multipage/manual source policies keep their own approval, batch and completion rules. Snapshot refresh exceptions continue to leave a durable repair marker for the existing sweeper. |

## Verification

| Command | Result |
| --- | --- |
| Six existing ticket suites before editing | 44 passed in /tmp/wf12f-before.log |
| Six existing suites and document-attempt-finalization.test.ts | 7 suites, 49 passed in /tmp/wf12f-final.log |
| Typecheck, repository hygiene, Biome, commitlint | /tmp/wf12f-commit.log |

The new persistence fixtures check payment and type for ordinary/manual completion, no AI jobs on an empty manifest, rejected stale revisions before publication, durable recovery after a queue failure and suppression of stale AI work when a successor is inserted during snapshot publication.

## Review and rollback

The integrator approved the finalization and stale-writer fixtures and integrated the change as `e600eec3`. Five checks passed on integration. Revert the implementation commit as a unit. No changes to stored schemas, queue envelopes, recovery batch stages, report contents or deployment.
