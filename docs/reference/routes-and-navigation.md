# Routes and navigation

## NeoPolaris Care Space v2

The [v2 router](../../app/v2/routes.ts) uses `/cases/:caseId` for Today.
Active patients see Today, Care Plan, Timeline, Labs, Circle, Records and
Insights in that order. The [case loader](../../app/v2/case.tsx) checks
patient access before loading the private views.

| Patient destination | Path under `/cases/:caseId` |
| --- | --- |
| Current Care Plan entry | `/plan#entry-<id>` |
| Timeline and exports | `/timeline` |
| Lab readings and trends | `/labs` |
| Accepted source | `/records#decision-<id>` |
| Care Guides and guideline review | `/insights` |
| Clinical Trials | `/insights?tool=trials` |
| Record Assistant | `/insights?tool=assistant` |

Saved searches and conversations use an opaque `id` query parameter.
Keep search terms, excerpts and messages out of URLs. An exact guide URL
at `/insights/:artifactId` does not load either private tool. See the
[patient guide](../product/insights.md) for access after records change.

## Polaris v1

The remaining sections cover v1. `app/routes.ts` is its route source of truth and `app/lib/routes.ts`
contains reusable URL builders. This page documents the stable user-facing
information architecture; it is not an exhaustive API inventory.

## Public and authentication

| Purpose | Canonical route |
| --- | --- |
| Landing and role-intent entry | `/` |
| Features and prerequisites | `/features` |
| Pricing and role badges | `/pricing` |
| Help, search, and escalation | `/help` |
| Sign up / sign in | `/auth/sign-up`, `/auth/sign-in` |
| Durable verification handoff | `/auth/check-email` |
| Complete profile and select role | `/auth/complete-profile` |
| Forgot / reset password | `/auth/forget-password`, `/auth/reset-password` |
| External managed-patient upload | `/upload/managed-patient/:token` |

The landing page sends patient, caregiver, and clinician intent through the
sign-up URL. A short-lived signed cookie preselects the corresponding role in
Complete Profile but never locks the choice; completing the profile clears the
cookie. Email signup and password authentication remain usable as server
actions without client JavaScript.

The public clinician entry is **Apply as a clinician**. Complete Profile still
offers the concrete Family Doctor and Oncologist roles; the landing entry does
not pre-commit the applicant to either one.

`/auth/check-email` is the durable post-signup state. It shows a masked address
and provides resend, change-email, and return-to-sign-in actions.

## Patient workspace

| Purpose | Canonical route |
| --- | --- |
| Home / summary | `/dashboard` |
| Needs attention | `/dashboard/needs-attention` |
| Assistant | `/dashboard/assistant` |
| Documents | `/dashboard/documents` |
| Timeline | `/dashboard/timeline` |
| Biomarkers | `/dashboard/biomarkers` |
| Self-reports | `/dashboard/self-reports` |
| Messages | `/dashboard/messages` |
| Tasks | `/dashboard/tasks` |
| Reports index | `/dashboard/reports` |
| Exact report artifact | `/dashboard/reports/:reportType/:reportId` |
| Research and consent | `/dashboard/research-contribution` |
| Care circle / access | `/dashboard/caregivers` |

The Reports index is the primary discovery surface for Care Guidance, Trial
Candidates, Second Opinion, Deep Search, and Molecular Tumor Board artifacts.
Existing report-family routes remain deep-link destinations, not equal-weight
primary navigation. Its URL state is `family`, `from`, `to`, and `page`. The
index shows the latest state for all five families and keeps completed
immutable artifacts in a chronological history with Effective Language,
Patient Snapshot provenance/freshness, and PDF availability.
`patient_analysis_state` supplies release-aware currentness. A replacement
execution can be pending or failed while prior completed artifacts remain in
history. That history does not imply that the active execution has completed.

Patient Reports accepts `family`, `from`, `to`, and `page`. The route loader
calls the index service directly after enforcing
`clinical-report.read`; there is no report-index API endpoint. Existing family
links and Deep Search `reportId` selection remain compatible.

History links select the exact immutable report ID, preserve its language and
reference, and use the same ID for PDF download. The loader rechecks patient
ownership and the current distribution contract. Blocked or incompatible
artifacts show an unavailable or upgrade state without substituting a newer
report. Family cards still open the latest family view. See
[Reports read models](../architecture/report-and-queue-read-models.md) for
snapshot provenance, exclusions, and historical availability.

Patients cannot initiate new caregiver-only advanced workflows. Existing
artifact access requires `clinical-report.read` and remains subject to report
compatibility and evidence gates. Patient-scoped review resolution, free
recovery and historical regeneration of an already
authorized scope use `review.resolve` and `analysis.recover`; they do not
expose new paid generation controls or expand the authorized scope.

## Caregiver aggregate workspace

The primary order is Queue, Patients, Messages, Tasks, Reports, then More.
Queue is the caregiver mobile home; the support hub remains under More.

| Purpose | Canonical route |
| --- | --- |
| Support hub / More | `/dashboard/support` |
| Priority queue | `/dashboard/support/queue` |
| Patients | `/dashboard/support/patients` |
| Aggregate messages | `/dashboard/support/messages` |
| Aggregate tasks | `/dashboard/support/tasks` |
| Aggregate reports | `/dashboard/support/reports` |

Aggregate Reports accepts `patientId`, `q`, `family`, `from`, `to`, and
`page`. Every patient passes `clinical-report.read` before summaries or links
are returned. Queue uses `filter`, `q`, `sort`, and `page`; filtering and
global sorting happen before pagination, and global metrics are returned
separately from page items.

Queue sort values are `attention`, `severity`, `unread`, and `name`. Changing
filter, search, or sort removes `page`; changing page preserves the other URL
state. Saved browser preferences seed an otherwise empty Queue URL but never
override explicit parameters.

Patient-scoped work remains nested at
`/dashboard/support/patients/:patientId`. Opening messages or a thread does not
discard the patient-workspace shell.

The patient-scoped Reports index is
`/dashboard/support/patients/:patientId/reports`. Exact history opens
`/dashboard/support/patients/:patientId/reports/:reportType/:reportId` within
that same shell, including when reached from aggregate Reports. The artifact
must belong to the patient in the URL as well as pass `clinical-report.read`.

Needs attention uses `/dashboard/support/patients/:patientId/needs-attention`
for supported patients and
`/dashboard/managed-patients/:proxyPatientId/needs-attention` for managed
patients. An `attention` query parameter opens a specific issue on the
originating workspace page. Closing the panel retains other URL parameters
and restores keyboard focus. Expired forms return through sign-in to the
validated original page and issue.

`app/lib/patient-workspace-presentation.ts` maps support and proxy child
segments to canonical workspace tabs. The support workspace uses it for route
metadata and current-tab resolution; breadcrumbs and future proxy metadata
should reuse the same vocabulary instead of adding another segment map.

The patient workspace groups navigation as:

- Summary;
- records and collaboration: Documents, Messages, Tasks, Self-reports,
  Timeline, and Biomarkers;
- Reports, which aggregates report families;
- Assistant when `assistant.use` is available;
- Professional Tools when `professional-report.run` is available; and
- Access and Research under the remaining workspace navigation.

Deep report URLs stay valid for bookmarks and notifications. The capability
result, not the presence of a URL, decides whether the route may be used.

## Report artifact actions

Exact-artifact pages support `guideline`, `trial-search`, `second-opinion`,
`deep-search`, and `mtb`. The PDF APIs also support `patient-education`, which
is outside the five-family Reports index.

| Purpose | Route | Patient capability |
| --- | --- | --- |
| Download the selected report PDF | `GET /api/reports/:reportType/:reportId/pdf` | `clinical-report.read` |
| Recover its PDF presentation | `POST /api/reports/:reportType/:reportId/pdf/retry` | `analysis.recover` |
| Request email delivery of its PDF | `POST /api/reports/:reportType/:reportId/email` | `document.write` |

These endpoints resolve the selected report's patient before authorization and
apply the shared distribution gate. A completed history entry or download
button is not a substitute for that check. PDF recovery preserves source
identity and language; it does not rerun clinical analysis. Email delivery pins
the selected PDF object, and acceptance does not mean delivery has completed.
The exact-artifact page currently exposes download or PDF status; it does not
add retry or email controls. See [Report PDFs](../operations/report-pdf.md) for
recovery semantics, evidence gates, and Effective Language handling.

## Proxy-managed patients

Proxy-owner routes use `/dashboard/managed-patients/:proxyPatientId`. They
include records, tasks, clinical workflows, Assistant, and patient settings.
They intentionally omit patient messaging, research consent, and unsupported
Marketplace cards. Professional Tools reuse the same professional workflow
module as granted-patient workspaces.

The persistent proxy banner states the supported scope: records, tasks, and
approved workflows are available; messaging and research consent are not.

## Settings

| Purpose | Canonical route |
| --- | --- |
| Settings entry and account | `/settings/account` |
| Credits and purchases | `/settings/credits` |
| Reminder schedule and email categories | `/settings/notifications` |
| Appearance, language, connections, sessions, password | matching `/settings/*` route |

`/settings` redirects to `/settings/account`. Notification settings use one
page and server action for reminder cadence, send time, searchable IANA
timezone values, email frequency, and categories.
Queue links to
`/settings/notifications?source=support-queue#email-categories`; the target
shows the handoff context and focuses the email-category section.

## Administration

| Purpose | Canonical route |
| --- | --- |
| Platform overview, actionable research operations, recent audit | `/admin` |
| Compact research metrics summary | `/admin/research` |
| Read-only jobs, queues, dead letters, and release state | `/admin/operations` |
| Capped user/patient/caregiver search | `/admin/search?q=` |
| Full audit history | `/admin/audit-log` |

Admin Search treats fewer than two query characters as the initial
instruction state. Results are capped at 20 and the route visibly distinguishes
loading, failure, no-result, capped, and populated states. Operations is
read-only and displays dedicated metric labels, overall
healthy/warning/critical/unavailable text, last refresh time, release flags,
and links to the audit or research detail surfaces.

Deployment, destructive recovery, and release mutation remain scripts or
runbook operations. Admin operations pages report state; they do not edit
Wrangler configuration or deployment state. Campaign status, consented export,
and payout actions remain on the primary admin dashboard; the Research route
is currently a read-only summary rather than a second mutation surface.

## Compatibility redirects

Compatibility modules preserve bookmarks, email links, Stripe returns, and
query strings:

| Legacy route | Destination |
| --- | --- |
| `/dashboard/billing` | `/settings/credits` |
| `/settings/email-notifications` | `/settings/notifications` |
| `/settings` | `/settings/account` |

Do not add new links to compatibility routes. New redirects should use the
shared query-preserving helper and receive a route test for query retention.
