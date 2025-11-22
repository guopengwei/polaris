# Support Team Workspace - Executive Summary

**Document Version:** 2.0
**Last Updated:** 2025-11-22
**Related:** [Full Design Document](./support-team-overhaul.md)

---

## Overview

Transform Polaris's support team (caregiver) experience from four fragmented pages into a unified, intelligent workspace with bidirectional relationship management, granular permissions, and comprehensive audit trails. This redesign serves three user personas: **patients** (who grant access), **support team members** (who provide care coordination), and **administrators** (who monitor compliance).

---

## Core Problems Solved

### 1. **Context Switching Overhead**
- **Before:** Agents open 4-6 tabs per patient (messages → documents → timeline → todos)
- **After:** Single workspace with patient context panel, embedded tabs, and prefetched data

### 2. **No Prioritization**
- **Before:** Manually scan messages/todos/invites for urgency
- **After:** AI-powered queue with attention reasons (unread messages, overdue todos, manual review needed, new documents)

### 3. **Permission Opacity**
- **Before:** Binary view/edit access, no visibility into what caregivers can see
- **After:** Granular per-feature permissions (documents, timeline, messages, todos, biomarkers, assistant) with clear UI indicators

### 4. **Fragmented Communication**
- **Before:** Email invitations shared manually, no in-app notifications
- **After:** Automated email + in-app notifications for invites, permission changes, new messages, and activity

### 5. **Missing Audit Trail**
- **Before:** No visibility into who accessed patient data when
- **After:** Comprehensive audit log of all caregiver actions (viewed documents, sent messages, permission checks)

---

## Three-Sided Solution

### A. Support Team Workspace (Caregiver View)

**New Route:** `/dashboard/support/*`

#### Queue View (`/dashboard/support/queue`)
- **Prioritized inbox** sorted by attention reason (manual review → unread messages → overdue todos)
- **Patient cards** showing diagnosis, unread count, pending doc reviews, last interaction
- **Quick filters:** Show only high priority, unread, pending invites
- **Metrics:** Active patients, unread threads, overdue tasks

#### Patient Workspace (`/dashboard/support/patient/:relationshipId`)

**Five tabs with permission-gating:**

1. **Summary** - Always accessible
   - Patient hero card (diagnosis, stage, care facility)
   - Care team roster (all support members with specializations)
   - Signal board: AI insights, recent documents (3 most recent), open tasks

2. **Documents** - Gated by `permissions.documents`
   - Reuses existing document viewer, scoped to patient
   - View-only: Can read documents, see AI extractions
   - Manage: Can approve manual reviews, add internal annotations, request clarification

3. **Messages** - Gated by `permissions.messages`
   - Patient context strip (diagnosis, stage, last upload)
   - Thread history + message composer
   - Canned response templates
   - Read receipts auto-update queue attention reason

4. **Tasks** - Gated by `permissions.todos`
   - Kanban board (To Do, In Progress, Done)
   - Support-scoped todos only
   - View-only: See tasks
   - Manage: Create/assign/complete tasks

5. **Access** - Always accessible
   - View own permissions and other team members
   - See invitation expiry, acceptance date
   - Patient audit log (when they accessed your data)

**Features:**
- ✅ Three-column responsive layout (patient context sidebar, center content, action rail)
- ✅ Permission enforcement at loader level (403 if no access)
- ✅ "View Only" badges on tabs when edit disabled
- ✅ Auto-update `lastInteractionAt` on message/document/task actions
- ✅ Audit logging for all patient data access

---

### B. Patient Dashboard & Management

**Enhanced Route:** `/dashboard/caregivers`

#### Dashboard Widget (`/dashboard` - patient overview)
- **Support Team Panel** showing active count, pending invites, recent activity (last 7 days)
- Links to full caregiver management page

#### Caregiver Management Page

**Three sections:**

1. **Invite Form**
   - Email + optional relationship field
   - Automatic 7-day invitation expiry
   - Sends email + in-app notification to invitee
   - Creates pending user account if email not registered

2. **Active Team Members**
   - Permission toggle: View Only ↔ Can Manage (edit)
   - Granular permissions modal (future): Per-feature access control
   - Revoke button with confirmation
   - Last interaction timestamp
   - Unread message badge

3. **Pending Invitations**
   - Expiry countdown badge (7d → 1d → hours → expired)
   - Resend button (extends expiry by 7 days, increments reminder count)
   - Cancel button (revokes invite before acceptance)

4. **Activity Log Tab** (new)
   - Table of all support team actions (viewed documents, sent messages, updated permissions)
   - Filtered to last 50 actions
   - Full audit trail for compliance

**Notification triggers:**
- ✅ Caregiver invited → Email template with acceptance link
- ✅ Invitation reminder (auto-resend if >48h pending)
- ✅ Caregiver accepted → Patient notification
- ✅ Caregiver declined → Patient notification
- ✅ Permission updated → Email + in-app to caregiver
- ✅ Access revoked → Email + in-app to caregiver

---

### C. Support Team Member Dashboard

**Enhanced Route:** `/dashboard/caregiver`

#### Invitation Cards (Pending Section)
- **Expandable cards** showing patient name, diagnosis, stage, relationship
- **Expiry countdown** from caregiver perspective
- **One-click accept** (creates accepted relationship, notifies patient)
- **One-click decline** (sets status to revoked, notifies patient)
- **Access level preview:** Shows if view-only or manage before accepting

#### Active Patient Cards
- **Permission summary** (shield icon for manage, eye icon for view-only)
- **Granular permission chips** (Documents: View, Timeline: Edit, Messages: Enabled)
- **Unread message badge** (count of unread threads)
- **Last interaction timestamp**
- **Quick actions:**
  - Open Workspace → `/dashboard/support/patient/:id`
  - Message Patient → Direct to messages tab
  - Remove My Access → Self-revoke with confirmation dialog

#### Notification Center (Navbar)
- **Bell icon with unread badge**
- **Dropdown panel** with recent notifications:
  - New invitations
  - Permission changes (edit → view, feature disabled)
  - New patient messages
  - New documents uploaded
  - Tasks assigned to you
- **One-click actions** from notifications (accept invite, view message)

**Self-Service Actions:**
- ✅ Accept invitation without patient intervention
- ✅ Decline invitation (patient gets notified)
- ✅ Revoke own access (exit relationship, patient notified)
- ✅ View detailed permissions before entering workspace
- ✅ Request permission changes (future: "Ask for edit access" button)

---

## Technical Architecture

### Data Model Extensions

**Extended `patientCaregivers` table:**
```sql
-- Support workspace metadata
lastInteractionAt          TIMESTAMP    -- When caregiver last accessed patient data
assignmentNotes            TEXT         -- Why this member was added, specialization notes
specialization             ENUM         -- general, billing, navigator, oncology_nurse, clinical_researcher
attentionReason            ENUM         -- none, unread_message, overdue_todo, new_document, needs_manual_review
priority                   ENUM         -- standard, high
metadata                   JSON         -- Extensibility (SLA targets, custom tags)

-- Invitation management
invitationExpiresAt        TIMESTAMP    -- 7 days from invite
lastReminderSentAt         TIMESTAMP    -- Last resend timestamp
reminderCount              INTEGER      -- Number of reminder emails sent

-- Granular permissions (future)
permissions                JSON         -- Per-feature access control
```

**New `caregiverAuditLog` table:**
```sql
id                  UUID PRIMARY KEY
relationshipId      UUID REFERENCES patientCaregivers
actorId             UUID REFERENCES user
actorRole           ENUM (patient, caregiver, admin)
action              ENUM (invited, accepted, revoked, permission_updated,
                          viewed_patient, sent_message, viewed_document, updated_notes)
details             JSON        -- Action-specific metadata
ipAddress           TEXT
userAgent           TEXT
traceId             TEXT        -- Cross-worker correlation
createdAt           TIMESTAMP
```

**Indexes for performance:**
```sql
-- Queue optimization (<200ms for 50 patients)
CREATE INDEX patient_caregivers_queue_idx
  ON patient_caregivers(caregiver_id, attention_reason, priority, last_interaction_at)
  WHERE deleted_at IS NULL AND status = 'accepted';

-- Pending invite detection
CREATE INDEX patient_caregivers_pending_stale_idx
  ON patient_caregivers(status, invited_at)
  WHERE status = 'pending' AND deleted_at IS NULL;
```

### Worker Architecture

**New queue:** `SUPPORT_QUEUE` (Cloudflare Queue)

**AI Worker consumer** (`workers/ai/index.ts`):
- **Job payload:** `{ relationshipId, trigger: "message_sent" | "todo_created" | "document_uploaded" | "cron" }`
- **Logic:**
  1. Fetch relationship + recent activity (messages, todos, document jobs)
  2. Calculate attention reason (unread_message, needs_manual_review, overdue_todo, pending_invite, none)
  3. Update `patientCaregivers.attentionReason` and `priority`
  4. Enqueue notification if reason changed from none

**Notification Worker** (`workers/notifications/index.ts`):
- **Email templates:** Invitation, reminder, acceptance, revocation, permission change
- **In-app notifications:** Insert into `notifications` table, display in navbar dropdown
- **Delivery logging:** Track sent/failed emails for compliance

**Trigger points:**
- Message send → Enqueue support queue update
- Document processing completion → Enqueue if needs_manual_review
- Todo creation → Enqueue if assigned to caregiver
- Hourly cron → Scan for stale pending invites (>48h)

### Permission System

**File:** `app/lib/services/permission-checker.server.ts`

```typescript
type PermissionSet = {
  documents: "view" | "edit" | "none";
  timeline: "view" | "edit" | "none";
  messages: "enabled" | "disabled";
  biomarkers: "view" | "edit" | "none";
  todos: "view" | "edit" | "none";
  assistant: "view" | "disabled";
};

async function checkCaregiverPermission({
  relationshipId,
  caregiverId,
  feature: keyof PermissionSet,
  requiredLevel: "view" | "edit" | "enabled"
}): Promise<boolean>
```

**Applied in every workspace loader:**
- Documents: View permission required, edit for approve/annotate
- Messages: Enabled permission required
- Tasks: View permission required, edit for create/assign
- Timeline: View permission required, edit for adding events
- Biomarkers: View permission required, edit for data entry
- Assistant: View permission required to see conversations

**UI Indicators:**
- Tabs with "View Only" badge when edit disabled
- Alert messages: "You have view-only access. Contact patient to request edit permissions."
- Disabled action buttons (grayed out with tooltip)
- Permission chips in patient cards (green checkmark for edit, eye icon for view)

### Security & Compliance

**Authentication:**
- All routes use `requireUser(request.headers)` pattern
- Every patient data access validates `hasCaregiverAccess()` and `status = 'accepted'`
- Permission checks return 403 if insufficient access

**Audit Logging:**
- All caregiver actions logged with trace IDs
- Fields: relationshipId, actorId, action, timestamp, IP, user agent
- 90-day retention in D1, export to R2 for long-term compliance
- Patient-visible audit log (last 50 actions) on caregivers page

**Rate Limiting:**
- Queue API: 10 req/min per caregiver
- Message sending: 30 msg/hour per relationship
- Document access: Logged but not rate-limited (read-only)

**PII Redaction:**
- Never log message content, patient health data, or document contents
- Only log IDs, action types, and timestamps
- Error reporting redacts all PII before sending to monitoring

---

## Implementation Phases

### Phase A: Foundation (Database & Services)
1. Schema migrations (add new columns, audit log table)
2. Service layer updates (support queue, permission checker, audit logger)
3. Worker bindings (SUPPORT_QUEUE, cron trigger)

### Phase B: Routes & Layouts
4. Support workspace routes (`/dashboard/support/*`)
5. Patient workspace layout (three-column, tab navigation)
6. Backward compatibility redirects (`/dashboard/caregiver` → `/dashboard/support/queue`)

### Phase C: Tab Implementation
7. Summary, Documents, Messages, Tasks, Access tabs
8. Permission-gating in loaders
9. View-only UI indicators

### Phase D: Queue Intelligence
10. Background queue updater (AI worker)
11. Analytics Engine metrics
12. Attention reason calculation

### Phase E: Patient Features
13. Dashboard support team widget
14. Invitation expiry tracking
15. Resend/revoke actions
16. Email notifications

### Phase F: Caregiver Features
17. Interactive invitation cards
18. Enhanced active patient cards
19. Permission visibility
20. Self-revoke functionality

### Phase G: Notifications & Audit
21. Notification center (navbar dropdown)
22. Email templates (invitation, reminder, permission change)
23. Patient audit log viewer
24. Permission change notifications

### Phase H: Testing & Rollout
25. Integration tests (permission enforcement, queue updates, audit logging)
26. Staged rollout (internal → beta → GA)
27. Performance monitoring (<800ms queue load, <200ms D1 queries)
28. Documentation (user guide, runbook, architecture diagram)

**Feature flag:** `ENABLE_SUPPORT_WORKSPACE` (env var, default false)

---

## Success Metrics

### Quantitative
- **Context switching reduction:** 80% of tasks completable within workspace (no external tabs)
- **Queue load time:** <800ms p95 with 50 active patients
- **D1 query performance:** <200ms for queue aggregation
- **Audit coverage:** 100% of permission changes, message sends, document views
- **Queue update latency:** <5s from trigger event to attention reason update

### Qualitative
- **Caregiver feedback:** Post-beta survey on ease of triage, context sufficiency, feature gaps
- **Patient impact:** No increase in access-related support tickets, stable invitation acceptance rate
- **Compliance:** Security review confirms audit logging meets HIPAA requirements

---

## Future Enhancements (Out of Scope)

1. **Multi-caregiver assignment:** Multiple support members per patient with role-specific permissions (billing vs clinical)
2. **SLA targets:** Per-patient SLA configuration with escalation automation
3. **Real-time notifications:** WebSocket/SSE for live queue updates without polling
4. **Advanced search:** Global patient search across all relationships with filters
5. **Reporting dashboard:** Analytics on response times, message volume, todo completion rates
6. **Canned response library:** Shared template repository with version control
7. **Mobile app:** Native iOS/Android support team app with push notifications
8. **Request permission flow:** "Ask for edit access" button sends request to patient

---

## Key Benefits Summary

### For Support Team Members (Caregivers)
✅ Single workspace to triage and act on all patients
✅ Clear permission visibility before entering workspace
✅ One-click invitation accept/decline with patient context
✅ Self-service connection management (revoke own access)
✅ Real-time notifications for new work and permission changes
✅ No manual permission requests—patient controls access

### For Patients
✅ Granular permission control (view vs manage per feature)
✅ Email + in-app notifications ensure invites are seen
✅ Invitation expiry tracking with one-click resend
✅ Full transparency via audit log (who accessed what when)
✅ Dashboard visibility of support team status
✅ No manual link sharing—automated email invitations

### For Administrators
✅ Comprehensive audit trail for compliance
✅ Scalable queue system for growing patient base
✅ Performance monitoring via Analytics Engine
✅ Feature-flagged rollout with rollback plan
✅ Zero breaking changes to existing functionality
✅ Analytics on support team effectiveness (response times, task completion)

---

## File Structure Summary

```
app/
├── routes/
│   ├── dashboard/
│   │   ├── support/                    # NEW: Support workspace
│   │   │   ├── layout.tsx              # Workspace shell with sidebar
│   │   │   ├── queue.tsx               # Prioritized patient queue
│   │   │   ├── patient/
│   │   │   │   ├── layout.tsx          # Patient tabs + context panel
│   │   │   │   ├── summary.tsx         # Tab 1: Overview + AI insights
│   │   │   │   ├── documents.tsx       # Tab 2: Document viewer (gated)
│   │   │   │   ├── messages.tsx        # Tab 3: Messaging (gated)
│   │   │   │   ├── tasks.tsx           # Tab 4: Todo kanban (gated)
│   │   │   │   └── access.tsx          # Tab 5: Permissions + audit log
│   │   │   └── settings.tsx            # Canned responses, preferences
│   │   ├── caregiver.tsx               # ENHANCED: Invitation management
│   │   ├── caregivers.tsx              # ENHANCED: Patient invite UI
│   │   └── index.tsx                   # ENHANCED: Support team widget
│   └── api/
│       ├── caregivers.$caregiverId.notifications.ts  # NEW: Notification API
│       └── patients.$patientId.audit-log.ts          # NEW: Audit log API
├── lib/
│   └── services/
│       ├── support-queue.server.ts     # NEW: Queue aggregation
│       ├── permission-checker.server.ts # NEW: Permission validation
│       └── caregiver-access.server.ts  # ENHANCED: Accept/decline/resend
├── components/
│   └── support/
│       ├── layout/
│       │   ├── sidebar.tsx             # NEW: Support workspace nav
│       │   └── notification-panel.tsx  # NEW: Navbar notifications
│       └── patient-context-card.tsx    # NEW: Patient metadata sidebar
└── database/
    └── schema.ts                        # ENHANCED: New columns + audit table

workers/
├── ai/
│   └── index.ts                        # ENHANCED: Support queue consumer
└── notifications/
    ├── index.ts                        # ENHANCED: Caregiver email handler
    └── templates/
        └── caregiver-invited.ts        # NEW: Email templates

drizzle/
└── NNNN_add_support_workspace.sql      # NEW: Migration SQL
```

---

## Terminology Conventions

**Internal (code/database):**
- Tables: `patientCaregivers`, `caregiverAuditLog`
- Functions: `getCaregiverPatients()`, `hasCaregiverAccess()`
- Routes: `/dashboard/support/*`

**User-facing (UI/translations):**
- "Support Team" instead of "Caregivers"
- "Support Workspace" instead of "Caregiver Dashboard"
- "Team Member" instead of "Caregiver" (in roster views)

**Rationale:** Historical continuity—database uses `caregiver` naming, but UI reflects patient-friendly terminology. Do not rename tables to avoid migration complexity.

---

**Related Documents:**
- [Full Design Specification](./support-team-overhaul.md)
- [Local Development Guide](../operations/local-development.md)
- [Security Review](../operations/security-review.md)
