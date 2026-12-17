# Case Refresh planning recovery

Migration `0091_case_refresh_planning.sql` separates persisted requests from
published initialization. The
[completed clinical pipeline release](../validation/clinical-pipeline-audit-production-release-2026-10-14.md)
applied it with 0090 and 0092 in staging and production. Future upgrades from
older writers must follow the [coordinated cutover](clinical-pipeline-audit-rollout.md),
because 0092 is not backward-compatible with their upserts. This procedure does
not modify historical reports.

New requests retain the family dependency closure, billing intent, actor role and
pinned output language. Missing item, payment, currentness, review and dependency
writes can be resumed from `planning_command`; a parent row alone is not evidence
that initialization completed. The one-minute Case Refresh reconciler resumes
incomplete plans in bounded batches.

Start with this aggregate-only query:

```sql
SELECT CASE WHEN planning_command IS NULL THEN 'original_command_missing'
            ELSE 'durable_command_available' END AS recovery_kind,
       COUNT(*) AS refreshes
FROM case_refreshes
WHERE planning_revision != initialized_revision
  AND status IN ('planned', 'waiting_for_review', 'queued', 'running', 'partial')
GROUP BY recovery_kind;
```

For authorized record-level diagnosis, inspect at most 25 oldest rows. These
opaque IDs are restricted operational references; do not include clinical
content or the full stored command in logs:

```sql
SELECT r.id, r.patient_id, r.snapshot_id, r.release_set_id,
       r.planning_revision, r.initialized_revision, r.reason_code,
       CASE WHEN r.planning_command IS NULL THEN 'original_command_missing'
            ELSE 'durable_command_available' END AS recovery_kind,
       COUNT(i.id) AS persisted_items
FROM case_refreshes r
LEFT JOIN case_refresh_items i ON i.refresh_id = r.id
WHERE r.planning_revision != r.initialized_revision
  AND r.status IN ('planned', 'waiting_for_review', 'queued', 'running', 'partial')
GROUP BY r.id
ORDER BY r.updated_at, r.id
LIMIT 25;
```

For `durable_command_available`, a request retry or the next reconciler pass
recreates missing writes. `last_dispatch_error = 'planning_resume_failed'`
indicates the reconciler could not resume that row; it continues to other
patients. Diagnose the failure through PHI-safe Worker diagnostics before
retrying. A cron cadence is not a promise that every plan finishes in one minute.

For `original_command_missing`, no durable source reveals the missing part of
the pre-upgrade request. The migration accepts an old `refresh_planned` final
event as completion evidence; it does not infer requested families from a
partial set. Identify the original intent from the initiating workflow or obtain
an explicit new family selection. Use the authorized `requestCaseRefresh`
interface through its initiating authorized workflow with that selection and
the original request's patient, snapshot, release and idempotency key. A different
key cannot establish the missing original intent. If the originating key or
selection is unavailable, preserve the blocker for explicit recovery. Existing
persisted families and their original billing ownership are retained. The new
closure and all dependencies become durable before admission is enabled.

Do not clear the blocker, set `initialized_revision` manually, or invent a
complete bundle to make the row pass the gate. Unknown pre-upgrade requests
remain visible as `planning_command_missing` until their intent is supplied.

After recovery, rerun the inventory. A recovered row has matching revisions,
exactly one item per requested family, the dependency closure, and payment
links before queue admission. Repeating any accepted request key remains
idempotent after the refresh finishes.

For an extension, verify coverage against every accepted request, not just the
latest subset. Existing families retain their execution and billing ownership;
the new planning revision must initialize before admission resumes. A funding
failure for added families must not cancel or refund previously admitted work.
Second Opinion recovery uses the planning request's Patient Snapshot and its manifest of document and insight revisions. Reconciliation detaches an older edge to Guideline Analysis. A pending condition review can hold Second Opinion until the tumor type is resolved. Guideline Analysis resumes when its own valid guideline selection becomes available.
