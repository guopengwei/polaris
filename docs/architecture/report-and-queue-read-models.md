# Report and Queue read models

Polaris exposes two server-backed read models for authenticated workspaces: the
clinical Reports index and the caregiver attention Queue. They normalize
existing durable records for discovery; they do not own analysis generation,
translation, or publication workflows. A Reports snapshot fallback can repair
shared snapshot state through its owning service, as described below.

## Reports index

[The report index service](../../app/lib/services/report-index.server.ts) is the
internal interface. Route loaders call `getReportIndex`; there is no public API
endpoint and no separate report-index table.

| `ReportFamily` | Durable source | Latest-family destination | Exact-artifact `reportType` |
| --- | --- | --- | --- |
| `guideline` | `guideline_analysis_runs` | Care Guidance | `guideline` |
| `trial-candidate` | `trial_matching_jobs` | Clinical Trials | `trial-search` |
| `second-opinion` | `second_opinion_reports`, joined to its guideline run for snapshot provenance | Second Opinion | `second-opinion` |
| `deep-search` | `deep_search_reports` | Deep Search, preserving `reportId` | `deep-search` |
| `molecular-tumor-board` | `molecular_tumor_board_reports` | Molecular Pathology Interpretations | `mtb` |

The exported internal types are `ReportFamily`, `ReportFamilySummary`,
`ReportArtifactSummary`, and `ReportIndexResult`. Family summaries normalize
the latest durable row to `not-started`, `pending`, `processing`, `completed`,
or `failed`; an excluded Case Refresh projection overrides the family status
to `excluded`. They include update time, Effective Language when known, Patient
Snapshot freshness, a scoped destination, and a PHI-safe failure code.
With an active release, `patient_analysis_state` supplies the release-aware
currentness decision. Without an active release, the index retains its legacy
snapshot comparison; exclusion still overrides that fallback.

Artifact history contains completed rows only. It is newest-first by generated
time and includes artifact identity, authorized patient identity, Effective
Language, snapshot reference/freshness, PDF availability, and destination.
Pending and failed work remains in family cards and never appears as a
completed artifact. Starting or failing a replacement execution does not erase
previously completed artifacts. Execution status, artifact availability, and
Analysis Currentness describe different facts; a historical report is not proof
that the current execution completed or that its output is currently usable.

History destinations select the exact artifact through
`/dashboard/reports/:reportType/:reportId` or
`/dashboard/support/patients/:patientId/reports/:reportType/:reportId`.
[The artifact loader](../../app/lib/services/report-artifact.server.ts) rechecks
`clinical-report.read` and the artifact's patient identity,
then loads that ID and preserves it in the PDF endpoint. Unavailable or
incompatible artifacts show an explicit unavailable state; they never substitute
the latest report. Family cards continue to link to each family's latest view.
The exact-artifact pages cover these five families; patient education is not
part of this index or these pages, even though it has PDF APIs.

The index reads metadata without applying the full distribution gate. A stored
PDF pointer or completed history row therefore does not certify publication
under the current evidence contract. Artifact pages and PDF download, retry,
and email routes apply the gate to the exact record. Historical Molecular Tumor
Board artifacts without persisted `groundingStatus` of `verified` or `partial`
are retained but blocked from current distribution. Compatibility and manifest
requirements can also block distribution. See
[Report PDFs](../operations/report-pdf.md#export-policy-and-evidence-gates).

### Provenance and language

- Snapshot comparison starts from `patient_snapshot_heads`. Patients without a
  non-null head use the governed `getLatestPatientSnapshot` fallback, which may
  rebuild dirty shared snapshot state. Existing heads are read directly by the
  bulk index query; the index does not independently rebuild every dirty head
  or select incidental cache rows by last-access time.
- With an active release, only a projection marked `current` that identifies
  the exact artifact, head snapshot, and active release set is current. Other
  artifacts are stale. Without an active release, matching snapshot identity
  is the legacy fallback; missing snapshot provenance is `unavailable`.
  Excluded families are stale in both cases.
- Guideline, trial, second-opinion, and Molecular Tumor Board language comes
  from the durable row. Deep Search reads `effectiveLanguage`, then `language`,
  from its report manifest.
- Trial PDF availability is resolved by immutable trial job ID in
  `trial_search_pdfs`. Every family uses `resolveReportPdfState`; the `failed`
  sentinel is never presented as an available PDF. This state does not replace
  the endpoint's authorization or evidence checks.
- A Translated Derivative remains attached to its immutable source. Translation
  caches and derivatives do not become independent history rows or rewrite the
  source.

Index language is discovery metadata. PDF recovery resolves language from the
immutable source row, manifest, metadata, or job according to the report family,
rather than adopting the recovering user's current preference. Requested and
Effective Language and any recorded fallback notice remain distinguishable.
See [PDF language resolution](../operations/report-pdf.md#effective-language).

### Authorization and scope

The patient loader first requires `clinical-report.read` for the signed-in
patient. The aggregate caregiver loader resolves every accepted relationship
through the bulk `readableReportPatients` policy adapter and removes any patient without
`clinical-report.read` before calling the index service. Search and explicit
patient selection apply only to that authorized set.

`scope = "patient"` produces patient-canonical links. `scope = "support"`
keeps every link under `/dashboard/support/patients/:patientId`; aggregate
results never escape into another patient's or the patient-self workspace.

The artifact's patient identity is checked again on exact-history navigation;
a valid report ID from another patient does not grant access. Download uses
`clinical-report.read`, PDF recovery uses `analysis.recover`, and email delivery
uses `document.write`. These checks are independent of whether a report link or
PDF badge is visible in the index. Recovery preserves an already-authorized
scope; it does not create permission for new paid generation.

### URL state and pagination

Patient Reports accepts `family`, `from`, `to`, and `page`. Aggregate Reports
also accepts `q` and `patientId`. Dates are inclusive UTC calendar boundaries.
The default page size is 20, caller values are clamped to 1–50, invalid pages
resolve to page 1, and out-of-range pages resolve to the last page.
D1 counts the filtered artifacts and pages their metadata across families in
generated-time, family, and artifact-ID order. Changing the patient or date
filters retains the other selections and resets the page.

## Caregiver attention Queue

`app/lib/services/support-queue.server.ts` owns `getSupportQueue` and exports
`QueueSortOption`. The Queue reads accepted caregiver relationships and open
`patient_attention_events`, then follows this order:

1. project outstanding review, document, recovery and PDF action counts in bulk for authorized patients, then apply patient search and the selected attention filter;
2. load unread-message, open-task, non-terminal-document, and diagnosis data
   for the complete filtered set;
3. build and globally sort normalized queue items;
4. paginate the sorted list; and
5. return page metadata plus metrics computed independently from page items.

Sort values are `attention`, `severity`, `unread`, and `name`. Ties fall back
to display name and patient ID so pagination remains stable. Unknown values
fall back to `attention`. Quick filters are `all`, `unread`, `high`, and
`pending-invite`.

`SupportQueueMetrics` counts every accepted patient with an open attention
signal, plus global high-priority, unread-message, and pending-invite counts.
These values intentionally do not describe only the visible page or selected
quick filter.

The Queue SSE cursor is available only to caregiver and administrator roles.
It hashes aggregate relationship, attention, message, task and document state,
along with the revision and status of review, recovery and report PDF sources.
A stalled PDF becomes observable when its preparation crosses the five-minute
threshold. The manual-review signal retains the timestamp of its newest
outstanding action across page loads.

Queue URL state is `filter`, `q`, `sort`, and `page`. Changing filter, search,
or sort resets `page`; pagination retains the other values. The browser stores
filter, search, and sort as a convenience preference only when the URL has no
explicit state. The URL remains authoritative and shareable.

The Notification settings action uses
`/settings/notifications?source=support-queue#email-categories`. The settings
page renders a contextual notice, focuses the email-category card, and avoids
smooth scrolling when reduced motion is requested.

## Verification

Use `tests/report-index.service.test.ts` for family normalization, provenance,
filters, scoped destinations, and pagination. Use
`tests/support-queue.service.test.ts` for global sorting, metrics, filters, and
pagination. Route and component tests cover authorization, query retention,
metadata, notification handoff, and visible states.
`tests/clinical-pipeline/pdf-recovery-history.test.ts` covers exact historical
identity, patient scope, distribution blocks, and original-language recovery.

## Support workspace refresh

A Summary page visit can admit work for the selected patient snapshot and language. The AI scheduler can recover an admitted canonical dispatch after the browser closes. A terminal failed legacy owner requires explicit retry. The foreground observer reads a signature and the page reloads its authorized data when that signature changes.

Second Opinion uses a separate support observer. Its signature includes candid assessment edits and the viewer’s management capability. The clinical-report permission check applies to every observation. The response is private and uncached. [Refresh contracts and mixed-version rollout](adrs/foreground-command-observation.md)
