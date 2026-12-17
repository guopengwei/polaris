# Audit legacy task completion conflicts

Completion and the caregiver board lane are now updated together by new writes. A legacy task can still have conflicting recorded values from earlier independent writers. Do not bulk-correct these rows by preferring either value; the data alone does not establish whether the task was completed.

Start with this read-only, aggregate audit in the approved operational environment. It applies only to active tasks and returns no patient details:

```sql
SELECT completed, "column", COUNT(*) AS task_count
FROM todo
WHERE deleted_at IS NULL AND (completed = 1) <> ("column" = 'done')
GROUP BY completed, "column";
```

A conflict is visible on the task board and patient task page. It is not counted as pending or eligible for automatic reminders while disputed. Authorized users should confirm the task status or explicitly move it to the correct board lane, which records the two values together. Re-run the audit after reconciliation. Do not deploy a data migration or a database constraint that overwrites historical conflicts without review.
