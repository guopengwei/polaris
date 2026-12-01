# FE-01C characterization

Author: deps. Independent reviewer: root. Product baseline: f7f9970ba8f8b603f1be543900cbfca947667e86. Commit: 9576cfe3.

## Caller closure

Both new fixtures call production route loaders. Summary exercises actual authorization, patient aggregates, snapshot computation, request admission, outbox trigger, canonical dispatch and AI scheduled handler. Second Opinion exercises the real support and poll loaders, capability checks, patient language and SQL-backed readers. Session identity and transport are synthetic. The production command, status adapters, public resources and queue contracts are all retained.

The Summary fixture covers initial generation, input and language changes, queued/processing reuse, matching cached metadata, failed owner repair without reopening a completed canonical attempt, browser retry and all four producer/scheduler v2 flag combinations. An aligned canonical scheduler recovers an initial failure without browser intervention. A v1 producer marks the owner failed, whichever scheduler later runs. A legacy scheduler can resend a v2 owner without acknowledging its persisted canonical dispatch.

The Second Opinion fixture observes ordinary and candid legacy job IDs in both routes. An edit to candid text changes Support output without changing the status signature. Canonical-only jobs appear in the poll signature only with v2 polling enabled. Both routes reject unlinked caregivers. The ADR records the precise yes/no/unknown matrix and the remaining FE-01D needs-info decision.

## Validation and rollback

The baseline passed 33 tests. The final seven ticket suites passed 45 tests. Typecheck, lint, build, commit hooks and staged whitespace verification passed. Repo-wide Biome retained existing warnings and informational messages. No model inference or external data calls were performed. Reverting the commit removes only the fixtures and ADR. No product behavior or data migration was changed.
