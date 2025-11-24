# Support Workspace Migration Checklist

_Last updated: 2025-11-22 11:32 UTC_

This note tracks the schema deltas required for the support workspace and provides commands for generating/verifying the corresponding Drizzle migrations once ready to apply.

## 1. Tables Added
- `patient_attention_events`: persists attention reasons, severity, status, timestamps, and optional metadata per patient.
- `caregiver_role_events`: append-only log for invites, acceptance, role changes, revocations.
- `support_audit_entries`: unified audit journal for workspace activity (documents, tasks, messages, permission changes).

## 2. Columns Added / Updated
- `patient_caregivers`
  - `role` (enum `view | manage`) alongside existing `access_level` for compatibility.
  - `feature_flags` (JSON text) for scoped overrides.
  - `invitation_expires_at`, `last_accessed_at` timestamps.
- `todo`
  - `column` enum (`todo | in_progress | done`) for Kanban lanes.
  - `position` integer for ordering within a column.
  - `assignee_id` referencing `user.id` (nullable) to track responsible caregiver.

## 3. Migration Generation Steps
1. Ensure schema file changes are committed/staged (`app/lib/database/schema.ts`).
2. Generate migrations via Drizzle (creates SQL under `drizzle/`):
   ```bash
   pnpm db:generate
   ```
3. Review the generated SQL to confirm:
   - New tables include required indexes/foreign keys.
   - Existing tables gain the new columns with sensible defaults.
4. Apply against local D1 for validation:
   ```bash
   pnpm db:apply
   ```
5. Run targeted tests touching affected services:
   ```bash
   pnpm test --filter "caregiver" --filter "todo" --filter "support"
   ```
6. Once QA’d, include the new SQL migration(s) plus updated schema/types in the PR.

## 4. Backfill / Data Scripts (Post-Migration)
- Seed `patient_attention_events` from current unread messages/overdue todos.
- Populate `support_audit_entries` with recent `document_audit_entries` (if needed) via one-off script under `scripts/`.
- Update existing `patient_caregivers.access_level` rows to set `role` before deprecating the old column.

> Note: Do **not** edit generated SQL manually; rerun `pnpm db:generate` after each schema tweak until the migration output matches expectations.

## 5. Baseline Reset (Nov 22, 2025)
- Drizzle metadata was reset and `pnpm db:generate` produced `drizzle/0000_peaceful_kat_farrell.sql`, which now serves as the canonical baseline schema.
- Legacy migrations (`drizzle/0000_outgoing_azazel.sql` .. `0008_store_round_raw_response.sql`) are retained only for historical reference; Drizzle no longer tracks them. If needed, archive them separately or delete after confirming no environments rely on them.
- Future schema changes should build on top of this new baseline (next migration will be `0001_*`).
