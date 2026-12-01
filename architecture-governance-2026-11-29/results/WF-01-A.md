# WF-01-A implementation result

Author: logging agent  
Base: `4165caac5fdb227e021c4e9c7faded36ea38635a`  
Implementation commit: `9b2c2942b2b0ae09d4d1b49e4257d845b9d617ac`  
Worktree: `codex/wf-01-a`  
Independent reviewer: integration agent. Approved the storage dependency direction and preservation of the metadata repair and CAS contracts.

## Publication and caller closure

`updatePatientContextSnapshot` and `ensureLatestSnapshot` now use one private publication loop. It reads the publication fence before gathering evidence, looks up the canonical row by patient and hash, inserts on a miss, refetches the winning row, and compares the head revision before publication. Both APIs retain their existing SQL conflict targets. A failed nonempty publication retries from fresh source evidence. The empty-data branch retains its previous single publication attempt.

| Consumer | Preserved behavior |
| --- | --- |
| Mutation callers of updatePatientContextSnapshot | Return hash, updated flag based on former head, and nullable snapshot ID. Existing metadata remains untouched. |
| Summary and Worker callers of ensureLatestSnapshot | Existing-row metadata can upgrade under the old metadata guard. Localized summaries are returned as views of the canonical English row. |
| getLatestPatientSnapshot and reconcileDirtyPatientSnapshots | Dirty readers and recovery continue to rebuild. Raw reads and revision operations live in the storage leaf. |
| Worker loadSnapshotByHash and both trial-matcher lookup sites | Preserve the public lookup function and patient-qualified hash query via the storage leaf. |

Removed patient-context-snapshot-result.ts, its ID-only query and its result constructor. Removed duplicated hash lookup, insertion and publication logic from the two entry points. The package AST scan reports two runtime SCCs, including literal dynamic imports. Neither contains the snapshot builder, storage or reader. The existing Worker re-export retains its two trial-matcher consumers. Every new public storage function has a production caller.

## Verification

- Baseline Vitest passed all 17 tests across clinical-pipeline/document-snapshot, patient-context-trust and case-refresh-document-change.
- The final focused run added patient-snapshot-publication-contract and passed all 19 tests. The two added tests use real SQL and check the application entry points. A temporary fixture trigger modifies source evidence between snapshot insert and head publication and verifies that the new head references the rebuilt evidence.
- The first run of the new fixtures exposed missing test profile timestamps. Explicit fixture timestamps corrected both failures.
- Final commit hooks passed TypeScript, Biome, repository hygiene and commitlint.
- The original localized/empty/history/dirty-head regressions remain green. The AST scanner ran against tracked changes and found zero snapshot service cycles in static, dynamic-inclusive and type-inclusive graphs.
- Legacy module/symbol search returned no matches in app, workers, tests and scripts.

## Rollback and boundaries

Revert the implementation commit. No production DDL, metadata format or data backfill is involved. WF-01-B owns the separate bounded retry decision. No remote database, deployment, payment or provider was used.
