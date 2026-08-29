# Routes and navigation

`app/routes.ts` is the executable route source of truth and `app/lib/routes.ts`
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

`/auth/check-email` is the durable post-signup state. It shows a masked address
and provides resend, change-email, and return-to-sign-in actions.

## Patient workspace

| Purpose | Canonical route |
| --- | --- |
| Home / summary | `/dashboard` |
| Assistant | `/dashboard/assistant` |
| Documents | `/dashboard/documents` |
| Timeline | `/dashboard/timeline` |
| Biomarkers | `/dashboard/biomarkers` |
| Self-reports | `/dashboard/self-reports` |
| Messages | `/dashboard/messages` |
| Tasks | `/dashboard/tasks` |
| Reports index | `/dashboard/reports` |
| Research and consent | `/dashboard/research-contribution` |
| Care circle / access | `/dashboard/caregivers` |

The Reports index is the primary discovery surface for Care Guidance, Trial
Candidates, Second Opinion, Deep Search, and Molecular Tumor Board artifacts.
Existing report-family routes remain deep-link destinations, not equal-weight
primary navigation.

Patients cannot initiate caregiver-only advanced workflows. GET requests to
those tools are redirected or denied with care guidance and an Invite
Caregiver path as appropriate; mutation requests are always denied at the
server before scheduling or charging work.

## Caregiver aggregate workspace

The primary order is Queue, Patients, Messages, Tasks, Reports, then More.

| Purpose | Canonical route |
| --- | --- |
| Support hub / More | `/dashboard/support` |
| Priority queue | `/dashboard/support/queue` |
| Patients | `/dashboard/support/patients` |
| Aggregate messages | `/dashboard/support/messages` |
| Aggregate tasks | `/dashboard/support/tasks` |
| Aggregate reports | `/dashboard/support/reports` |

Patient-scoped work remains nested at
`/dashboard/support/patients/:patientId`. Opening messages or a thread does not
discard the patient-workspace shell.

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

## Proxy-managed patients

Proxy-owner routes use `/dashboard/managed-patients/:proxyPatientId`. They
include records, tasks, clinical workflows, Assistant, and patient settings.
They intentionally omit patient messaging, research consent, and unsupported
Marketplace cards. Professional Tools reuse the same professional workflow
module as granted-patient workspaces.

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

## Administration

| Purpose | Canonical route |
| --- | --- |
| Platform overview, actionable research operations, recent audit | `/admin` |
| Compact research metrics summary | `/admin/research` |
| Read-only jobs, queues, dead letters, and release state | `/admin/operations` |
| Capped user/patient/caregiver search | `/admin/search?q=` |
| Full audit history | `/admin/audit-log` |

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
