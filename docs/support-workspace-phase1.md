# Support Workspace Overhaul — Phase 1 Discovery Notes

_Last updated: 2025-11-22 10:58 UTC_

## 1. Confirmed Problem Statement, Personas, and KPIs
- **Problem framing:** Support members juggle `/dashboard/patients`, `/dashboard/messages`, `/dashboard/documents`, and `/dashboard/todos` independently, creating context switching, no prioritization, opaque caregiver permissions, manual invitation comms, and minimal audit transparency (see `prd.md`).
- **Personas:**
  - Patient → grants access, manages caregivers, wants transparency/control.
  - Support Team Member (caregiver/care navigator) → owns multi-patient workload, needs prioritization + consolidated tools.
  - Administrator → monitors compliance, configures policies, consumes audit exports.
- **KPIs (tracked post-launch):**
  - 80% reduction in tasks requiring navigation away from `/dashboard/support`.
  - Queue loader p95 < 800 ms for 50 active patients; realtime attention delta < 5 s.
  - 100% of specified actions persisted to audit log + surfaced to patients/admin.
  - Qualitative guardrails: improved support triage CSAT, zero net-new patient complaints about permissions, successful security review of audit trail.
- **Stakeholder alignment needs:** Support Ops + Compliance sign-off once attention taxonomy, audit coverage, and caregiver UX flows are documented (targeted in this file).

## 2. Inventory of Current Support Surfaces & Gaps
### 2.1 React Router Surfaces (caregiver/support oriented)
| Route / Module | Purpose today | Data / APIs | Gaps relative to PRD |
| --- | --- | --- | --- |
| `app/routes/dashboard/patients.tsx` (`/dashboard/patients`) | Lists accepted & pending patient relationships for caregivers | `getCaregiverPatients` from `app/lib/services/caregiver-access.server.ts`; renders cards with statuses | Static list, no prioritization or triage hints; requires opening other routes for docs/messages/tasks. |
| `app/routes/dashboard/messages.tsx` (`/dashboard/messages`) | Threaded messaging UI per caregiver relationship | `getUserThreads`, `getThreadMessages`, `sendMessage`, `markMessagesAsRead` | Standalone experience; unread badges not propagated to other pages; no queue-level aggregation. |
| `app/routes/dashboard/todos.tsx` (`/dashboard/todos`) | CRUD for patient tasks/todos | Direct Drizzle queries on `todo` table; filters for caregiver vs patient view | Worklist lacks SLA/priority metadata; caregivers must filter manually; not linked to patient narrative. |
| `app/routes/dashboard/documents/*.tsx` | Document library + detail view, audit exports | `app/lib/services/patient-dashboard.server.ts`, document upload/storage services, document audit trail | Rich per-document auditing but isolated; no single patient cockpit. |
| `app/routes/dashboard/caregivers.tsx` (`/dashboard/caregivers`) | Patient-managed support team list, invites, revoke, access toggle (view/edit) | `inviteCaregiver`, `updateCaregiverAccessLevel`, `revokeAccess` | Binary access levels, no expiration/resend warnings, manual comms, no audit visibility; UI skewed to patients only. |
| Misc (`/dashboard/guidelines`, `/dashboard/assistant`, `/dashboard/second-opinion`, `/dashboard/timeline`) | Analytical tools per patient | Sourced from guideline worker, AI insights | These features will need embedding within the new patient workspace tabs to reduce navigation hops. |

### 2.2 APIs / Data Sources
- **Caregiver relationships (`app/lib/services/caregiver-access.server.ts`):** exposes CRUD for invites, acceptance, revoke, and relationship listing. Access levels enumerated as `"view"` | `"edit"`; no notion of scoped permissions, role naming, or expiry metadata. Pending invites stored via `patientCaregivers` table.
- **Messaging (`app/lib/services/messaging.server.ts`):** manages `messageThreads` + `messages`, unread counts, read receipts. Potential attention signals: `unreadCountCaregiver`, `lastMessageAt`.
- **Tasks/Todos (`todo` table in `app/routes/dashboard/todos.tsx`):** includes due dates, statuses inferred via `todo.status`, `dueDate`, `completedAt`. Could emit `overdue` or `dueSoon` attention statuses.
- **Documents & Insights (`app/lib/services/patient-dashboard.server.ts` + `documents`, `documentProcessingJobs` tables):** provides `insight`, `auditTrail`, `annotations`. Already has audit exports and is a strong candidate for “new document/manual review” signals.
- **Care team membership (`careTeamMembers` table used in todos loader):** indicates additional staff assignments; may influence queue scoring.
- **Notifications infrastructure:** workers exist (`workers/notifications`, `workers/guideline`, etc.) but relationship events currently triggered manually via UI toasts; no unified event bus defined yet.

### 2.3 Permission / Relationship Flow Observations
- Invites are triggered from `/dashboard/caregivers` (patients only). Caregivers see pending invites on `/dashboard/patients` but cannot accept via email link instrumentation documented yet.
- Roles are binary `view` vs `edit` (see `CaregiverAccessLevel` type). PRD requires “View Only” vs “Can Manage” but also mentions feature-level transparency. Need mapping table (e.g., Manage = edit messaging/docs/tasks; View Only = read-only).
- Revocations/resends rely on manual `useFetcher` forms; there is no built-in expiration or reminder job.
- Permissions are stored per relationship, not per feature; there’s no native audit trail of changes beyond implicit `updatedAt`. Audit instrumentation will be required when toggling `accessLevel` or revoking relationships.

## 3. Attention Reason Taxonomy Proposal
| Code | Display Label | Trigger Source | Severity | Notes |
| --- | --- | --- | --- | --- |
| `unread_message` | Unread message | `messageThreads.unreadCountCaregiver > 0` | High | Derive priority by age of `lastMessageAt`; integrate read receipts to auto-clear. |
| `overdue_todo` | Overdue task | `todo.dueDate < now` & `status != done` | High | Extend `todo` schema with SLA metadata (owner, priority). |
| `due_soon_todo` | Upcoming task | `dueDate within 48h` | Medium | Helps proactive follow-up without overwhelming queue. |
| `new_document` | New document awaiting review | `documents.status = "pending"` or new `entity_extractions` pending review | Medium | Should link to Documents tab with quick approve/flag actions. |
| `manual_review` | Manual review flag | Set via admin/support; store in dedicated table referencing patient + reason | High | Allows escalations beyond automation. |
| `pending_invite` | Pending caregiver invite (needs follow-up) | `patientCaregivers.status = "pending"` for >7 days | Low/Informational | Useful for account managers; may optionally hide from frontline queue. |
| `guideline_alert` | Guidelines/second opinion flagged issues | `guideline_cases.status = "needs_attention"` | Medium | tie into `app/lib/services/guideline-worker.server.ts`. |
| `compliance_audit` | Audit trail review needed | Derived from compliance triggers (e.g., suspicious activity) | Critical | Rare, but ensures admin oversight integrated. |

Implementation notes:
- Represent taxonomy centrally under `app/lib/constants/attention.ts` so workers + UI share enums, display copy, icon tokens, and SLA weighting.
- Each signal should include `patientId`, `reason`, `severity`, `detectedAt`, `clearCondition`. Store in D1 table `patient_attention_events` (new) to avoid recomputing on every loader hit and to support realtime fan-out.

## 4. Audit & Compliance Mapping
### 4.1 Existing Capabilities
- **Document-level audit trail:** `document_audit_entries` table (`drizzle/meta/*`, `app/lib/database/schema.ts:508`) captures document actions (upload, metadata update, annotation). Exposed via `app/routes/dashboard/documents.$documentId.tsx` + export API `app/routes/api/documents.$documentId.export.ts`. Tests in `tests/document-*` verify creation of audit entries for annotation, metadata changes, manual retries.
- **Implicit logging:** Relationship changes rely on timestamps (`invitedAt`, `acceptedAt`, `revokedAt`), but there is no immutable log of “actor, action, context”. Messaging/todo actions are not logged for audit beyond record existence.

### 4.2 Required Coverage (per PRD)
- Access/view actions: “Viewed Patient Workspace”, “Viewed Document”, “Viewed Messages” should log actor, patient, timestamp.
- Mutations: “Sent Message”, “Updated Permissions”, “Approved Document Extraction”, “Completed Task”, “Revoked Access”.
- Relationship events: invitation sent/accepted/declined, permissions escalated/demoted, access revoked, invite expired.
- Exposure surfaces: patient-facing “Recent Activity” log on `/dashboard/caregivers`; admin/compliance export/search.

### 4.3 Gaps & Recommendations
- Need generalized audit schema (e.g., `support_audit_entries`) referencing `actorId`, `patientId`, `resourceType`, `action`, `metadata JSON`. Could extend existing `document_audit_entries` or create new parent table with `resource_type` column and subset indexes.
- Middleware/hooks: implement audit helper invoked from Remix loaders/actions + worker handlers (ex: wrap `requireUser` results). Ensure minimal performance hit, consider queueing writes.
- Storage & retention: confirm D1 retention vs R2/analytics export; compliance may need >6 years. Possibly stream to analytics worker (Kafka equivalent) for durability.
- Surfacing: Access tab + caregiver page need timeline UI w/ filtering; also add CSV export for admins similar to document audit export pattern.

## 5. UX Flow & Wireframe Notes
### 5.1 `/dashboard/support` Queue
1. **Entry state:** Support member lands on queue showing active patients sorted by severity score (weighted combination of taxonomy signals + recency). Provide quick filters chips (Unread, High Priority, Pending Invite, Manual Review) and search.
2. **Patient card content:** Name, age/diagnosis, highest-severity reason, supporting badge list (e.g., “2 unread messages”, “1 overdue task”). CTA opens consolidated workspace in-panel (right drawer) or navigates to `/dashboard/support/$patientId`.
3. **Realtime updates:** SSE/WebSocket from worker pushing updates when new `patient_attention_events` inserted; UI shows subtle badge/pulse to avoid jarring resort.
4. **Empty / success states:** Placeholder CTA to invite caregivers or review guidelines to keep page purposeful when queue empty.

### 5.2 Patient Workspace Tabs (single route, e.g., `/dashboard/support.$patientId`)
- **Summary:** Embed guideline summaries (`app/routes/dashboard/guidelines.tsx`), second opinion critical issues (`app/components/second-opinion/CriticalIssuesTab.tsx`), latest documents, open todos, upcoming appointments. Provide quick actions (mark as done, share doc) inline.
- **Documents:** Mirror existing `documents.$documentId.tsx` panel but scoped to patient, with filters, AI extraction approvals, internal notes, ability to send to patient. Surface audit snippet per document.
- **Messages:** Inline thread list + composer leveraging `messages.tsx` logic; needs left column for thread history, right column for message detail. Unread counts from queue reason should clear when tab focused.
- **Tasks:** Kanban board over `todo` table. Provide drag & drop, reminders, assignment to support members. Hook into future Worker for notifications.
- **Access:** Show the current caregiver’s role, what features it unlocks, audit timeline filtered to this actor, CTA to request role change. Provide patient-managed info (owner contact) for clarity.

### 5.3 `/dashboard/caregivers` Enhancements
1. **List view redesign:** Role badges (“View Only”, “Can Manage”), status pill (Pending/Expiring/Revoked), last access timestamp pulled from audit log.
2. **Invite flow:** Multi-step modal (email → role selection → optional expiration). Provide preview of email copy + ability to resend/rescind. Validate via server action + rate limiting.
3. **Permission summary drawer:** Clicking a member opens drawer summarizing what they can do (documents, tasks, messages) plus guardrails. Show audit snippet for recent actions.
4. **Recent activity tab:** Table of audit entries filtered to patient’s relationships (action + actor + timestamp). Provide CSV export (reuse doc export pattern) and accessible descriptions.

### 5.4 Outstanding Questions for Stakeholders
- SLA definitions per attention reason (e.g., unread message >30m?).
- Notification channels (email template owners, localization requirements, double opt-in?).
- Audit retention + export frequency (manual vs scheduled to compliance bucket?).
- Support member segmentation: do admins need their own queue view vs frontline caregivers?

## 6. Next Steps / Owners
- Validate taxonomy + audit scope with Support Ops & Compliance (assign PM).
- Kick off schema design spike (Caregiver relationships v2, attention signals, audit table) with backend lead.
- Align with Design on wireframes for queue + patient workspace; integrate findings into Figma and attach to docs/ once approved.
