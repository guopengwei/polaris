# Caregiver Manage and professional-workflow rollout

This runbook activates confirmed caregiver Manage capabilities and granted-
patient professional workflows without expanding legacy access implicitly.

## Current production state

The 2026-08-30 production release completed the safe deployment portion:

- migration `0056_caregiver_manage_confirmation.sql` is applied and no D1
  migrations are pending;
- all 18 production Workers are deployed;
- the report-only legacy reconfirmation inventory returned 0 relationships and
  performed no writes;
- `CAREGIVER_MANAGE_CAPABILITIES_V1` remains `false`; and
- `PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS` remains `false`.

Therefore production still resolves ordinary caregiver Manage relationships
as View, even if their confirmation provenance is present. No notification
backfill or production flag activation occurred. The remaining work is staging
persona/accessibility acceptance followed by explicit, monitored production
flag activation. See the dated
[production deployment record](../validation/production-ux-remediation-deployment-2026-08-30.md).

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

## Full deployment and activation order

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
9. Repeat every not-yet-completed step in production in the same order. Never
   enable either production flag before the production inventory, notification
   result, and persona acceptance are reviewed.

For the current release, schema application, code deployment, and the
production report-only inventory are already complete. Do not rerun the full
deployment merely to activate a flag. Review the immutable deployed version,
change one checked-in production flag at a time, deploy the main app, and run
the acceptance and monitoring checks after each activation.

## Acceptance checks

- View and legacy-unconfirmed Manage caregivers can read but cannot mutate
  documents, messages, tasks, clinical corrections, or paid workflows.
- Pending caregivers see the awaiting-confirmation state.
- View, pending Manage, confirmed Manage, and Professional workspaces show the
  corresponding persistent Effective Access badge.
- Patient confirmation records provenance and writes an audit event; Manage
  becomes effective when its release flag is enabled.
- Downgrade, revoke, and deletion clear confirmation.
- Confirmed Manage caregivers can perform permitted collaboration actions.
- Verified family doctors and oncologists can open Professional Tools and are
  the billing owner for work they initiate.
- Proxy owners retain managed-patient capabilities without messaging or
  research consent, and the proxy banner states that boundary.
- Queue remains the caregiver mobile home; its global counts, server sort, URL
  state, and Notification settings handoff work for the seeded caregiver.
- Aggregate Reports excludes unauthorized patients and keeps every result link
  under its selected patient workspace.
- Canonical task, message, billing, notification, and settings redirects retain
  their query strings.

The authenticated Playwright cases can exercise patient Reports, caregiver
Queue, and Admin Operations at all four configured widths. Provide the
`PLAYWRIGHT_*_EMAIL` and `PLAYWRIGHT_*_PASSWORD` pairs described in
[Testing and quality](../development/testing-and-quality.md); do not place
those credentials in tracked files.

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
