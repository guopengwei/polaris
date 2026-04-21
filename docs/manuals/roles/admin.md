# Admin Manual

This manual is for administrators using the `/admin` console.

## Primary Responsibilities

Admins oversee:

- user management
- patient and caregiver management
- access corrections
- cache and operational maintenance
- audit review
- marketplace/export/payout workflows

## Main Admin Areas

- dashboard
- patients
- caregivers
- users
- cache
- audit log
- campaign/export/payout controls exposed through the dashboard and admin APIs

## Safe Operating Order

When investigating an issue:

1. identify the affected user, patient, or caregiver
2. inspect current state before editing anything
3. prefer targeted changes over broad cleanup actions
4. confirm auditability after the change

## Patient And Caregiver Management

Use the admin patient and caregiver pages to:

- create or edit records
- manage patient/caregiver connections
- update support connections
- inspect professional membership or proxy relationships

Be careful with permission or relationship edits because they affect workspace
visibility and downstream audit trails.

## User Management

The users area is the place to:

- inspect user status
- adjust credits
- review activation or account issues

Credit changes should be treated as financial operations, not casual support
actions.

## Cache Operations

The admin cache area is intended for LLM cache inspection and cleanup. Use it
when:

- stale cached output is suspected
- cache growth needs intervention
- a model/config migration requires clearing old cache entries

Do not purge broadly without understanding the performance and cost impact.

## Audit Review

Use audit views to answer:

- who changed access
- who viewed or updated sensitive workspace content
- what operational actions occurred during a dispute or incident

## Campaign, Export, And Payout Operations

From the admin dashboard and related admin APIs you can:

- update campaign status
- request exports
- queue payouts
- inspect recent consents and payment batches

These actions often have compliance and financial consequences. Double-check
inputs before submitting.

## Admin Safety Rules

- never bypass consent or export requirements
- do not replay paid workflows without checking billing state
- preserve auditability
- prefer admin UI/service flows to direct database edits
- escalate if a change would have broad patient-access impact
