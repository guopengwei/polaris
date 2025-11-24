# Migration Reconciliation Guide

## Overview

This guide addresses the migration consolidation performed in the support workspace implementation. Eight previous migrations (0000-0007) were consolidated into two clean migrations (0000_peaceful_kat_farrell.sql and 0001_fast_amazoness.sql).

## Migration History

### Previous State (Deleted)
- `drizzle/0000_outgoing_azazel.sql` - Initial schema
- `drizzle/0001_moaning_preak.sql` - Early updates
- `drizzle/0002_thick_apocalypse.sql` - Additional changes
- `drizzle/0003_guideline_queue.sql` - Guideline queue
- `drizzle/0004_add_result_to_document_jobs.sql` - Document jobs
- `drizzle/0005_trial_matching_jobs.sql` - Trial matching
- `drizzle/0006_external_api_rate_limits.sql` - API rate limits
- `drizzle/0007_qualitative_biomarkers.sql` - Biomarkers
- `drizzle/meta/0002_snapshot.json` - Old snapshot (7,319 lines)

### Current State (New)
- `drizzle/0000_peaceful_kat_farrell.sql` - Complete base schema
- `drizzle/0001_fast_amazoness.sql` - Support workspace additions
- `drizzle/meta/0000_snapshot.json` - Updated snapshot
- `drizzle/meta/0001_snapshot.json` - Support workspace snapshot

## Risk Assessment

### ⚠️ Critical Risk: Database State Mismatch

If your production database has already applied the old migrations (0000-0007), it will **not** automatically reconcile with the new consolidated migrations (0000-0001).

**Symptoms:**
- Migration errors during deployment
- "Migration already applied" errors
- Schema mismatch errors
- Drizzle meta journal out of sync

## Deployment Strategy

### Strategy 1: Fresh Installation (Recommended for Dev/Staging)

If this is a **new environment** or you can afford to reset the database:

```bash
# 1. Backup existing data (if any)
wrangler d1 export polaris-db --output backup.sql

# 2. Drop all tables
wrangler d1 execute polaris-db --command "DROP TABLE IF EXISTS _drizzle_migrations;"
# ... repeat for all tables

# 3. Apply new migrations
pnpm db:apply

# 4. Seed baseline data
pnpm db:seed
```

### Strategy 2: Production Migration (Zero Downtime)

If your production database has existing data and applied old migrations:

#### Step 1: Verify Current State

```bash
# Check which migrations are applied
wrangler d1 execute polaris-db --command "SELECT * FROM _drizzle_migrations;"
```

#### Step 2: Manual Reconciliation

Since Drizzle tracks migrations by hash, you need to:

1. **Update meta journal manually:**

```sql
-- Clear old migration records
DELETE FROM _drizzle_migrations;

-- Insert new migration records to match consolidated state
INSERT INTO _drizzle_migrations (hash, created_at) VALUES
  (1234567890, 1700000000000),  -- Hash from 0000_peaceful_kat_farrell.sql
  (1234567891, 1700000001000);  -- Hash from 0001_fast_amazoness.sql
```

2. **Verify schema alignment:**

The new migrations should produce the **exact same schema** as the old migrations plus new tables. Verify:

```bash
# Export current schema
wrangler d1 execute polaris-db --command ".schema" > current_schema.sql

# Compare with expected schema from migrations
diff current_schema.sql drizzle/0000_peaceful_kat_farrell.sql
```

3. **Apply only new tables:**

If schema is aligned, only apply the new tables from `0001_fast_amazoness.sql`:

```sql
-- patient_attention_events
CREATE TABLE IF NOT EXISTS `patient_attention_events` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `caregiver_id` text,
  `reason` text NOT NULL,
  `severity` text DEFAULT 'medium' NOT NULL,
  `status` text DEFAULT 'open' NOT NULL,
  `metadata` text,
  `detected_at` integer NOT NULL,
  `cleared_at` integer,
  `expires_at` integer,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON DELETE cascade,
  FOREIGN KEY (`caregiver_id`) REFERENCES `user`(`id`) ON DELETE set null
);

-- support_audit_entries
CREATE TABLE IF NOT EXISTS `support_audit_entries` (
  `id` text PRIMARY KEY NOT NULL,
  `actor_id` text NOT NULL,
  `patient_id` text NOT NULL,
  `resource_type` text NOT NULL,
  `resource_id` text,
  `action` text NOT NULL,
  `metadata` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON DELETE cascade,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON DELETE cascade
);

-- caregiver_role_events
CREATE TABLE IF NOT EXISTS `caregiver_role_events` (
  `id` text PRIMARY KEY NOT NULL,
  `relationship_id` text NOT NULL,
  `actor_id` text NOT NULL,
  `event_type` text NOT NULL,
  `payload` text,
  `created_at` integer NOT NULL,
  FOREIGN KEY (`relationship_id`) REFERENCES `patient_caregivers`(`id`) ON DELETE cascade,
  FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON DELETE cascade
);

-- document_attachments
CREATE TABLE IF NOT EXISTS `document_attachments` (
  -- ... (see drizzle/0001_fast_amazoness.sql for full schema)
);

-- task_attachments
CREATE TABLE IF NOT EXISTS `task_attachments` (
  -- ... (see drizzle/0001_fast_amazoness.sql for full schema)
);

-- task_activity_log
CREATE TABLE IF NOT EXISTS `task_activity_log` (
  -- ... (see drizzle/0001_fast_amazoness.sql for full schema)
);
```

4. **Add new columns to existing tables:**

```sql
-- Add new columns to patient_caregivers
ALTER TABLE patient_caregivers ADD COLUMN role text DEFAULT 'view' NOT NULL;
ALTER TABLE patient_caregivers ADD COLUMN feature_flags text;
ALTER TABLE patient_caregivers ADD COLUMN invitation_expires_at integer;
ALTER TABLE patient_caregivers ADD COLUMN last_accessed_at integer;

-- Add new columns to todo
ALTER TABLE todo ADD COLUMN column text DEFAULT 'todo' NOT NULL;
ALTER TABLE todo ADD COLUMN position integer DEFAULT 0 NOT NULL;
ALTER TABLE todo ADD COLUMN assignee_id text REFERENCES user(id) ON DELETE set null;
```

5. **Create new indexes:**

```sql
-- patient_caregivers indexes
CREATE INDEX IF NOT EXISTS patient_caregivers_role_idx ON patient_caregivers(role);
CREATE INDEX IF NOT EXISTS patient_caregivers_invite_exp_idx ON patient_caregivers(invitation_expires_at);

-- patient_attention_events indexes
CREATE INDEX IF NOT EXISTS patient_attention_patient_status_idx ON patient_attention_events(patient_id, status);
CREATE INDEX IF NOT EXISTS patient_attention_reason_idx ON patient_attention_events(reason);
CREATE INDEX IF NOT EXISTS patient_attention_severity_idx ON patient_attention_events(severity);
CREATE INDEX IF NOT EXISTS patient_attention_updated_idx ON patient_attention_events(updated_at);

-- support_audit_entries indexes
CREATE INDEX IF NOT EXISTS support_audit_patient_idx ON support_audit_entries(patient_id);
CREATE INDEX IF NOT EXISTS support_audit_actor_idx ON support_audit_entries(actor_id);
CREATE INDEX IF NOT EXISTS support_audit_resource_idx ON support_audit_entries(resource_type, resource_id);

-- caregiver_role_events indexes
CREATE INDEX IF NOT EXISTS caregiver_role_events_relationship_idx ON caregiver_role_events(relationship_id);
CREATE INDEX IF NOT EXISTS caregiver_role_events_actor_idx ON caregiver_role_events(actor_id);
CREATE INDEX IF NOT EXISTS caregiver_role_events_type_idx ON caregiver_role_events(event_type);

-- todo indexes
CREATE INDEX IF NOT EXISTS todo_column_idx ON todo(column);

-- document_attachments indexes
-- ... (see drizzle/0001_fast_amazoness.sql)

-- task_attachments indexes
-- ... (see drizzle/0001_fast_amazoness.sql)

-- task_activity_log indexes
-- ... (see drizzle/0001_fast_amazoness.sql)
```

#### Step 3: Data Migration

**Migrate `accessLevel` to `role`:**

```sql
-- Sync role with accessLevel for existing records
UPDATE patient_caregivers
SET role = CASE
  WHEN access_level = 'edit' THEN 'manage'
  ELSE 'view'
END
WHERE role = 'view' AND access_level != 'view';
```

**Set invitation expiry for pending invitations:**

```sql
-- Set expiry 14 days from invitation date for pending invitations
UPDATE patient_caregivers
SET invitation_expires_at = datetime(invited_at, '+14 days')
WHERE status = 'pending'
  AND invitation_expires_at IS NULL;
```

#### Step 4: Validation

After migration, validate:

1. **Schema integrity:**
```bash
wrangler d1 execute polaris-db --command ".schema" | grep -E "(CREATE TABLE|CREATE INDEX)"
```

2. **Data integrity:**
```sql
-- Check no null values in new required columns
SELECT COUNT(*) FROM patient_caregivers WHERE role IS NULL;
SELECT COUNT(*) FROM todo WHERE column IS NULL;

-- Check invitation expiry is set for pending invitations
SELECT COUNT(*) FROM patient_caregivers
WHERE status = 'pending' AND invitation_expires_at IS NULL;
```

3. **Application startup:**
```bash
pnpm dev
# Check logs for migration errors
```

## Rollback Plan

If migration fails:

### Rollback Step 1: Restore from Backup

```bash
# Restore from pre-migration backup
wrangler d1 execute polaris-db --file backup.sql
```

### Rollback Step 2: Revert Code

```bash
# Checkout previous commit before migration consolidation
git revert <commit-hash>
git push
```

### Rollback Step 3: Redeploy Previous Version

```bash
pnpm deploy:all:production
```

## Testing Checklist

Before deploying to production:

- [ ] Test migration on local D1 database
- [ ] Test migration on staging environment
- [ ] Verify all tables exist
- [ ] Verify all indexes exist
- [ ] Verify data integrity (no null values in NOT NULL columns)
- [ ] Run application test suite: `pnpm test`
- [ ] Manually test support workspace features
- [ ] Verify caregiver permissions work correctly
- [ ] Verify audit logging works
- [ ] Test queue filtering and pagination
- [ ] Load test with realistic data volume

## Support

If you encounter issues during migration:

1. **Check Drizzle logs:**
   - Look for `_drizzle_migrations` table state
   - Check for constraint violations

2. **Database state inspection:**
   ```bash
   wrangler d1 execute polaris-db --command "SELECT name FROM sqlite_master WHERE type='table';"
   ```

3. **Schema comparison:**
   - Compare production schema with expected schema
   - Look for missing tables or columns

4. **Contact team:**
   - Document exact error messages
   - Share database logs
   - Provide `_drizzle_migrations` table contents

## Post-Migration Tasks

After successful migration:

- [ ] Monitor error logs for 24 hours
- [ ] Check audit log entries are being created
- [ ] Verify cleanup worker is running (cron job)
- [ ] Monitor performance metrics (query times)
- [ ] Document any issues encountered
- [ ] Update runbooks with lessons learned

## Additional Notes

### Why Migration Consolidation?

1. **Cleaner history**: 2 migrations instead of 8
2. **Faster onboarding**: New developers apply fewer migrations
3. **Easier maintenance**: Simpler to reason about schema
4. **Reduced complexity**: Fewer migration files to manage

### Long-term Strategy

- **Never consolidate production migrations**: This is a one-time cleanup
- **Always use incremental migrations**: Future changes should be additive
- **Test migrations rigorously**: Always test on staging before production
- **Document breaking changes**: Keep detailed migration notes

---

**Last updated:** 2025-11-23
**Applies to:** Support Workspace Migration (Phase 8)
