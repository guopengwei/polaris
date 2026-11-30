# Historical analysis lineage

The source manifest pins each document, insight and processing job used by a Patient Snapshot. A synthetic D1 test records lineage after a later correction to the same document. The table describes the persisted source job observed in that test. No production counts have been collected.

| Snapshot stored before correction | Source recorded after correction |
| --- | --- |
| Missing metadata and legacy comma-separated document IDs | Later job |
| Valid metadata with document IDs and no sourceInsights field | Later job |
| Explicit empty sourceInsights with a document ID | Later job |
| Nonempty manifest naming the original insight | Original job |

The fallback in workers/shared/analysis-lineage.ts orders current insight rows by update time, creation time and job ID. It does not bound that search by the snapshot timestamp. A snapshot without any document IDs yields no sources. The test distinguishes an explicit empty list from a missing manifest even though the current writer treats both alike.

## Callers and historical records

Guideline and Second Opinion upserts record sources using the saved report context hash. Deep Search attempts the same lookup after completion and when it receives an already completed report. Trial Matching attempts it on completion of its supported result paths. Reprocessing a historical hash at any of these sites can encounter the fallback. Molecular Tumor Board passes explicit insights through a different entry point. Document corrections read persisted lineage through app/lib/services/document-insights.server.ts to summarize impacted analyses. Searching scripts for analysisLineage and analysis_lineage found no direct administrative backfill writer. Replaying a queue through an operational script still invokes the corresponding Worker.

## Aggregate inventory

This read-only query counts candidate snapshot shapes. A nonempty array here identifies candidates for manifest validation, without proving source completeness. Run against an authorized inventory separately. WF-09's compatibility register can point here for the query and the characterization test.

```sql
SELECT CASE
  WHEN metadata IS NULL THEN 'missing metadata'
  WHEN NOT json_valid(metadata) THEN 'malformed metadata'
  WHEN json_type(metadata, '$.sourceInsights') IS NULL THEN 'missing field'
  WHEN json_type(metadata, '$.sourceInsights') <> 'array' THEN 'malformed field'
  WHEN json_array_length(metadata, '$.sourceInsights') = 0 THEN 'explicit empty'
  ELSE 'nonempty array'
END AS manifest_shape, count(*) AS snapshot_count
FROM patient_context_snapshots
GROUP BY manifest_shape;
```

## Options for WF-13-B

| Policy | Consequences |
| --- | --- |
| Require an exact manifest for new canonical generation | Validate before dispatch or charging. Existing queued jobs require a compatibility decision. |
| Continue queued legacy work with unknown sources | Preserve the job's normal completion and payment rules. Leave missing provenance explicitly unknown on completion and redelivery. |
| Hold ambiguous queued work for review | Maintain a recoverable job and define payment reservation expiry/release before enabling the hold. |

All three options preserve historical report access and existing ledger and lineage rows. A completed redelivery can replay an exact pinned manifest idempotently. Reconstructing missing sources from today's latest insight would repeat the reproduced error. The production prevalence, treatment of queued legacy jobs and policy for completed deliveries remain open until WF-13-B.
