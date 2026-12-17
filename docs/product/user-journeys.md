# User journeys

This page describes the supported end-to-end journeys. Authorization details
live in [Patient-workspace access](../architecture/patient-workspace-access.md)
and canonical URLs live in
[Routes and navigation](../reference/routes-and-navigation.md).

## Visitor and onboarding

The public shell is shared by the landing and static pages. It provides the
same responsive navigation, mobile disclosure, language and theme controls,
footer destinations, focus treatment, and role-specific entry points.

- **Organize my health records** starts patient onboarding.
- **Support someone** starts caregiver onboarding.
- **Apply as a clinician** starts the caregiver/professional profile path.

Role intent is signed, short-lived, and advisory. Complete Profile preselects
the intended role while allowing the person to change it. Password forms show
their requirements before submission. Email verification lands on a durable
check-email page rather than relying on a toast that disappears during
navigation.

## Patient

1. Complete a patient profile and enter the patient dashboard.
2. Follow the setup checklist: upload a record, wait for and review processed
   content, add a task or symptom note, and invite a care-circle member.
   Completed steps remain visible while each incomplete step has one action.
3. Upload and organize records; review extracted content, timeline,
   biomarkers, and self-reports.
4. Coordinate through patient-canonical Messages and Tasks.
5. Use standard analyses and Assistant when their independent release and
   safety gates permit.
6. Review completed report families through the Reports index.
7. Invite care-circle members with View or requested Manage access.
8. Review pending Manage cards, which enumerate the capabilities being
   granted, then approve or deny them.
9. Control research participation directly; no delegate can consent for the
   patient.
10. Manage credits and notification schedule in Settings.

On the Documents page, selected pages for an unsent report stay available
while the same patient's document list refreshes or shows a loading error.
Switching patients clears the draft. Submitting a multi-page report blocks
duplicate submissions while the upload is pending. A retry sends the original
pages and leaves a newer selection intact.

When an uploaded report lists several dates, Polaris uses its labeled report
date for findings that lack a date of their own. A biopsy or addendum with an
explicit date keeps that date. If a finding still needs a date, **Review dates**
opens the source record for confirmation. Reprocessing an existing upload uses
the same rules. [Clinical date handling](../reference/clinical-date-handling.md)

Reports shows the latest state for Care Guidance, Trial Candidates, Second
Opinion, Deep Search, and Molecular Pathology Interpretations. Pending and
failed work stays in family cards; completed immutable artifacts appear in
filtered, paginated history with Effective Language, Patient Snapshot
freshness, and PDF availability.

When a Patient Snapshot or release contract changes, an existing artifact
remains retained and, when its distribution checks pass, readable with a stale
warning, reason, generated date, provenance, and
replacement or Clinical Review progress. Previously available standard
families refresh at zero credits. Deep Search and professional reports require
an explicit replacement request. With [Deep Search disabled](../reference/configuration.md#clinical-generation-and-pdf-assets),
authorized users can still read saved reports. The app rejects new requests
before charging.

Selecting an entry in report history opens that specific artifact, including
its captured sources and language. Family cards continue to show the latest
family state. A pending or failed replacement does not erase the last completed
report. PDF download and retry remain attached to the selected report rather
than switching to a newer family result.

Patients retain report access allowed by the relevant clinical policy but do
not directly initiate caregiver-only Second Opinion, Deep Search, or Molecular
Tumor Board work. The Explore entry explains the restriction and points to care
guidance and caregiver invitation. Existing artifacts remain readable through
`clinical-report.read` and artifact-specific compatibility/evidence checks;
advanced-workflow mutations are server-denied before
work can be scheduled or charged.

## Correct or remove a source record

Patients, proxy owners and authorized managing caregivers can correct records
through their patient workspace. A View relationship does not permit these
actions.

- Editing a document date updates its metadata and provenance. Existing lab
  and timeline dates remain unchanged; use the corresponding fact or guided
  clinical-date review when those dates need correction.
- Correcting extracted text preserves the original extraction. The correction
  is excluded from current evidence until structured extraction succeeds or an
  authorized person confirms the facts. If extraction fails, the record stays
  in manual review; the saved text is not presented as a ready clinical source.
- Removing a document archives it from the active case. Its source files and
  historical report references are retained. This action does not perform
  physical account erasure.

Accepted changes rebuild the Patient Snapshot and update Analysis Currentness.
If the immediate rebuild is interrupted, durable recovery retries it. Removing
the last accepted clinical fact produces an explicit empty context instead of
leaving the withdrawn facts current. Changing the display language alone does
not change the clinical snapshot.

## View caregiver

1. Accept a patient's invitation.
2. Start at the aggregate Queue and select a patient.
3. Read authorized records, messages, tasks, completed reports, research
   state, and access history.
4. Remain unable to mutate records, mark or send messages, change tasks,
   correct clinical evidence, run analyses, or spend credits for that patient.
5. Request Manage when additional collaboration is needed.

Queue is the caregiver mobile home. Search, quick filter, sort, and page remain
in the URL; global header counts do not shrink to the current page. Aggregate
Reports filters only the caregiver's authorized patient set. Notification
settings is available through More and the Queue handoff focuses email
categories in context.

The relationship may store `role = "manage"` while still behaving as View if
patient confirmation is missing or the Manage release flag is disabled.

## Pending and confirmed Manage caregiver

A pending caregiver sees an awaiting-patient-confirmation state. The patient
must explicitly approve the latest request; administrator assignment alone is
not confirmation.

Once confirmed and released, Manage adds document write/review, message and
task write, standard and approved advanced analyses, and Assistant. It does
not add research consent or access administration. Paid work uses the
initiating caregiver's wallet.

Downgrade, revoke, removal, or relationship deletion immediately removes the
expanded capability set and clears confirmation provenance.

Every granted-patient workspace keeps an access badge visible: View, pending
Manage, confirmed Manage, or Professional. The badge follows Effective Access,
not merely the stored relationship role.

## Verified clinician

A verified professional is a professional member whose caregiver role is
family doctor or oncologist. With confirmed Manage or proxy ownership and the
professional-workflow flag enabled, Professional Tools can produce:

- patient-education reports; and
- source-bound HIS/EMR drafts that require clinician review.

Patient education presents validated excerpts from the captured record as a
partial discussion aid. It requires clinician review and does not supply an
invented medication schedule, care plan, appointment or contact. Incomplete
provider output is not published or exported as a completed education report.
Professional Tools shows replacement execution separately from the previously
published artifact and preserves the artifact's captured sources.

The same Professional Tools module is used in granted-patient and
proxy-managed workspaces. The clinician is the billing owner for work they
initiate. Professional status alone never bypasses patient access or consent.

Biomarkers and Reports remain discoverable inside the patient workspace under
the same capability policy; professional status does not create an independent
patient directory.

## Proxy owner

A proxy owner creates and manages a patient profile that does not have an
independent signed-in participant. The owner can manage records and tasks, run
approved clinical workflows and Assistant, and manage the proxy profile.
Messaging and research consent are absent by design. Unsupported Marketplace
and messaging cards are not displayed or redirected to unrelated caregiver
pages.

The persistent proxy banner states the boundary directly: records, tasks, and
approved workflows are available; messaging and research consent are not.

## External uploader

An external uploader uses a scoped, expiring token and must accept the upload
agreement. An unavailable token shows an `h1`, a clear explanation, and a
support recovery action.

After a successful upload, the page replaces the form with a completion
receipt showing the filename, localized submission time, opaque submission
reference, processing state, and close guidance. It never links to a patient
or document detail route.

## Administrator

Administrators use the primary platform/research dashboard plus compact
research summary, operations, search, user, patient, caregiver, and audit
surfaces. They may downgrade or revoke caregiver access immediately. Assigning
Manage creates a pending patient decision rather than activating it.

Operations displays job, queue, cache, dead-letter and release-state health.
Authorized administrators can control refreshes, history cohorts and Case
Refresh releases through guarded, audited actions. Deployment, schema, secret
and environment-flag changes retain their authenticated CLI/runbook
procedures. Patient-scoped review and recovery use Needs attention.

Operations uses dedicated labels for active jobs, failed jobs, pending emails,
dead letters, active runs, and release state. It shows explicit
healthy/warning/critical/unavailable state plus a localized last-refreshed
time. Search distinguishes its initial, loading, empty, capped, failure, and
result states.

## Resolve a patient-scoped blocker

Open Needs attention from the patient workspace navigation, Home, Explore,
Documents, Reports, or caregiver Queue. Choose a root issue to open its guided
panel while keeping the original page and patient context. Compare the source
records, enter the correction or selection and its provenance, and review the
affected analyses and zero-credit cost before saving. Save for later keeps a
draft without closing the issue. Skip shows the affected analyses and records
an explicit exclusion.

Patients, proxy owners and confirmed managing caregivers can complete these
actions. View and pending Manage can inspect issues but cannot submit. Optional
AI assistance displays evidence-grounded suggestions and uncertainty; the user
confirms every decision. Manual review remains usable when AI is unavailable.
Saving can display a recoverable preparation state while the durable decision
is applied; affected already-authorized analyses resume automatically. Free
service recovery shows cooldown and shared limits. Account grants, patient-only
consent and wallet purchases continue through their existing workflows.
