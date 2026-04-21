# Caregiver Support Manual

This manual is for the support-oriented caregiver role represented in code as
`caregiver_support`.

## Your Operating Model

You are working across multiple patients, not only inside one chart. Your job
starts from the caregiver overview and priority queue, then moves into a
patient-specific workspace.

Primary surfaces:

- `/dashboard/caregiver/overview`
- `/dashboard/caregiver/<patientId>/*`
- `/dashboard/proxy.<proxyPatientId>/*`

## Daily Workflow

1. Start in caregiver overview.
2. Review priority items from the queue.
3. Open the patient workspace that needs attention.
4. Triage unread messages, pending tasks, and document issues.
5. Update notes, messages, or tasks.
6. Trigger AI/report features only when the patient context is ready.

## Overview Screen Use

The overview is optimized for:

- active patient count
- unread thread volume
- priority inbox / attention signals
- upcoming tasks
- recent activity
- proxy-patient shortcuts
- credit status

Treat it as your shift dashboard.

## Patient Workspace Responsibilities

Within a patient workspace you may need to:

- review summaries and timeline
- inspect or annotate documents
- send messages
- manage tasks
- review AI reports
- request or approve access changes

## Access Levels

Support caregivers may have either:

- view-only access
- manage/edit-style access

Before changing patient data, confirm you have the correct level of access.

## Proxy Patients

Use proxy-patient workspaces when you are operating a delegated patient record
owned through caregiver workflows. Keep proxy records clearly separated from
direct patient relationships.

## AI Feature Use

For support roles, AI features are best used in this order:

1. document review and context verification
2. assistant summary and workspace review
3. guideline or second-opinion review
4. deep search or trials for targeted follow-up
5. MTB only when clinically appropriate and evidence-rich

## Operational Cautions

- do not assume queue realtime updates are perfect
- verify document processing status before escalating to AI feature issues
- avoid triggering paid workflows repeatedly when a previous run may still be
  active
- leave an audit-friendly trail through messages, tasks, and access events

## End-Of-Shift Checklist

1. Clear or acknowledge priority items.
2. Ensure urgent messages have replies.
3. Leave tasks in a clear state.
4. Confirm any escalated patient has enough context for the next caregiver.
