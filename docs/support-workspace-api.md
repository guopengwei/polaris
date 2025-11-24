# Support Workspace API Reference

_Last updated: 2025-11-22 11:20 UTC_

This document captures early contracts for the unified support workspace so frontend routes, Cloudflare workers, and future services can collaborate without ambiguity. Schemas are expressed in JSON Schema shorthand; refine further when generating OpenAPI specs.

## 1. Queue & Attention

### `GET /api/support/queue`
- **Auth:** caregiver/admin session (`requireUser` + caregiver persona).
- **Query Params:**
  - `filter?`: comma-separated `AttentionReason` list (`unread_message`, `overdue_todo`, etc.).
  - `search?`: fuzzy search on patient name/email.
  - `page?` / `pageSize?`: pagination (default 1 / 25).
- **Response 200**
```json
{
  "patients": [
    {
      "patientId": "uuid",
      "displayName": "Demo Patient",
      "diagnosis": "Stage II Breast Cancer",
      "attention": {
        "primaryReason": "unread_message",
        "reasons": ["unread_message", "overdue_todo"],
        "severity": "high",
        "detectedAt": "2025-11-22T10:05:00.000Z",
        "summary": "2 unread messages and 1 overdue task"
      },
      "unreadCounts": {
        "messages": 2,
        "tasks": 1,
        "documents": 0
      }
    }
  ],
  "page": 1,
  "pageSize": 25,
  "total": 12
}
```

### `GET /api/support/queue/stream` (SSE)
- **Purpose:** Push queue delta updates <5 s from event.
- **Events:** `patient_attention.created`, `patient_attention.cleared`.
- **Retry token:** include `Last-Event-ID` from SSE to resume missed updates.

## 2. Patient Workspace Data

### `GET /api/support/patient/:patientId`
- **Query `include`**: comma-separated modules (`summary,documents,messages,tasks,access`).
- **Response segments:**
  - `patient`: header info + permission role.
  - `summary`: top-level stats (counts, latest guideline insights).
  - `documents`: list with status + pending extraction flags.
  - `messages`: thread metadata + unread counts.
  - `tasks`: Kanban columns incl. positions/assignees.
  - `access`: caregiver role summary + audit snippet (recent 20 entries).
- Use Remix loaders to request only needed modules per tab to control payload.

### `GET /api/support/access/audit`
- **Query:** `patientId`, optional `actorId`, `cursor`, `limit`, `format`.
- **Response:** JSON list of `support_audit_entries`; when `format=csv`, return streaming CSV with same filters.

## 3. Caregiver Management

### `POST /api/support/caregivers/invite`
- **Body:**
```json
{
  "patientId": "uuid",
  "email": "care@demo.com",
  "role": "view",
  "relationship": "Care Navigator",
  "expiresInDays": 14
}
```
- **Response 201:** `{ "relationshipId": "uuid", "status": "pending" }`.
- Rate limit by patient to prevent abuse.

### `POST /api/support/caregivers/:relationshipId/role`
- Updates role between `view` and `manage`. Emits `caregiver.role_changed` event for notifications.

### `POST /api/support/caregivers/:relationshipId/revoke`
- Revokes access, logs audit entry, and notifies both parties.

## 4. Notifications & Events

Events defined in `app/lib/constants/notifications.ts` drive automation; each worker subscribes accordingly.

| Event | Producer | Consumers |
| --- | --- | --- |
| `caregiver.invitation_sent` | `/dashboard/caregivers` action | Notifications worker (email), audit worker |
| `caregiver.invite_expiring` | Cron worker | Notifications worker, queue stream (optional) |
| `patient_attention.created` | Messaging/Todo/Document services | Queue SSE stream, notifications (caregiver push) |
| `patient_attention.cleared` | Queue action / workspace tab actions | Queue SSE stream |
| `caregiver.role_changed` | Caregiver API | Notifications, audit |

## 5. Error Handling & Telemetry
- Standardize API errors:
```json
{
  "error": {
    "code": "forbidden",
    "message": "You do not have permission to manage this patient.",
    "traceId": "uuid"
  }
}
```
- Include `Cache-Control: private, max-age=30` on queue endpoints when results cached.
- All endpoints emit audit entries via helper (e.g., `logSupportAudit`).

## 6. Next Steps
- Generate OpenAPI spec from these shapes once migrations land.
- Attach schema validators (zod) per endpoint to ensure parity across Remix loaders and worker handlers.
