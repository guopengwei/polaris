---
status: accepted
---

# Use one release-aware Case Refresh cutover

Polaris replaces fragmented run-all and reprocessing orchestration with one
Case Refresh module, activated atomically through a durable release pointer
only after additive migration and complete historical backfill. A seven-day
compatibility window keeps old readers and already-persisted work operational;
rollback changes only the active release pointer and never deletes v3 state.

## Clarifications from production cutover

- Analysis Currentness is invalidated on every pointer change, including a
  legacy rollback. Only a Case Refresh activation plans replacement work.
- Admission capacity belongs to a Worker across release sets. Compatibility
  and active-release cohorts share one allowance.
- The active and previous releases are pinned into the Admin Operations read
  model so the only authorized rollback surface cannot lose an old target to
  pagination.
- Reconciliation is revision-aware: an accepted terminal event does not prevent
  repair after a later nonterminal revision.

These rules preserve the original decision: release identity controls clinical
currentness and rollback, but it does not partition execution capacity or make
queue delivery authoritative.
