# Document Pipeline Optimization Roadmap

> **Implementation status (2026-06-12):** The roadmap has been executed through
> the local `main` branch across commits `69dceb5` through `ffda4a7`. Migrations
> `0029`-`0032` exist. The plan files below are historical execution records;
> consult `README.md`, `docs/PRD.md`, `docs/TDD.md`, and the runbooks for the
> current shipped behavior.

This is the execution index for the document processing review plan pack.

## Plan Files

1. `docs/superpowers/plans/2026-06-11-document-pipeline-foundation.md`
   - Shared hash/chunk/snapshot helpers.
   - Manual review reason contract.
   - Molecular tumor board latest-insight query and indexes.
   - Trial polling interval.

2. `docs/superpowers/plans/2026-06-11-document-status-upload-reliability.md`
   - `documents.statusVersion`.
   - Guarded document status transitions.
   - Upload idempotency ledger.
   - Document enqueue sweeper and AI follow-up recovery alignment.

3. `docs/superpowers/plans/2026-06-11-document-hot-read-path-polling.md`
   - Slim document detail loader.
   - Lazy full-text fetch.
   - Poll endpoint local job-state updates.
   - Combined document list/status summary request.
   - Guidelines loader parallelization.

4. `docs/superpowers/plans/2026-06-11-document-artifact-storage-metadata.md`
   - R2 storage for extracted text and markdown.
   - Legacy D1 fallback.
   - Artifact backfill script.
   - Zod metadata contracts and schema versions.

5. `docs/superpowers/plans/2026-06-11-cross-worker-analysis-reuse-lineage.md`
   - `analysis_lineage` table.
   - Guideline/trial/deep-search/second-opinion reuse helpers.
   - Prompt seeding.
   - Invalidation query surface and molecular tumor board lineage coverage.

## Sequencing

- Execute plan 1 first. It is low risk and reduces duplication before larger state changes.
- Execute plans 2 and 3 next. They can run in parallel in separate worktrees if each branch owns its migration number.
- Execute plan 4 after plan 3. The lazy full-text endpoint gives a clean read boundary for R2 artifact reads.
- Execute plan 5 after plan 4 or after plan 2 if migration numbering is coordinated. It only requires stable document insight ids and context hashes.

## Migration Number Coordination

The plans reserve these migration numbers:

- `0029_document_pipeline_foundation_indexes.sql`
- `0030_document_status_upload_reliability.sql`
- `0031_document_artifact_storage_metadata.sql`
- `0032_analysis_lineage.sql`

If another migration lands first, renumber the affected plan before implementation and regenerate Drizzle metadata.

## Deployment Notes

- Main app changes deploy through `pnpm run deploy`.
- Document worker changes deploy through:

```bash
pnpm exec wrangler deploy --config wrangler.doc.jsonc
```

- R2 artifact and upload-recovery changes must be verified against staging before production because they alter recovery behavior and storage layout.
- Production D1 migrations should be applied before deploying workers that write new columns.
- D1 does not support transactions here. Implementation branches must not add `BEGIN`/`COMMIT` wrappers or rely on `db.batch()` for atomicity; use idempotency keys, guarded single-row updates, and sweeper recovery instead.

## What Stays As-Is

- Queue-based document stages.
- `contextHash` feature-level caching.
- Normalized `biomarker_results`, `timeline_events`, and `document_entities` tables.
- Signature-based polling endpoint concept.
- R2 original document storage.
