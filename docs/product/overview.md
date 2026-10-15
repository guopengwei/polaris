# Product overview

Polaris is a Cloudflare-hosted healthcare collaboration and clinical decision
support application. It helps patients and authorized members of their care
team collect records, coordinate work, and review AI-assisted evidence. It does
not diagnose, determine trial eligibility, or replace qualified clinical
judgment.

## People and workspaces

- **Patients** manage their own documents, timeline, biomarkers, self-reports,
  tasks, messages, analyses, preferences, and billing.
- **Caregivers and support users** work in explicitly granted patient
  workspaces. Access checks are patient-scoped and distinguish viewing from
  management actions. A stored Manage role is effective only after the patient
  confirms it; legacy and administrator-created Manage grants remain View
  until that confirmation.
- **Verified professionals** are professional family doctors or oncologists.
  They can use professional report workflows only for proxy patients or
  confirmed-Manage grants and only while the professional release flag is
  enabled.
- **Administrators** manage users, access, audit data, and research operations.
  Their operations surface reports job, queue, cache, and release health but
  does not mutate deployment configuration.

The patient home uses a persistent four-step setup checklist: upload a record,
wait for and review processed content, add a task or symptom note, and invite a
care-circle member. Completed steps stay visible in compact form. Caregivers
start on the server-backed Queue on mobile and retain the broader support hub
under More.

Authentication uses Better Auth with credential and Google identity support.
Routes enforce session, role, patient-access, and feature-specific checks on
the server. UI visibility is never the authorization boundary.

See [User journeys](user-journeys.md) for the supported persona flows and
[Patient-workspace access](../architecture/patient-workspace-access.md) for the
complete capability and billing matrix.

## Product capabilities

### Patient record and collaboration

Polaris stores uploaded source documents, extracted insight revisions,
annotations, timeline events, biomarkers, self-reports, tasks, reminders, and
secure message threads. Managed-patient upload links allow narrowly scoped
document submission without granting a full account session.

Correcting extracted text preserves the original source and leaves the
correction out of current evidence until extraction succeeds or an authorized
person confirms its facts. Editing a document's date changes that document's
metadata; it does not rewrite lab or timeline dates. Removing a record from a
case excludes it from new analysis while retaining historical sources and
reports. The [user journeys](user-journeys.md#correct-or-remove-a-source-record)
explain these actions and their review outcomes.

### Clinical decision support

Dedicated asynchronous workflows produce:

- clinical document extraction and structured insights;
- patient context snapshots and clinical summaries;
- NCCN guideline analysis;
- second-opinion reports;
- Deep Search reports with grounded evidence;
- Trial Candidate Assessments and their review portfolio;
- Molecular Tumor Board reports;
- patient-education and source-bound HIS/EMR draft reports; and
- report PDFs and translated derivatives.

Generated artifacts preserve source, model, prompt, language, and input
lineage where the workflow supports it. A completed extraction may refresh the
latest Patient Snapshot. Downstream analysis does not imply that extracted
facts were clinician verified.

Patient Snapshot identity is shared across display languages. Missing evidence,
unknown hereditary risk and omitted context are not converted into positive
findings. Analysis-specific checks can stop publication when required evidence
is incomplete or unsupported. Patient education is a partial, source-linked
discussion aid requiring clinician review; it does not invent a medication
administration plan. See [Clinical analysis contracts](../architecture/clinical-analysis-contracts.md).

Case Refresh keeps standard analyses aligned with the newest Patient Snapshot
and active release contract. Document- and release-triggered work replaces only
standard families the patient already had, at zero credits. Deep Search and
professional reports remain retained but stale until an explicit replacement
is requested. Historical access still requires the family's current
authorization, report-version and evidence checks. Stale artifacts are never
deleted merely for being stale or presented as current advice.

Reports is the discovery surface over five existing families. It separates
latest pending/failed state from completed immutable history and exposes
Effective Language, Patient Snapshot freshness, PDF availability, and
patient-scoped destinations without creating another artifact or persistence
model. See
[Report and Queue read models](../architecture/report-and-queue-read-models.md).
Opening a historical row selects that exact artifact. A replacement generation
can be pending or failed while the earlier published report remains readable.
PDF regeneration preserves the report's source language and creates a new
presentation derivative without rewriting the report content.

The current Molecular Tumor Board workflow is documented in
[Molecular Tumor Board](../molecular-tumor-board.md), including its governed
source selection, payment/retry lifecycle, report-version boundary, and
pending/completed presentation.

### Research and payment operations

Consent-governed research workflows support cohorts, export jobs, campaign
artifacts, reward ledgers, payment batches, and integration dead letters.
Stripe-backed credit wallets pay for eligible compute workflows. Job charging
is associated with durable job records and idempotent ledger mutations.
Patient-initiated work uses the patient wallet, while caregiver-initiated work
uses the initiating caregiver's wallet. Verified-clinician and proxy-owner
work likewise uses the initiating actor's wallet.

## Safety and release boundary

Polaris output is decision support. In particular:

- a Trial Candidate is not an eligibility or enrollment determination;
- missing evidence remains unknown rather than positive evidence;
- external evidence must remain distinguishable from patient-record evidence;
- users must be able to return to source records and provenance;
- source-bound HIS/EMR output remains an unverified draft requiring clinician
  review; and
- acute-risk behavior, PHI processing, provider use, and selected product
  capabilities remain behind independent runtime and authorization checks.

Release flags in Wrangler configuration use exact string checks in several
paths. The value `"true"` is enabled; other truthy-looking values may remain
disabled. See [Configuration](../reference/configuration.md).

Advanced Second Opinion, Deep Search, and Molecular Tumor Board initiation is
caregiver-managed. Patient requests to those routes do not schedule or charge
work. The patient Explore entry returns to care guidance and caregiver
invitation. Patient GET requests may read existing artifacts through
`clinical-report.read` and the artifact's distribution checks; all
advanced-workflow mutations remain server-denied.

## Localization

The application ships server and client dictionaries for the supported
locales under `app/lib/i18n/`. The Requested Language and Effective Language
are recorded separately when a fallback occurs. Generated translations are
Translated Derivatives of immutable source artifacts, not replacements for
the source. The canonical definitions are in [`CONTEXT.md`](../../CONTEXT.md).

Supported interface locales are available without a separate human-approval
gate. Artifact language follows the artifact's own contract: the governed Trial
Candidate Assessment discussion PDF currently uses English clinical labels and
displays an explicit fallback for other supported requested languages. Source
quotations can retain their original language. Interface localization therefore
does not imply that a clinical artifact has been translated; see
[Report PDFs](../operations/report-pdf.md).

## Current scope versus delivery history

The route tree and active Workers define current product scope. Dated specs and
plans under `docs/superpowers/` are historical delivery records, including
plans for work that may have changed during implementation. Product claims in
those files are not authoritative.
