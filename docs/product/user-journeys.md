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
2. Upload and organize records; review extracted content, timeline,
   biomarkers, and self-reports.
3. Coordinate through patient-canonical Messages and Tasks.
4. Use standard analyses and Assistant when their independent release and
   safety gates permit.
5. Review completed report families through the Reports index.
6. Invite care-circle members with View or requested Manage access.
7. Review pending Manage cards, which enumerate the capabilities being
   granted, then approve or deny them.
8. Control research participation directly; no delegate can consent for the
   patient.
9. Manage credits and notification schedule in Settings.

Patients retain report access allowed by the relevant clinical policy but do
not directly initiate caregiver-only Second Opinion, Deep Search, or Molecular
Tumor Board work. The Explore entry explains the restriction and points to care
guidance and caregiver invitation. Direct advanced loaders and mutations are
server-denied before work can be scheduled or charged.

## View caregiver

1. Accept a patient's invitation.
2. Start at the aggregate Queue and select a patient.
3. Read authorized records, messages, tasks, completed reports, research
   state, and access history.
4. Remain unable to mutate records, mark or send messages, change tasks,
   correct clinical evidence, run analyses, or spend credits for that patient.
5. Request Manage when additional collaboration is needed.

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

## Verified clinician

A verified professional is a professional member whose caregiver role is
family doctor or oncologist. With confirmed Manage or proxy ownership and the
professional-workflow flag enabled, Professional Tools can produce:

- patient-education reports; and
- source-bound HIS/EMR drafts that require clinician review.

The same Professional Tools module is used in granted-patient and
proxy-managed workspaces. The clinician is the billing owner for work they
initiate. Professional status alone never bypasses patient access or consent.

## Proxy owner

A proxy owner creates and manages a patient profile that does not have an
independent signed-in participant. The owner can manage records and tasks, run
approved clinical workflows and Assistant, and manage the proxy profile.
Messaging and research consent are absent by design. Unsupported Marketplace
and messaging cards are not displayed or redirected to unrelated caregiver
pages.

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

The operations surface is observational: job, queue, cache, dead-letter, and
release-state health. Destructive recovery, deployment, schema changes, and
flag activation remain authenticated CLI/runbook procedures.
