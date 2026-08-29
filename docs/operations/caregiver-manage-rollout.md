# Caregiver Manage and professional-workflow rollout

This runbook activates confirmed caregiver Manage capabilities and granted-
patient professional workflows without expanding legacy access implicitly.

## Invariants

- `role = "manage"` is only effective when `manage_confirmed_at` is present and
  `manage_confirmed_by` is the patient.
- Legacy Manage rows with no confirmation remain effectively View.
- Administrators can downgrade or revoke immediately. An administrator upgrade
  remains pending until the patient confirms it.
- Caregiver-triggered work charges the caregiver. Professional reports require
  verified family-doctor or oncologist membership.
- Research consent remains patient-only, and proxy workspaces do not gain
  messaging.

## Deployment order

1. Apply D1 migration `0056_caregiver_manage_confirmation.sql` in staging.
2. Deploy the application with both release flags disabled.
3. Run a report-only reconfirmation inventory:

   ```bash
   pnpm caregiver:manage-reconfirmation -- --remote --env staging --limit=100
   ```

4. Review counts and PHI-safe output. Re-run with `--write` to create one audit
   event and notification per affected relationship:

   ```bash
   pnpm caregiver:manage-reconfirmation -- --remote --env staging --write --limit=100
   ```

5. Repeat bounded batches using the returned cursor. Rerunning a completed
   batch is safe and must not duplicate events or notifications.
6. Complete persona acceptance checks for patient, View caregiver, pending
   Manage caregiver, confirmed Manage caregiver, verified clinician, proxy
   owner, and administrator.
7. Enable `CAREGIVER_MANAGE_CAPABILITIES_V1` in staging and repeat the checks.
8. Enable `PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS` in staging and verify that
   professional work is charged to the initiating clinician.
9. Repeat migration, dry run, notification backfill, and flag activation in
   production in the same order. Never enable either production flag before
   the production inventory and notification dry run are reviewed.

## Acceptance checks

- View and legacy-unconfirmed Manage caregivers can read but cannot mutate
  documents, messages, tasks, clinical corrections, or paid workflows.
- Pending caregivers see the awaiting-confirmation state.
- Patient confirmation activates Manage and writes an audit event.
- Downgrade, revoke, and deletion clear confirmation.
- Confirmed Manage caregivers can perform permitted collaboration actions.
- Verified family doctors and oncologists can open Professional Tools and are
  the billing owner for work they initiate.
- Proxy owners retain managed-patient capabilities without messaging or
  research consent.
- Canonical task, message, billing, notification, and settings redirects retain
  their query strings.

## Monitoring and rollback

The capability seam records PHI-safe `patient_workspace.capability` metrics
with capability, allow/deny result, actor mode and role, effective access,
confirmation state, professional state, and billing source. It never emits
patient or actor identifiers.

Monitor denied attempts, pending legacy confirmations, confirmations,
caregiver message/task writes, clinician charges, compatibility redirects,
upload completion, and auth verification completion. Investigate changes by
aggregate dimensions before consulting audit records.

Rollback by disabling the professional flag first and the Manage flag second.
Do not roll back the schema migration or delete confirmation/audit history.
Disabling a flag immediately returns confirmed grants to effective View while
preserving the patient's confirmation for a later controlled re-enable.
