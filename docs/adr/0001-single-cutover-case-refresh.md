---
status: accepted
---

# Use one release-aware Case Refresh cutover

Polaris replaces fragmented run-all and reprocessing orchestration with one
Case Refresh module, activated atomically through a durable release pointer
only after additive migration and complete historical backfill. A seven-day
compatibility window keeps old readers and already-persisted work operational;
rollback changes only the active release pointer and never deletes v3 state.
