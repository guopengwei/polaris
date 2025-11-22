# Support Team Workspace Overhaul

**Version:** 2.0
**Last Updated:** 2025-11-22
**Status:** Ready for Implementation

---

## Executive Summary

Transform the caregiver experience from four isolated pages into a unified support workspace with intelligent prioritization, granular permissions, and bidirectional relationship management. This redesign serves patients (who grant access), support team members (who coordinate care), and administrators (who monitor compliance).

**Key Outcomes:**
- 80% reduction in context switching for support team members
- Real-time queue prioritization with AI-powered attention reasons
- Granular per-feature permission controls (documents, timeline, messages, todos)
- Comprehensive audit trail for HIPAA compliance
- Automated email + in-app notifications for all relationship events

---

## Current State Problems

### 1. Context Switching Overhead
**Problem:** Support team members open 4-6 tabs per patient inquiry
**Impact:** Duplicate data fetching, slower triage, cognitive load
**Root Cause:** Each route (overview, patients, todos, messages) independently fetches relationship data

### 2. Missing Prioritization
**Problem:** No "next task" visibility—agents manually scan for urgency
**Impact:** Delayed responses to time-sensitive reviews, buried unread threads
**Root Cause:** No queue service aggregating alerts; `patientCaregivers` lacks attention metadata

### 3. Permission Opacity
**Problem:** Binary view/edit access; caregivers can't see their permissions before entering workspace
**Impact:** Confusion about what they can do; patients can't control feature-level access
**Root Cause:** Simple `accessLevel` enum without granular per-feature controls

### 4. Communication Gaps
**Problem:** Email invitations shared manually; no in-app notifications
**Impact:** Missed invitations; no visibility when permissions change
**Root Cause:** No notification queue integration for caregiver events

### 5. No Audit Transparency
**Problem:** Patients don't know when support team accessed their data
**Impact:** Trust issues; compliance gaps
**Root Cause:** No audit log table tracking caregiver actions

---

## Solution Architecture

### A. Support Team Workspace

**New Route Group:** `/dashboard/support/*`

#### 1. Queue View (`/dashboard/support/queue`)

**Purpose:** Prioritized inbox showing all patients requiring attention

**Data Sources:**
- `patientCaregivers` - relationships, attention reasons, priority
- `messageThreads` - unread message counts
- `todos` - overdue task counts
- `documentProcessingJobs` - manual review needed flags
- `patientProfiles` - diagnosis, stage for context

**Features:**
- Cards sorted by: High priority → Attention reason severity → Last interaction
- Quick filters: Show only (Unread, High Priority, Pending Invites)
- Metrics bar: X active patients, Y unread threads, Z overdue tasks
- Patient card displays:
  - Name, diagnosis, stage
  - Unread message badge
  - Attention reason badge (Needs Manual Review, New Document, Overdue Todo)
  - Last interaction timestamp
  - Quick actions: Open Workspace, Mark Acknowledged

**Loader Strategy:**
- Single query joining relationships + profiles + message counts + todo counts
- Composite index on `(caregiver_id, attention_reason, priority, last_interaction_at)`
- Target: <800ms p95 load time for 50 patients

---

#### 2. Patient Workspace (`/dashboard/support/patient/:relationshipId`)

**Purpose:** Unified view of single patient with embedded tools

**Layout:**
- **Left sidebar (256px, collapsible):** Patient context card
  - Photo, name, email
  - Diagnosis, stage, care facility
  - Diagnosis date, last upload
  - AI summary snippet (latest assistant conversation)
- **Center (flex-1):** Tab navigation + content
- **Right sidebar (320px, collapsible):** Quick actions
  - Send Message
  - Add Todo
  - Update Assignment Notes
  - View Full Timeline

**5 Tabs (permission-gated):**

**Tab 1: Summary** (always accessible)
- Hero card: Diagnosis, stage, care facility, diagnosis date
- Care team roster: All caregivers with specializations, last interaction
- Signal board (3-column grid):
  1. AI Insights: Latest assistant summary
  2. Recent Documents: Last 3 uploads with status badges
  3. Open Tasks: Overdue + upcoming support-assigned todos
- Quick actions: Send Message, Add Todo, Update Notes

**Tab 2: Documents** (requires `permissions.documents !== "none"`)
- Reuse existing `DocumentList` component, scoped to patient
- **View-only users:** Can read documents, see AI extractions, view processing status
- **Manage users:** Can approve manual reviews, add internal annotations (not visible to patient), request clarification
- Permission check in loader: 403 if no access
- Alert banner if view-only: "You have view-only access. Contact patient to request edit permissions."

**Tab 3: Messages** (requires `permissions.messages === "enabled"`)
- Top bar: Patient context strip (diagnosis, stage, last upload) + "Escalate to Clinician" button
- Left panel (280px): Thread history (future: support multi-thread)
- Right panel (flex-1): Message list + composer with markdown editor
- Canned response dropdown with placeholders: `{{patientName}}`, `{{documentType}}`
- Read receipts: Auto-mark messages as read, decrement `unreadCountCaregiver`, trigger queue update
- Action: Send message → update `lastInteractionAt` → enqueue queue update → audit log

**Tab 4: Tasks** (requires `permissions.todos !== "none"`)
- Kanban board: To Do, In Progress, Done columns
- Scoped to `todos.scope = "support"` and `todos.patientId = relationship.patientId`
- **View-only users:** Can see tasks
- **Manage users:** Can create/assign/complete tasks
- Todo cards show: Title, assignee, due date, priority badge, linked document/message

**Tab 5: Access** (always accessible)
- Caregiver roster: List all support team members with status (pending/accepted/revoked)
- Permission details table:
  | Feature | Access Level |
  |---------|--------------|
  | Documents | View Only / Manage / None |
  | Timeline | View Only / Manage / None |
  | Messages | Enabled / Disabled |
  | Tasks | View Only / Manage / None |
  | Biomarkers | View Only / Manage / None |
  | Assistant | View / Disabled |
- Audit log viewer (last 50 actions): Who accessed what when
- Invitation management:
  - Caregivers see their invite status, expiry countdown
  - "Request Re-invite" button if revoked/expired
  - Admins can resend invites, force-revoke access

---

### B. Patient Dashboard Enhancements

**Route:** `/dashboard/caregivers` (enhanced), `/dashboard` (widget added)

#### 1. Dashboard Widget

**Location:** Patient overview page (`/dashboard`)

**Component:** `SupportTeamPanel`

**Data:**
- Active caregiver count
- Pending invitation count
- Recent activity (last 7 days): Who accessed what when (from audit log)

**UI:**
- Empty state: "Invite your first support team member" with CTA
- Populated state: Show counts + recent activity list (3 most recent)
- Link to full caregivers management page

---

#### 2. Enhanced Caregiver Management Page

**Route:** `/dashboard/caregivers`

**Tabs:**

**Tab 1: Team Members** (existing, enhanced)

**Section A: Invite Form**
- Email field (required, validated)
- Relationship field (optional): "Mother", "Spouse", "Care Navigator"
- Access level toggle: View Only / Can Manage
- Submit → Creates pending relationship, sets 7-day expiry, enqueues email notification

**Section B: Active Team Members**
- Card per caregiver showing:
  - Name, email, relationship badge
  - Permission summary: "Can Manage" or "View Only" with shield/eye icon
  - Granular permission chips: Documents (Edit), Timeline (View), Messages (Enabled)
  - Last interaction timestamp
  - Unread message badge
- Actions per card:
  - **Permission toggle:** Click to change View ↔ Manage (enqueues permission change notification)
  - **Advanced permissions (future):** Modal with per-feature dropdowns
  - **Revoke access:** Confirmation dialog → sets status to revoked → notifies caregiver

**Section C: Pending Invitations**
- Card per pending invite showing:
  - Name/email, relationship badge
  - Invited date (relative timestamp)
  - **Expiry countdown badge:**
    - Green: 7-2 days remaining
    - Yellow: <24 hours
    - Red: Expired
- Actions per card:
  - **Resend invitation:** Extends expiry by 7 days, increments reminder count, sends email
  - **Cancel invitation:** Revokes invite before acceptance

**Section D: Revoked Members** (collapsed by default)
- History of removed access for reference

**Tab 2: Recent Activity** (new)

**Component:** `AuditLogViewer`

**Data:** Last 50 entries from `caregiverAuditLog` for this patient

**Table columns:**
- Team Member (actor name)
- Action (Viewed Document, Sent Message, Updated Permissions)
- Details (e.g., document title, permission change)
- Date (relative timestamp)

**Use Case:** Transparency for patient; compliance for admins

---

### C. Support Team Member Dashboard

**Route:** `/dashboard/caregiver` (enhanced)

#### Sections

**Section 1: Pending Invitations**

**Component:** `PendingInvitationCard`

**Data per card:**
- Patient name, email
- Relationship badge (if provided)
- Patient diagnosis, stage (from profile)
- Invited date
- **Expiry countdown** (caregiver perspective)
- Access level preview: "You will have View Only access" or "You will be able to manage this patient's data"

**Actions:**
- **Accept:** Sets status to accepted, sets `acceptedAt`, notifies patient, redirects to workspace
- **Decline:** Sets status to revoked, sets `revokedAt`, notifies patient, removes from list
- **Expand details:** Shows invited date, full permission breakdown

**Disabled state:** If expired, accept button grayed out with tooltip "This invitation has expired. Ask the patient to resend."

---

**Section 2: Active Patients**

**Component:** `ActivePatientCard`

**Data per card:**
- Patient name, relationship badge
- Patient diagnosis (one-liner)
- **Permission summary:**
  - Icon: Shield (manage) or Eye (view-only)
  - Text: "Can Manage" or "View Only"
  - Link: "View Details" → opens Access tab in workspace
- **Granular permission chips** (if permissions JSON exists):
  - Documents: Edit (green checkmark badge)
  - Timeline: View (eye badge)
  - Messages: Enabled (checkmark badge)
- Unread message badge (count)
- Last interaction timestamp

**Actions:**
- **Open Workspace:** Primary button → `/dashboard/support/patient/:id`
- **Message Patient:** Secondary button → Direct to messages tab
- **Dropdown menu:**
  - Remove My Access (self-revoke with confirmation dialog)

---

**Section 3: Notification Center**

**Component:** `NotificationPanel` (navbar bell icon)

**Features:**
- Unread badge count on bell icon
- Dropdown panel showing:
  - New invitations (with Accept/Decline inline buttons)
  - Permission changes (e.g., "Your access to Jane Doe was changed to View Only")
  - New patient messages
  - New documents uploaded
  - Tasks assigned to you
- Click notification → Mark as read, navigate to action URL
- API endpoint: `/api/caregivers/:id/notifications` (last 20 notifications)

---

## Data Model Changes

### Schema Extensions

**Table: `patient_caregivers`** (extend existing)

Add columns:
```
last_interaction_at         TIMESTAMP       -- Updated on message/doc/task actions
assignment_notes            TEXT            -- Why added, specialization notes
specialization              TEXT            -- Enum: general, billing, navigator, oncology_nurse, clinical_researcher
attention_reason            TEXT            -- Enum: none, unread_message, overdue_todo, pending_invite, new_document, needs_manual_review, ai_insight_ready
priority                    TEXT            -- Enum: standard, high
metadata                    JSON            -- Extensibility (SLA targets, custom tags)
invitation_expires_at       TIMESTAMP       -- 7 days from invited_at
last_reminder_sent_at       TIMESTAMP       -- Last resend timestamp
reminder_count              INTEGER         -- Number of reminders sent
permissions                 JSON            -- Future: Per-feature permissions
```

**Indexes:**
```sql
-- Queue optimization
CREATE INDEX patient_caregivers_queue_idx
  ON patient_caregivers(caregiver_id, attention_reason, priority, last_interaction_at)
  WHERE deleted_at IS NULL AND status = 'accepted';

-- Pending invite detection
CREATE INDEX patient_caregivers_pending_stale_idx
  ON patient_caregivers(status, invited_at)
  WHERE status = 'pending' AND deleted_at IS NULL;
```

---

**Table: `caregiver_audit_log`** (new)

```
id                  TEXT PRIMARY KEY
relationship_id     TEXT REFERENCES patient_caregivers (CASCADE DELETE)
actor_id            TEXT REFERENCES user (CASCADE DELETE)
actor_role          TEXT            -- Enum: patient, caregiver, admin
action              TEXT            -- Enum: invited, accepted, declined_invitation, revoked,
                                    --       permission_updated, viewed_patient, sent_message,
                                    --       viewed_document, updated_notes
details             JSON            -- Action-specific metadata
ip_address          TEXT
user_agent          TEXT
trace_id            TEXT            -- Cross-worker correlation
created_at          TIMESTAMP
```

**Indexes:**
```sql
CREATE INDEX caregiver_audit_relationship_idx ON caregiver_audit_log(relationship_id);
CREATE INDEX caregiver_audit_created_idx ON caregiver_audit_log(created_at);
```

---

### Migration Strategy

**Migration file:** `drizzle/NNNN_add_support_workspace_fields.sql`

**Steps:**
1. Add new columns to `patient_caregivers` with defaults
2. Backfill `invitation_expires_at` for existing pending invites: `invited_at + 7 days`
3. Create `caregiver_audit_log` table
4. Create composite indexes
5. Set `attention_reason = 'none'` for all existing relationships

**Rollback plan:** Drop new columns, drop new table, drop indexes

---

## Worker Architecture

### Support Queue System

**Queue:** `SUPPORT_QUEUE` (Cloudflare Queue binding)

**Producer:** App worker (message send, todo create, document process actions)

**Consumer:** AI Worker (`workers/ai/index.ts`)

**Job Payload:**
```typescript
{
  relationshipId: string;
  trigger: "message_sent" | "todo_created" | "document_uploaded" | "manual_review_needed" | "cron";
}
```

**Consumer Logic:**
1. Fetch relationship
2. Count unread messages for caregiver
3. Count overdue todos assigned to caregiver
4. Check if any `documentProcessingJobs.status = 'needs_manual_review'`
5. Check if invitation pending >48h
6. Calculate attention reason:
   - `needs_manual_review` if doc jobs need review (highest priority)
   - `unread_message` if unread count > 0
   - `overdue_todo` if overdue count > 0
   - `new_document` if recent upload <24h
   - `pending_invite` if pending >48h
   - `ai_insight_ready` if new assistant summary
   - `none` otherwise
7. Set priority to `high` if multiple alerts exist
8. Update `patient_caregivers` (attention_reason, priority)
9. If reason changed from `none`, enqueue notification to caregiver

**Trigger Points:**
- Message send → Enqueue
- Todo created/updated → Enqueue
- Document processing complete → Enqueue if needs_manual_review
- **Hourly cron:** Scan all pending invites >48h, enqueue updates

**Performance Target:** <5s from trigger to attention reason update

---

### Notification System

**Queue:** `NOTIFICATION_QUEUE` (existing binding)

**Producer:** App worker (invite, resend, revoke, permission change, accept, decline actions)

**Consumer:** Notification Worker (`workers/notifications/index.ts`)

**Job Types:**

1. **`caregiver_invited`**
   - Trigger: Patient sends invitation
   - Email: Professional template with acceptance link, 7-day expiry warning
   - In-app: Insert notification record for caregiver

2. **`caregiver_invitation_reminder`**
   - Trigger: Patient clicks resend
   - Email: Reminder with extended expiry date

3. **`caregiver_accepted`**
   - Trigger: Caregiver accepts invitation
   - Email to patient: "[Name] accepted your invitation"

4. **`caregiver_declined`**
   - Trigger: Caregiver declines invitation
   - Email to patient: "[Name] declined your invitation"

5. **`caregiver_access_revoked`**
   - Trigger: Patient or caregiver revokes access
   - Email to caregiver: "Your access to [Patient] has been removed"

6. **`caregiver_permission_updated`**
   - Trigger: Patient changes permissions
   - Email to caregiver: "Your permissions for [Patient] have changed"
   - In-app: Notification with before/after comparison

**Email Template Requirements:**
- Plain text + HTML versions
- Responsive design
- Clear CTAs with deep links
- Expiry warnings
- Contact info for questions

---

## Permission System

### Permission Model

**Current:** Simple `accessLevel` enum (view | edit)

**Future (Phase 2):** Granular `permissions` JSON field

**Structure:**
```json
{
  "documents": "view" | "edit" | "none",
  "timeline": "view" | "edit" | "none",
  "messages": "enabled" | "disabled",
  "biomarkers": "view" | "edit" | "none",
  "todos": "view" | "edit" | "none",
  "assistant": "view" | "disabled"
}
```

**Migration Path:**
1. Add `permissions` column as nullable JSON
2. Keep `accessLevel` for backward compatibility
3. Implement permission checker with fallback:
   - If `permissions` exists, use it
   - Else map `accessLevel`: view → all "view", edit → all "edit"
4. Gradually migrate existing relationships
5. Deprecate `accessLevel` after full adoption

---

### Permission Enforcement

**Service:** `app/lib/services/permission-checker.server.ts`

**Function:** `checkCaregiverPermission()`

**Parameters:**
- `relationshipId` - Which patient relationship
- `caregiverId` - Which support team member
- `feature` - Which feature (documents, timeline, messages, todos, biomarkers, assistant)
- `requiredLevel` - What level needed (view, edit, enabled)

**Returns:** `boolean`

**Logic:**
1. Fetch relationship
2. Validate caregiverId matches and status is accepted
3. Parse permissions JSON (fallback to accessLevel if null)
4. Get feature permission level
5. Compare required level:
   - If required "edit", return true only if permission is "edit"
   - If required "enabled", return true only if permission is "enabled"
   - If required "view", return true if permission is "view" or "edit"

**Applied in Loaders:**
- Every patient workspace route checks permission before loading data
- Return 403 if insufficient access
- Pass `canEdit` flag to component for conditional UI

**Applied in Actions:**
- Message send: Check `messages === "enabled"`
- Todo create: Check `todos === "edit"`
- Document annotation: Check `documents === "edit"`

---

## Security & Compliance

### Authentication
- All routes use `requireUser(request.headers)` pattern (no middleware per CLAUDE.md)
- Every patient data access validates `hasCaregiverAccess()` + `status = 'accepted'`
- Permission checker validates feature-level access

### Audit Logging
**What to log:**
- All caregiver actions (invited, accepted, revoked, permission_updated, viewed_patient, sent_message, viewed_document, updated_notes)
- Actor ID, role (patient/caregiver/admin)
- Timestamp, IP address, user agent
- Trace ID for cross-worker correlation

**What NOT to log:**
- Message content
- Patient health data
- Document contents
- Only IDs and action types

**Retention:**
- 90 days in D1
- Export to R2 for long-term compliance (future)

### Rate Limiting
- Queue API: 10 req/min per caregiver
- Message sending: 30 msg/hour per relationship
- Document access: No limit (read-only)

### Input Validation
- All form data validated with Zod schemas
- XSS prevention: React auto-escaping + CSP nonces
- SQL injection: Drizzle ORM parameterized queries

---

## Implementation Roadmap

### Phase A: Foundation (Weeks 1-2)

**A1. Database Schema**
- [ ] Create migration file `NNNN_add_support_workspace_fields.sql`
- [ ] Add new columns to `patient_caregivers`
- [ ] Create `caregiver_audit_log` table
- [ ] Create composite indexes
- [ ] Test migration locally: `pnpm db:apply`
- [ ] Backfill `invitation_expires_at` for pending invites

**A2. Service Layer**
- [ ] Create `app/lib/services/support-queue.server.ts`
  - Implement `getSupportQueue(caregiverId)` function
  - Join relationships + profiles + message counts + todo counts
  - Return QueueItem[] sorted by priority + attention reason
- [ ] Create `app/lib/services/permission-checker.server.ts`
  - Implement `checkCaregiverPermission()` function
  - Add fallback logic for legacy accessLevel
- [ ] Extend `app/lib/services/caregiver-access.server.ts`
  - Add `acceptInvitation()` function
  - Add `declineInvitation()` function
  - Add `resendInvitation()` function
  - Update `inviteCaregiver()` to set expiry, enqueue notification
  - Update `revokeAccess()` to allow self-revoke
  - Update `updateCaregiverAccessLevel()` to enqueue notification
- [ ] Create `app/lib/services/audit-logger.server.ts`
  - Implement `logCaregiverAction()` function
  - Add PII redaction
  - Include trace ID from request

**A3. Worker Bindings**
- [ ] Add `SUPPORT_QUEUE` binding to `wrangler.jsonc` (queue name: `polaris-support`)
- [ ] Add queue consumer to `workers/ai/index.ts`
  - Implement attention reason calculation
  - Update `patient_caregivers` (attention_reason, priority)
  - Enqueue notification if reason changed
- [ ] Add hourly cron trigger to `wrangler.jsonc` for stale invite detection
- [ ] Add caregiver notification handlers to `workers/notifications/index.ts`
  - `caregiver_invited` email template
  - `caregiver_invitation_reminder` email template
  - `caregiver_accepted` email template
  - `caregiver_permission_updated` email template
- [ ] Run `pnpm typegen` to regenerate bindings

---

### Phase B: Support Workspace Routes (Weeks 3-4)

**B1. Route Structure**
- [ ] Add `/dashboard/support` route group to `app/routes.ts`
- [ ] Create `app/routes/dashboard/support/layout.tsx`
  - Three-pane shell with `SidebarProvider`
  - Import `SupportSidebar` component
- [ ] Create `app/components/support/layout/sidebar.tsx`
  - Queue summary card
  - Nav items: Queue (default), Settings
  - Quick filters component

**B2. Queue Page**
- [ ] Create `app/routes/dashboard/support/queue.tsx`
  - Loader: Call `getSupportQueue(user.id)`
  - Sort by priority + attention reason + last interaction
  - Prefetch first 20 patient relationships
- [ ] Create `app/components/support/queue-card.tsx`
  - Display patient name, diagnosis, unread badge, attention reason badge
  - Quick actions: Open Workspace, Mark Acknowledged
  - Prefetch link to patient workspace

**B3. Patient Workspace Layout**
- [ ] Create `app/routes/dashboard/support/patient/layout.tsx`
  - Three-column responsive design
  - Left: Patient context card component
  - Center: Tab navigation + Outlet
  - Right: Quick actions rail
  - Loader: Fetch relationship + parse permissions
- [ ] Create `app/components/support/patient-context-card.tsx`
  - Patient photo, name, diagnosis, stage
  - AI summary snippet
  - Link to full profile

**B4. Backward Compatibility**
- [ ] Update `app/routes/dashboard/caregiver.tsx` loader
  - Add redirect: If caregiver role, redirect to `/dashboard/support/queue`
- [ ] Update `app/routes/dashboard/patients.tsx` loader
  - Add redirect: If caregiver role + relationshipId param, redirect to `/dashboard/support/patient/:id`

---

### Phase C: Patient Workspace Tabs (Weeks 5-6)

**C1. Summary Tab**
- [ ] Create `app/routes/dashboard/support/patient/summary.tsx`
  - Loader: Parallel fetch relationship, profile, latest docs, open todos, assistant summary, guideline match
  - Permission check: Always accessible
- [ ] Build UI components:
  - Hero card (diagnosis, stage, care facility)
  - Care team roster (all caregivers with specializations)
  - Signal board (AI insights, recent docs, open tasks)

**C2. Documents Tab**
- [ ] Create `app/routes/dashboard/support/patient/documents.tsx`
  - Loader: Check `permissions.documents !== "none"`, 403 if no access
  - Fetch `canEdit` flag for conditional UI
  - Load patient documents
- [ ] Import existing `DocumentList` component
- [ ] Add caregiver-specific actions (if canEdit):
  - Approve manual review button
  - Request clarification button
  - Internal annotation form (not visible to patient)
- [ ] Add view-only alert banner if !canEdit

**C3. Messages Tab**
- [ ] Create `app/routes/dashboard/support/patient/messages.tsx`
  - Loader: Check `permissions.messages === "enabled"`, 403 if no access
  - Fetch thread + messages
  - Load canned response templates
  - Action: Send message, update lastInteractionAt, enqueue queue update, audit log
- [ ] Build UI:
  - Patient context top bar (diagnosis, stage, escalate button)
  - Thread panel (left)
  - Message list + composer (right)
  - Read receipt logic: Mark messages as read on mount

**C4. Tasks Tab**
- [ ] Create `app/routes/dashboard/support/patient/tasks.tsx`
  - Loader: Check `permissions.todos !== "none"`, 403 if no access
  - Fetch support-scoped todos (`scope = "support"`)
  - Fetch `canEdit` flag
  - Action: Create/update/complete todos (if canEdit)
- [ ] Build Kanban UI:
  - Three columns: To Do, In Progress, Done
  - Drag-and-drop (if canEdit)
  - Create todo modal (if canEdit)

**C5. Access Tab**
- [ ] Create `app/routes/dashboard/support/patient/access.tsx`
  - Loader: Always accessible
  - Fetch all caregivers for this patient
  - Fetch audit log entries (last 50)
- [ ] Build UI:
  - Caregiver roster table
  - Permission details table
  - Audit log viewer component
  - Invitation management section (caregiver perspective)

---

### Phase D: Patient Dashboard Enhancements (Weeks 7-8)

**D1. Dashboard Widget**
- [ ] Create `getSupportTeamSummary(patientId)` in `app/lib/services/patient-dashboard.server.ts`
  - Count active/pending caregivers
  - Fetch recent activity from audit log (last 7 days, limit 3)
- [ ] Update `getPatientDashboardOverview()` to include support team data
- [ ] Create `app/components/patient/support-team-panel.tsx`
  - Display active/pending counts
  - Show recent activity list
  - Empty state: Invite first member CTA
  - Link to `/dashboard/caregivers`
- [ ] Add panel to `app/routes/dashboard/index.tsx` grid

**D2. Enhanced Caregivers Page**
- [ ] Update `app/routes/dashboard/caregivers.tsx` loader
  - Fetch relationships with `invitationExpiresAt`, `lastReminderSentAt`
  - Add patient profile join for diagnosis data
- [ ] Update `app/routes/dashboard/caregivers.tsx` action
  - Add `resend-invitation` intent handler
  - Update `invite-caregiver` to set expiry, enqueue email
  - Update `update-access-level` to enqueue permission change notification
  - Update `revoke-access` to audit log
- [ ] Create `InvitationExpiryBadge` component
  - Show countdown (7d → hours → expired)
  - Color-coded (green → yellow → red)
- [ ] Update `CaregiverCard` component
  - Add expiry badge to pending cards
  - Add resend button (pending section)
  - Add granular permission chips (active section)
  - Add last interaction timestamp

**D3. Activity Log Tab**
- [ ] Add tab navigation to caregivers page
  - Tab 1: Team Members (existing, enhanced)
  - Tab 2: Recent Activity (new)
- [ ] Create `AuditLogViewer` component
  - Fetch from `/api/patients/:patientId/audit-log`
  - Table with columns: Team Member, Action, Details, Date
  - Pagination (show 50 per page)
- [ ] Create `app/routes/api/patients.$patientId.audit-log.ts`
  - Loader: Validate user is patient
  - Query audit log, join with user names
  - Return last 50 entries

---

### Phase E: Caregiver Dashboard Enhancements (Week 9)

**E1. Invitation Cards**
- [ ] Update `app/routes/dashboard/caregiver.tsx` loader
  - Add patient profile join for diagnosis, stage
  - Add `invitationExpiresAt` to query
- [ ] Create `PendingInvitationCard` component
  - Show patient name, diagnosis, relationship
  - Expiry countdown badge
  - Expandable details (access level, invited date)
  - Accept button (disabled if expired)
  - Decline button
- [ ] Update `app/routes/dashboard/caregiver.tsx` action
  - Add `accept-invitation` intent handler (calls `acceptInvitation()`, notifies patient)
  - Add `decline-invitation` intent handler (calls `declineInvitation()`, notifies patient)

**E2. Active Patient Cards**
- [ ] Update caregiver loader to include:
  - `permissions` JSON field
  - `lastInteractionAt` timestamp
  - Unread message count
- [ ] Create `ActivePatientCard` component
  - Permission summary (shield icon for manage, eye for view-only)
  - Granular permission chips (Documents: Edit, Timeline: View, etc.)
  - Unread message badge
  - Last interaction timestamp
  - Quick actions: Open Workspace, Message Patient, Remove My Access (dropdown)
- [ ] Create `PermissionChip` component
  - Conditional icon (checkmark for edit/enabled, eye for view)
  - Conditional color (green for edit, gray for view)
- [ ] Update `app/routes/dashboard/caregiver.tsx` action
  - Add `revoke-self-access` intent handler (calls `revokeAccess()` with caregiver as actor, notifies patient)

**E3. Notification Center**
- [ ] Create `app/components/support/layout/notification-panel.tsx`
  - Bell icon with unread badge
  - Dropdown menu with notification list
  - Click handler: Mark as read, navigate to action URL
- [ ] Create `app/routes/api/caregivers.$caregiverId.notifications.ts`
  - Loader: Fetch notifications for caregiver (last 20)
  - Filter types: support_team_invitation, caregiver_permission_updated, patient_new_message, patient_new_document, patient_todo_assigned
  - Count unread
- [ ] Add notification panel to support workspace navbar

---

### Phase F: Testing & Analytics (Week 10)

**F1. Integration Tests**
- [ ] Test queue loader performance with 50 patients (target <800ms)
- [ ] Test permission checks across all workspace routes (403 if no access)
- [ ] Test attention reason updates triggered by message/todo/doc events (<5s latency)
- [ ] Test email delivery end-to-end (invitation, reminder, permission change)
- [ ] Test audit log captures all required actions (viewed_patient, sent_message, etc.)
- [ ] Test self-revoke flow (caregiver removes access, patient notified)

**F2. Analytics Engine Metrics**
- [ ] Add datapoints to all loaders/actions:
  - `support.queue.load_time` (p50/p95/p99)
  - `support.queue.item_count` (distribution)
  - `support.message.send` (count, failures)
  - `support.document.view` (count)
  - `support.todo.create` (count)
  - `support.attention_reason` (distribution)
  - `support.invitation.pending_duration` (time to acceptance)
- [ ] Create Analytics Engine query dashboard

**F3. Error Reporting**
- [ ] Integrate `reportError()` in all catch blocks
- [ ] Redact PII (patient names, emails, health data)
- [ ] Include trace IDs, relationshipIds (hashed) for correlation

---

### Phase G: Rollout (Week 11-12)

**G1. Feature Flag Setup**
- [ ] Add `ENABLE_SUPPORT_WORKSPACE` env var to `.dev.vars` and `wrangler.jsonc`
- [ ] Gate all new routes with flag check in loaders
- [ ] If flag off, return 404

**G2. Staged Rollout**
- [ ] **Internal (1-2 caregivers):**
  - Enable flag in staging
  - Test all features with real patient data
  - Collect feedback via in-app survey
- [ ] **Beta (10-20% of caregivers):**
  - Add `user.metadata.betaFeatures` flag
  - Redirect beta users to new workspace
  - Monitor error rates, queue load times
  - Survey beta users after 1 week
- [ ] **General Availability:**
  - Set `ENABLE_SUPPORT_WORKSPACE=true` for all
  - Redirect old routes permanently
  - Monitor metrics for 48 hours
  - Deprecate old caregiver overview route

**G3. Documentation**
- [ ] Update user guide with support workspace features
- [ ] Document permission model (view vs manage, per-feature)
- [ ] Create runbook for queue debugging (D1 query inspection, trace ID correlation)
- [ ] Add architecture diagram showing worker coordination

**G4. Rollback Plan**
- [ ] If critical bug: Set `ENABLE_SUPPORT_WORKSPACE=false`, redeploy
- [ ] Old routes remain functional (backward compatibility preserved)
- [ ] No data migration required (new columns nullable, backward compatible)

---

## Success Metrics

### Quantitative
- Queue page load time: <800ms p95 with 50 active patients
- Context switching reduction: 80% of support tasks completed within workspace (measured via Analytics Engine events)
- Audit log coverage: 100% of permission changes, message sends, document views tracked
- Queue update latency: <5s from trigger event to `attentionReason` update
- D1 query performance: <200ms for queue aggregation query

### Qualitative
- Caregiver feedback: Post-beta survey (ease of triage, context sufficiency, feature gaps)
- Patient impact: No increase in access-related support tickets
- Compliance: Security review confirms audit logging meets HIPAA requirements

---

## File Structure

```
app/
├── routes/
│   ├── dashboard/
│   │   ├── support/                         # NEW
│   │   │   ├── layout.tsx                   # Workspace shell
│   │   │   ├── queue.tsx                    # Prioritized queue
│   │   │   ├── patient/
│   │   │   │   ├── layout.tsx               # Patient tabs + context
│   │   │   │   ├── summary.tsx              # Tab 1: Overview
│   │   │   │   ├── documents.tsx            # Tab 2: Documents
│   │   │   │   ├── messages.tsx             # Tab 3: Messages
│   │   │   │   ├── tasks.tsx                # Tab 4: Tasks
│   │   │   │   └── access.tsx               # Tab 5: Access
│   │   │   └── settings.tsx                 # Workspace settings
│   │   ├── caregiver.tsx                    # ENHANCED: Invitation mgmt
│   │   ├── caregivers.tsx                   # ENHANCED: Patient invite UI
│   │   └── index.tsx                        # ENHANCED: Support widget
│   └── api/
│       ├── caregivers.$caregiverId.notifications.ts  # NEW
│       └── patients.$patientId.audit-log.ts          # NEW
├── lib/
│   └── services/
│       ├── support-queue.server.ts          # NEW: Queue aggregation
│       ├── permission-checker.server.ts     # NEW: Permission validation
│       ├── audit-logger.server.ts           # NEW: Audit logging
│       └── caregiver-access.server.ts       # ENHANCED
├── components/
│   ├── support/
│   │   ├── layout/
│   │   │   ├── sidebar.tsx                  # NEW: Workspace nav
│   │   │   └── notification-panel.tsx       # NEW: Notifications
│   │   ├── queue-card.tsx                   # NEW: Queue item
│   │   └── patient-context-card.tsx         # NEW: Patient sidebar
│   └── patient/
│       └── support-team-panel.tsx           # NEW: Dashboard widget
└── database/
    └── schema.ts                            # ENHANCED

workers/
├── ai/
│   └── index.ts                             # ENHANCED: Queue consumer
└── notifications/
    ├── index.ts                             # ENHANCED: Email handler
    └── templates/
        ├── caregiver-invited.ts             # NEW
        ├── caregiver-reminder.ts            # NEW
        └── permission-updated.ts            # NEW

drizzle/
└── NNNN_add_support_workspace_fields.sql    # NEW: Migration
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

**Rationale:** Historical continuity—database uses `caregiver` naming from initial design, but UI reflects patient-friendly terminology. Do not rename tables to avoid migration complexity.

---

## Appendix: Reference Documents

- **Full Design with Code Samples:** [support-team-overhaul-summary.md](./support-team-overhaul-summary.md)
- **Local Development Guide:** [../operations/local-development.md](../operations/local-development.md)
- **Security Review:** [../operations/security-review.md](../operations/security-review.md)
- **CLAUDE.md Project Instructions:** [../../CLAUDE.md](../../CLAUDE.md)
