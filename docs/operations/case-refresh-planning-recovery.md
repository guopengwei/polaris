# Case Refresh planning recovery

Migration `0091_case_refresh_planning.sql` separates persisted requests from
published initialization. Apply migrations before deploying the matching app
and Case Refresh Worker. This procedure does not modify historical reports.

New requests carry their original family closure, billing intent and language.
The one-minute reconciler resumes incomplete plans. Operators can identify
remaining work with this read-only inventory:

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
ORDER BY r.updated_at, r.id;
```

For `durable_command_available`, a request retry or the next reconciler pass
recreates missing writes. `last_dispatch_error = 'planning_resume_failed'`
indicates the reconciler could not resume that row; it continues to other
patients. Diagnose the failure through the normal Worker logs before retrying.

For `original_command_missing`, no durable source reveals the missing part of
the pre-upgrade request. The migration accepts an old `refresh_planned` final
event as completion evidence; it does not infer requested families from a
partial set. Identify the original intent from the initiating workflow or obtain
an explicit new family selection. Use the authorized `requestCaseRefresh`
interface with that selection and the original request's patient, snapshot,
release and idempotency key. Existing persisted families and their original
billing ownership are retained. The new closure and all dependencies become
durable before admission is enabled.

Do not clear the blocker, set `initialized_revision` manually, or invent a
complete bundle to make the row pass the gate. Unknown pre-upgrade requests
remain visible as `planning_command_missing` until their intent is supplied.

After recovery, rerun the inventory. A recovered row has matching revisions,
exactly one item per requested family, the dependency closure, and payment
links before queue admission. Repeating any accepted request key remains
idempotent after the refresh finishes.
