# WF-08-GA • Guideline canonical queue delivery

Completed on `codex/wf-08-ga` at `d333b6b566d194112ffee34c45948516b5ca2c3b`, based on `06cb4f1420da3e9f8eb727ceb565b431a645a132`.

## Caller and deletion manifest

| Caller | Result |
| --- | --- |
| workers/guideline/index.ts | The real queue handler checks the flag, decodes canonical envelopes and invokes the shared claim, heartbeat, CAS settlement, retry and ACK lifecycle. A decoded canonical message stays within that lifecycle. Family execution still hydrates patient/snapshot context, computes retry plans, persists successful artifacts and classifies expected empty results. PDFs are enqueued after a winning analysis settlement. Legacy deliveries still execute the existing processing path; authenticated synchronous and scheduled handlers remain active. |
| workers/guideline/canonical-message.ts | Historical null/empty stored payloads use their owner defaults. Explicit conflicting payload and canonical job types or malformed stored JSON are rejected. |
| workers/guideline/persistence.ts | Winning permanent-failure callbacks update only their immutable execution artifact and deterministic dead letter. Each mutation embeds a failed-status, attempt, job ID and dispatch-generation check. The canonical terminalizer clears the processing trace but retains dispatch generation. |
| workers/shared/llm-jobs/owner-terminalizers.ts and terminalizer.ts | On success the guideline owner reads its stored result. Empty successful recommendations refund the reservation, including replay of an existing terminal intent. Other completed work follows normal charge settlement. Identical terminal retries cannot settle the ledger twice. No schema, envelope or terminal intent encoding changed. |
| tests/guideline-canonical-delivery-contract.test.ts | Exercises the real queue consumer, early delivery, recovery of a completed owner, duplicate PDF suppression, interruption before durable intent, and successful sweeper redispatch after the interruption. |
| tests/guideline-not-applicable-payment.test.ts | Real D1 reservations cover legacy empty success, canonical empty success, pending intent replay through the sweeper, callback replay, and a billable nonempty recommendation. |

The guideline Worker no longer implements its own canonical claim/reschedule/terminalization loop. The shared delivery module owns mechanical retries, stale settlement suppression and ACK order. The legacy flag and HTTP writers remain because they are still production entry points. The shared scheduled dispatch and sweep existing handlers were retained.

## Verification

- Five baseline suites passed 31 tests. The new two canonical payment scenarios then failed on the unmodified shared settlement: the stored result had no applicable recommendations but its reservation became `charged`.
- Final combined verification passed 60 tests in 9 files: guideline canonical delivery, guideline not-applicable payment, guideline retry plan, guideline Worker runtime, case refresh guideline selection, clinical pipeline publication, shared owner terminalizers, shared runtime and shared sweeper.
- The interrupted-intent test observes no DLQ or PDF before settlement, then expires the claim, runs the sweeper, delivers its new generation and observes the single failed job and its dead letter. The successful case verifies the immutable PDF reference and no second enqueue on redelivery.
- `pnpm typecheck`, `pnpm lint`, `git diff --check` and all commit hooks passed on the combined base. No remote service was called.

## Review and rollback

The independent deps reviewer identified premature failed-run/dead-letter writes and historical hydration compatibility. Both corrections were made and independently approved. Financial/clinical/authorization policy was preserved. The billing correction restores the existing empty-recommendation refund on canonical work; existing payment finalization semantics remain idempotent. Reverting the commit restores the prior canonical lifecycle and its observed empty-result charging defect. No data migration is required.
