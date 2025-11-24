# Support Workspace Architecture & Data Plan

_Last updated: 2025-11-22 11:05 UTC_

## 1. Route Structure & UI Composition
```
app/
└── routes/
    └── dashboard/
        ├── support.tsx                     # queue landing (loader aggregates patient attention)
        ├── support.$patientId/             # parent layout for patient workspace
        │   ├── _layout.tsx                 # tab scaffold, shared loader
        │   ├── summary.tsx
        │   ├── documents.tsx
        │   ├── messages.tsx
        │   ├── tasks.tsx
        │   └── access.tsx
        └── caregivers.tsx (existing, to be enhanced)
```
- **Queue route (`support.tsx`):** loader fetches authenticated caregiver, pulls attention signals + patient overview, returns `{ patients, filters, diagnostics }`; action handles bulk updates (e.g., acknowledge manual review). Component renders filter bar + `PatientCard` list from `app/components/support/patient-card.tsx`.
- **Patient workspace layout:** parent loader fetches patient header info, permissions, attention summary. Child routes hydrate tab-specific data via `defer` where heavy (documents/messages). Tabs share context provider under `app/components/support/patient-context.tsx`.
- **Caregiver enhancements:** keep route path but import shared `SupportAccessTimeline` component and new drawers from `app/components/support/access-drawer.tsx`.

## 2. Shared Constants & Utilities
- Create `app/lib/constants/attention.ts` exporting:
  ```ts
  export type AttentionReason =
    | "unread_message"
    | "overdue_todo"
    | "due_soon_todo"
    | "new_document"
    | "manual_review"
    | "pending_invite"
    | "guideline_alert"
    | "compliance_audit";
  export const attentionConfig: Record<AttentionReason, { label: string; severity: "low"|"medium"|"high"|"critical"; slaMinutes: number; icon: string }> = { ... };
  ```
- Add `app/lib/constants/roles.ts` update: map caregiver roles to feature permissions (documents/messages/tasks/access). Export `CaregiverRole` union (`"view" | "manage"`) plus derived helpers `canManageDocs(role)`, etc.
- Define `app/lib/constants/notifications.ts` for event enums (invitation_sent, role_changed, access_revoked, invite_expiring) consumed by workers + Remix.
- Shared hooks: `usePatientAttention()` (reads loader data) + `usePermissionGate()` to conditionally render actions.

## 3. Loader/Action Contracts
| Route | Loader Data | Actions |
| --- | --- | --- |
| `/dashboard/support` | `{ caregiver, queue: PatientQueueItem[], filters, diagnostics }` | `_intent=acknowledge-manual-review`, `_intent=snooze-patient`, `_intent=apply-filter` (updates URL search params). |
| `/dashboard/support.$patientId/_layout` | `{ patient, permissions, attentionSummary }` | None (view only). |
| `/dashboard/support.$patientId/summary` | `{ guidelineInsights, documentsPreview, todosPreview, messagesPreview }` | Quick actions: `_intent=complete-todo`, `_intent=mark-doc-reviewed`. |
| `/dashboard/support.$patientId/documents` | `{ documents, aiExtractions, auditSnippets }` | `_intent=approve-extraction`, `_intent=upload`, `_intent=share`. |
| `/dashboard/support.$patientId/messages` | `{ threads, currentThread, messages }` | Send message, mark read (reuse server functions). |
| `/dashboard/support.$patientId/tasks` | `{ boardColumns, assignments }` | `_intent=create-card`, `_intent=move-card`, `_intent=update-status`. |
| `/dashboard/support.$patientId/access` | `{ roleSummary, auditEntries, caregiverList }` | `_intent=request-elevation`. |
| `/dashboard/caregivers` | enhanced loader includes `{ caregivers, roleSummaries, auditFeed }`; actions handle invites, resends, revoke, role change. |

## 4. Component Breakdown
- `app/components/support/patient-card.tsx`: queue card with severity badge, action buttons.
- `app/components/support/attention-badge.tsx`: maps `AttentionReason` to icon + label; reused in queue + workspace summary.
- `app/components/support/task-board.tsx`: Kanban board wrapper for tasks tab.
- `app/components/support/access-timeline.tsx`: renders audit entries for caregivers + patients.
- Maintain existing shared primitives (`Card`, `Badge`, `Tabs`), but add `cva` variants for severity coloring.

## 5. Data Fetching Strategy
- Use Remix `defer` with Suspense for heavy tabs (documents/messages) to keep queue-to-workspace navigation snappy.
- Cache queue responses via Attention table (see data model section) + Redis/KV TTL (60s) to meet p95 target.
- Consider loader-scope `Promise.all` for summary tab to avoid multiple sequential DB hits.

## 6. Outstanding Decisions
- Whether `/dashboard/support` replaces `/dashboard/patients` entirely or co-exists behind feature flag.
- URL structure for patient workspace (nested vs modal). Proposed approach ensures deep-linking + Remix data caching.
- Access tab cross-link to patient-managed `/dashboard/caregivers`. Need consistent messaging when caregiver lacks manage rights.

## 7. Data Model Changes & Migration Plan

### 7.1 Patient Attention Signals
Create `patient_attention_events` table to persist attention reasons and decouple queue rendering from live recomputation.
```sql
CREATE TABLE patient_attention_events (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES user(id),
  caregiver_id TEXT REFERENCES user(id),
  reason TEXT NOT NULL,                -- AttentionReason enum
  severity TEXT NOT NULL CHECK (severity IN ('low','medium','high','critical')),
  status TEXT NOT NULL CHECK (status IN ('open','snoozed','cleared')) DEFAULT 'open',
  metadata TEXT,                       -- JSON blob (e.g., counts, docId)
  detected_at INTEGER NOT NULL,
  cleared_at INTEGER,
  expires_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX patient_attention_patient_status_idx ON patient_attention_events(patient_id, status);
CREATE INDEX patient_attention_reason_idx ON patient_attention_events(reason);
```
- Insert/update rows from service layer whenever triggers fire (new message, overdue todo, manual review). Queue loader selects highest severity per patient along with `ARRAY_AGG` reasons for badges.
- Support actions such as `acknowledge` transitioning status to `snoozed` for `expires_at` duration.

### 7.2 Task Board Enhancements
- Extend `todo` table with:
  - `column` enum (`'todo' | 'in_progress' | 'done'`).
  - `position` integer for ordering within column.
  - `assignee_id` referencing caregivers (nullable to allow unassigned).
- Optionally add `support_tasks_activity` table capturing transitions for analytics + audit (fk to audit table below).
- Default existing rows to `column='todo'`, `position` based on `created_at`.

### 7.3 Caregiver Roles & Invitations
- Update `patient_caregivers` schema:
  - Rename `accessLevel` enum to `role` with values `'view'`, `'manage'`.
  - Add `feature_flags` JSON storing per-feature overrides (future-proof).
  - Add `lastAccessedAt` timestamp (populated from audit log) for caregiver UX.
  - Add `invitationExpiresAt` timestamp + unique index to simplify expiration notices.
- Introduce `caregiver_role_events` table (append-only) to power audit + notifications:
```sql
CREATE TABLE caregiver_role_events (
  id TEXT PRIMARY KEY,
  relationship_id TEXT NOT NULL REFERENCES patient_caregivers(id),
  actor_id TEXT NOT NULL REFERENCES user(id),
  event_type TEXT NOT NULL, -- invitation_sent, invitation_accepted, role_changed, access_revoked
  payload TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX caregiver_role_events_relationship_idx ON caregiver_role_events(relationship_id);
```

### 7.4 Unified Support Audit Log
- New table `support_audit_entries` to capture all workspace actions:
```sql
CREATE TABLE support_audit_entries (
  id TEXT PRIMARY KEY,
  actor_id TEXT NOT NULL REFERENCES user(id),
  patient_id TEXT NOT NULL REFERENCES user(id),
  resource_type TEXT NOT NULL,           -- patient_workspace, document, task, message, caregiver_access
  resource_id TEXT,
  action TEXT NOT NULL,                  -- viewed_workspace, sent_message, updated_permissions, etc.
  metadata TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX support_audit_patient_idx ON support_audit_entries(patient_id);
CREATE INDEX support_audit_actor_idx ON support_audit_entries(actor_id);
CREATE INDEX support_audit_resource_idx ON support_audit_entries(resource_type, resource_id);
```
- Document-level auditing can either continue writing to `document_audit_entries` AND mirror critical entries into this table, or migrate consumers to this generalized table.
- Caregiver/patient UI will page through entries filtered on actor or patient; admin tooling can filter by `resource_type`.

### 7.5 Migration Steps
1. **Add enums/constants**: update `app/lib/constants/attention.ts` and `roles.ts`; run `pnpm typegen`.
2. **Create new tables**: `patient_attention_events`, `caregiver_role_events`, `support_audit_entries`.
3. **Alter existing tables**:
   - `patient_caregivers`: rename column `access_level` → `role`, add `feature_flags`, `last_accessed_at`, `invitation_expires_at`.
   - `todo`: add `column`, `position`, `assignee_id`.
4. **Backfill**:
   - Populate `patient_attention_events` from current state (e.g., unread messages, overdue todos) via script.
   - Fill `support_audit_entries` with recent `document_audit_entries` (subset) to seed history.
5. **Update services**: modify `caregiver-access`, `messaging`, `todo`, and document services to emit audit + attention events.
6. **Testing**: extend Vitest suites for new tables (factories + integration) and ensure migrations run via `pnpm db:generate && pnpm db:apply`.

## 8. Worker Bindings, Events, and API Contracts

### 8.1 Worker Binding Updates
| Worker | Binding | Purpose |
| --- | --- | --- |
| `workers/api` | `D1_SUPPORT` (existing) + new `ATTENTION_EVENTS` KV | Serve Remix loaders; KV caches attention snapshots for queue p95 budget. |
| `workers/notifications` | `SUPPORT_NOTIFICATIONS_QUEUE` | Consume relationship + audit events, fan out email/in-app notifications. |
| `workers/analytics` (or create `workers/audit`) | `SUPPORT_AUDIT` D1, `AUDIT_EXPORT_R2` | Persist append-only audit log + provide export worker route. |
| `workers/guideline` | Publish `guideline_alert` events into shared queue (binding `GUIDELINE_ALERT_QUEUE`). |
| New Cron Worker (optional) | `INVITE_EXPIRATION_CRON` | Sweeps pending invites, transitions them to expired and emits notifications. |
- Update corresponding `wrangler.*.jsonc` files with new bindings + run `pnpm typegen` to refresh types in `workers/shared/bindings.ts`.

### 8.2 Event Bus Contracts
Standardize events under `@workers/shared/events.ts`:
```ts
export type SupportEvent =
  | { type: \"patient_attention.created\"; payload: AttentionEventPayload }
  | { type: \"patient_attention.cleared\"; payload: { patientId: string; reason: AttentionReason } }
  | { type: \"caregiver.invitation_sent\"; payload: InvitationPayload }
  | { type: \"caregiver.invitation_accepted\"; payload: RelationshipPayload }
  | { type: \"caregiver.role_changed\"; payload: RoleChangePayload }
  | { type: \"caregiver.access_revoked\"; payload: RelationshipPayload }
  | { type: \"audit.entry_created\"; payload: SupportAuditEntry };
```
- Each event includes `metadata.traceId` + `triggerSource` to ease debugging.
- Notifications worker listens to invitation + role events; queue worker listens to `patient_attention.*` to push SSE/WebSocket updates.
- Audit worker listens to all events to persist entries (double-write for actions triggered outside Remix, e.g., worker ingestion).

### 8.3 API Schemas
Expose typed contracts (document in README or OpenAPI) for internal clients:
```yaml
/api/support/queue:
  get:
    summary: Fetch prioritized patient queue
    parameters:
      - name: filter
        in: query
        schema: { type: string, enum: [\"unread_message\",\"high_priority\",\"pending_invite\"] }
    responses:
      \"200\":
        content:
          application/json:
            schema:
              type: object
              properties:
                patients:
                  type: array
                  items:
                    $ref: \"#/components/schemas/PatientQueueItem\"
```
`PatientQueueItem` schema:
```ts
type PatientQueueItem = {
  patientId: string;
  displayName: string;
  diagnosis: string | null;
  attention: {
    primaryReason: AttentionReason;
    reasons: AttentionReason[];
    severity: \"low\" | \"medium\" | \"high\" | \"critical\";
    detectedAt: string;
  };
  unreadCounts: { messages: number; tasks: number; documents: number };
};
```

Other endpoints:
- `/api/support/patient/:patientId` → returns patient header, permissions, tab prefetch data (used by Remix loader + workers). Accepts `include` query param for `summary|documents|messages|tasks|access`.
- `/api/support/access/audit` → cursor-paginated list of `support_audit_entries` filtered by patient or actor. Supports CSV export via `?format=csv`.
- `/api/support/caregivers/invite` → POST to create invitations; ensures rate limiting (tie into `workers/shared/rate-limit`).

### 8.4 Remoting & Realtime
- SSE endpoint `GET /api/support/queue/stream` served by `workers/api` upgrades connection and pushes JSON patches when `patient_attention_events` mutate. Clients maintain ETag/resume tokens.
- For tasks/messages updates initiated in other contexts, emit `patient_attention.created`/`cleared` events so queue stays consistent without polling.
