# Report and Queue read models

Polaris exposes two server-backed read models for authenticated workspaces: the
clinical Reports index and the caregiver attention Queue. They normalize
existing durable records for discovery; they do not create, mutate, merge,
translate, or republish clinical artifacts.

## Reports index

`app/lib/services/report-index.server.ts` is the internal interface. Route
loaders call `getReportIndex`; there is no public API endpoint and no separate
report-index table.

| `ReportFamily` | Durable source | Destination |
| --- | --- | --- |
| `guideline` | `guideline_analysis_runs` | Care Guidance |
| `trial-candidate` | `trial_matching_jobs` | Clinical Trials |
| `second-opinion` | `second_opinion_reports`, joined to its guideline run for snapshot provenance | Second Opinion |
| `deep-search` | `deep_search_reports` | Deep Search, preserving `reportId` |
| `molecular-tumor-board` | `molecular_tumor_board_reports` | Molecular Pathology Interpretations |

The exported internal types are `ReportFamily`, `ReportFamilySummary`,
`ReportArtifactSummary`, and `ReportIndexResult`. Family summaries normalize
the latest durable row to `not-started`, `pending`, `processing`, `completed`,
or `failed`. They include update time, Effective Language when known, Patient
Snapshot freshness, a scoped destination, and a PHI-safe failure code.
When a Case Refresh projection exists, `patient_analysis_state` is the
authoritative currentness input; family-row snapshot comparison is the legacy
fallback.

Artifact history contains completed rows only. It is newest-first by generated
time and includes artifact identity, authorized patient identity, Effective
Language, snapshot reference/freshness, PDF availability, and destination.
Pending and failed work remains in family cards and never appears as a
completed artifact.

History destinations select the exact artifact through
`/dashboard/reports/:reportType/:reportId` or
`/dashboard/support/patients/:patientId/reports/:reportType/:reportId`.
Each loader rechecks `clinical-report.read` and the artifact's patient identity,
then loads that ID and preserves it in the PDF endpoint. Unavailable or
incompatible artifacts show an explicit unavailable state; they never substitute
the latest report. Family cards continue to link to each family's latest view.

### Provenance and language

- An artifact is current only when its projection identifies that exact
  artifact, newest Patient Snapshot, and active release set. Every other known
  artifact is stale.
- Missing snapshot provenance is `unavailable`, not implicitly current.
  Legacy Molecular Tumor Board rows may have this fallback, while Case Refresh
  supplies explicit snapshot and release provenance through the projection.
- Guideline, trial, second-opinion, and Molecular Tumor Board language comes
  from the durable row. Deep Search reads `effectiveLanguage`, then `language`,
  from its report manifest.
- Trial PDF availability is resolved by immutable trial job ID in
  `trial_search_pdfs`. Every family uses `resolveReportPdfState`; the `failed`
  sentinel is never presented as an available PDF.
- A Translated Derivative remains attached to its immutable source. Translation
  caches and derivatives do not become independent history rows or rewrite the
  source.

### Authorization and scope

The patient loader first requires `clinical-report.read` for the signed-in
patient. The aggregate caregiver loader resolves every accepted relationship
through `resolvePatientWorkspaceAccessForActor` and removes any patient without
`clinical-report.read` before calling the index service. Search and explicit
patient selection apply only to that authorized set.

`scope = "patient"` produces patient-canonical links. `scope = "support"`
keeps every link under `/dashboard/support/patients/:patientId`; aggregate
results never escape into another patient's or the patient-self workspace.

### URL state and pagination

Patient Reports accepts `family`, `from`, `to`, and `page`. Aggregate Reports
also accepts `q` and `patientId`. Dates are inclusive UTC calendar boundaries.
The default page size is 20, caller values are clamped to 1–50, invalid pages
resolve to page 1, and out-of-range pages resolve to the last page.
Counts are computed per family, page windows select metadata only, and family
windows are merged with stable generated-time, family, and artifact-ID keys.
Report bodies are not selected for this index.

## Caregiver attention Queue

`app/lib/services/support-queue.server.ts` owns `getSupportQueue` and exports
`QueueSortOption`. The Queue reads accepted caregiver relationships and open
`patient_attention_events`, then follows this order:

1. apply patient search and the selected attention filter;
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
It hashes aggregate count/max-updated state for relationships, attention,
unread threads, open tasks, and actionable documents; it never loads those
records into the streaming request.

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
