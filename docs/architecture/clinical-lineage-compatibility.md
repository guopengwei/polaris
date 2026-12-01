# Historical analysis lineage

The WF-13-A baseline characterized the previous writer. The source manifest pins each document, insight and processing job used by a Patient Snapshot. A synthetic D1 test records lineage after a later correction to the same document. The table describes the persisted source job observed in that test. No production counts have been collected.

| Snapshot stored before correction | Source recorded after correction |
| --- | --- |
| Missing metadata and legacy comma-separated document IDs | Later job |
| Valid metadata with document IDs and no sourceInsights field | Later job |
| Explicit empty sourceInsights with a document ID | Later job |
| Nonempty manifest naming the original insight | Original job |

The previous fallback ordered current insight rows by update time, creation time and job ID. It allowed rows newer than the snapshot timestamp. A snapshot without document IDs yielded no sources. The baseline treated an empty list and a missing manifest alike.

## Callers and historical records

Guideline and Second Opinion upserts record sources using the saved report context hash. Deep Search attempts the same lookup after completion and when it receives an already completed report. Trial Matching attempts it on completion of its supported result paths. These publication sites now resolve the execution manifest. Molecular Tumor Board passes explicit insights through a different entry point. Document corrections read persisted lineage through app/lib/services/document-insights.server.ts to summarize impacted analyses. Searching scripts for analysisLineage and analysis_lineage found no direct administrative backfill writer. Replaying a queue through an operational script still invokes the corresponding Worker.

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

## Publication policy

New canonical Guideline Analysis, Second Opinion, Deep Search and Trial Matching report jobs require the selected Patient Snapshot's explicit source manifest before charging or queueing. The execution payload stores its patient ID, context hash and document/insight/source-job triples. A present empty array records a known empty set. Missing or malformed manifests and conflicting identities for one insight reject admission. Case Refresh persists the manifest with its planning request so delayed dispatch uses the selection made before payment. A new same-snapshot operator retry retains the original plan manifest when available and persists its selection before its replacement payment.

Previously accepted work continues with its original completion and payment behavior. On first publication it can use an explicit manifest on the matching patient-level snapshot. An absent or invalid manifest records an unknown-source warning and writes zero lineage rows. A completed delivery repairs rows only from an exact execution manifest. Replays preserve historical reports, ledger entries and existing lineage. Snapshot metadata upgrades preserve missing source manifests, and writers never query current insights to fill them. Molecular Tumor Board continues to pass its own pinned inputs. No historical backfill or remote inventory has run.
