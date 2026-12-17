# Patient-workspace access

All patient-scoped authorization converges on the deep access module in
`app/lib/services/patient-workspace-access.server.ts`. Route code uses the
request-aware adapter in
`app/lib/services/patient-workspace-access-request.server.ts`; trusted service
code that already authenticated an actor uses the actor-aware resolver.

The public server interfaces are:

- `resolvePatientWorkspaceAccess(request, patientId)` for loaders and UI state;
- `requirePatientWorkspaceCapability(request, patientId, capability)` for
  loader, action, and resource enforcement; and
- `resolvePatientWorkspaceAccessForActor(actorId, patientId)` for server
  services that cannot carry a `Request` through their interface.

Callers consume the returned capability map. They must not reconstruct access
from role names, caregiver rows, proxy ownership, or navigation visibility.

## Serializable policy result

`PatientWorkspaceAccess` contains:

- the actor ID, role, mode, display name, and verified-professional state;
- the patient ID;
- effective access: `none`, `view`, `manage`, `owner`, or `administrator`;
- Manage confirmation state: `not-required`, `pending`, or `confirmed`;
- a boolean map for every patient-workspace capability;
- the accepted caregiver relationship and confirmation provenance, when one
  exists; and
- the billing owner and whether it is the patient or initiating actor.

An actor with no relationship receives `effectiveAccess = "none"`. The
request-aware guard returns 404 for that case so it does not disclose whether
the patient exists. A known actor missing a requested capability receives 403.
Every allow or deny decision records PHI-safe aggregate telemetry without actor
or patient identifiers.

The patient-workspace shell presents this result persistently. View, pending
Manage, confirmed Manage, and Professional badges are derived from Effective
Access, confirmation state, and `professional-report.run`; they are not
reconstructed from the stored caregiver role. Route navigation, including
Biomarkers and Reports, remains capability-aware.

## Capabilities

The capability vocabulary is deliberately narrower than routes or UI labels:

| Capability | Protected work |
| --- | --- |
| `document.read` | record lists, detail, preview, download, and extracted content |
| `document.write` | upload, edit, delete, retry, and record mutations |
| `review.resolve` | guided patient-scoped evidence and review decisions |
| `analysis.recover` | free, rate-limited replacement execution after service failure |
| `document.review` | structured clinical annotation and correction actions |
| `message.read` | threads, messages, unread state, and polling |
| `message.write` | send, archive, delete, and message-state mutations |
| `task.read` | patient-scoped task boards and activity |
| `task.write` | create, edit, complete, assign, and delete tasks |
| `clinical-report.read` | completed clinical reports and distributions |
| `analysis.standard.run` | standard patient-context analyses |
| `analysis.advanced.run` | caregiver-managed advanced clinical workflows |
| `assistant.use` | Assistant threads and generation |
| `professional-report.run` | patient education and source-bound HIS/EMR drafts |
| `research.read` | research surfaces and existing consent state |
| `research.consent` | grant, withdraw, or change patient consent |
| `access.read` | view the care team and access history |
| `access.manage` | invite, approve, downgrade, revoke, or remove access |

## Capability matrix

`Yes*` means the capability is additionally release- or professional-gated.

| Actor mode | Effective access | Records | Messages | Tasks | Reports | Standard | Advanced | Assistant | Professional | Research consent | Access manage |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Patient self | Owner | Read/write/review | Read/write | Read/write | Read | Yes | No | Yes | No | Yes | Yes |
| View caregiver | View | Read | Read | Read | Read | No | No | No | No | No | No |
| Pending or flag-disabled Manage caregiver | View | Read | Read | Read | Read | No | No | No | No | No | No |
| Confirmed Manage caregiver | Manage* | Read/write/review | Read/write | Read/write | Read | Yes | Yes | Yes | Yes* | No | No |
| Proxy owner | Owner | Read/write/review | No | Read/write | Read | Yes | Yes | Yes | Yes* | No | Yes |
| Administrator | Administrator | Read/write/review | Read/write | Read/write | Read | Yes | Yes | Yes | Yes | Yes† | Yes |

A professional capability is added only when the actor has professional
membership, has the family-doctor or oncologist caregiver role, has confirmed
Manage or proxy ownership, and
`PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS` is enabled. Confirmed caregiver Manage
itself is effective only while `CAREGIVER_MANAGE_CAPABILITIES_V1` is enabled.

The administrator row represents authorization capability, not a product
promise that every admin screen exposes every mutation. Operations and release
health screens are intentionally read-only. †The generic administrator map is
complete for recovery and inspection, but consent mutation services and user
journeys remain patient-self-only; no admin screen may treat this map entry as
delegated consent.

## Invitations and renewed access

An invitation to an unverified address stays separate from the user account.
Resending a pending invitation extends its expiry. Inviting again after
revocation or expiry gives the invitation a new ID and updates the relationship
details. The previous link cannot accept the new invitation.

For a registered caregiver, a new invitation after removal starts a fresh
pending View grant. Past messages and Manage decisions keep their original
grant IDs. Only one live grant can exist for the same patient and caregiver.
See [email invitations](../../app/lib/services/caregiver-email-invitations.server.ts),
[grant creation](../../app/lib/services/caregiver-lifecycle.server.ts) and
[migration 0102](../../drizzle/0102_caregiver_lifecycle.sql).

## Manage confirmation lifecycle

An accepted relationship with authoritative `role = "manage"` is confirmed
only when `manage_confirmed_at` is non-null and `manage_confirmed_by` equals the
patient ID. Anything else resolves as View.

1. A caregiver request or administrator upgrade creates a pending Manage
   request; it does not activate Manage.
2. The patient reviews the exact grant and approves or denies it.
3. Approval stores the confirmation timestamp and patient ID and appends an
   audit decision.
4. Downgrade, revoke, removal, and soft deletion clear confirmation.
5. A later upgrade requires a new patient decision.

Migration `0056_caregiver_manage_confirmation.sql` added the confirmation
columns without granting new privileges. Legacy Manage rows therefore remain
View until explicitly reconfirmed.

## Billing and consent invariants

- Patient-initiated work uses the patient wallet.
- Caregiver, clinician, and proxy-owner work uses the initiating actor's
  wallet.
- Reading a completed artifact is not charged as a new run.
- The Reports index is a read-only discovery surface and never changes billing
  ownership or creates a charge.
- Research consent is always patient-only. Neither caregiver Manage,
  professional status, proxy ownership, nor administrator navigation should be
  used to infer patient consent.
- Proxy workspaces deliberately omit messaging because a proxy patient is not
  an independent account participant.

## Adding protected behavior

When adding a patient-scoped loader, action, resource endpoint, navigation
item, or service:

1. choose the existing capability that describes the operation, or extend the
   capability vocabulary and every actor matrix explicitly;
2. enforce it at the server boundary before reading or mutating the resource;
3. derive UI visibility and disabled states from the same serialized result;
4. test allowed and denied actor modes, including pending Manage and both
   release-flag states;
5. assert the billing owner for paid work; and
6. keep denial telemetry PHI-safe.

Compatibility helpers may adapt old service interfaces, but they may not own a
second policy model.

## Patient-scoped review and recovery

`review.resolve` and `analysis.recover` are granted to patient self, proxy
owners, confirmed effective Manage caregivers, and administrators. They do
not require professional membership. View and pending Manage remain read-only.
Trial evidence and criterion APIs use the same capability map and persist the
actual reviewer authority. User confirmation never receives a clinician label.
See [Needs attention](patient-actions.md) for command and recovery semantics.

Patient-scoped `review.resolve` and `analysis.recover` depend on accepted,
patient-confirmed Manage authority independently of the wider Manage rollout
gate. Pending, revoked and View grants never receive these capabilities. Document evidence upload, replacement and exclusion (`document.write`) also
follow that confirmed authority so the guided workflow can collect evidence.
The existing rollout gate still governs other Manage actions.
