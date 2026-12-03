# October 14 recovery procedures

These procedures accompany the fixes for the October 14 codebase review.
The [release record](../validation/codebase-review-production-release-2026-10-14.md)
documents their staging and production deployment, verification and remaining
validation limits. For another environment, apply migrations `0086` through `0089`, in
order, before deploying the app and affected Workers. Keep the migrations on
application rollback. No environment variables or new bindings are required.
The notifications and payments consumers now explicitly configure four broker
retries (five deliveries); the durable row controls the total provider-attempt
budget across redispatches.

Use the normal [deployment procedure](deployment.md). Validate on staging first:
patient switching during uploads, confirmed Manage uploads, professional report
replacement/polling, language-specific summaries, v5 evidence review, notification
receipts, and recovery after interrupted execution. Existing wrong-patient uploads
must be investigated using request/audit evidence; do not move medical documents
based on filenames or timestamps alone.

## Impossible Deep Search completion intent

The older consumer could record completed intent while its report was still
queued or processing without a result. Ordinary retries must not clear terminal
intent. Migration `0089` adds a narrowly validated, auditable repair command that
converts only this exact inconsistency to failure. It preserves the original
intent, attempt, trace, and operator reason in `llm_terminal_repairs`; the normal
terminalizer then fails the owner and settles/refunds its payment. It does not
reopen a terminal job or start another provider call.

Inventory at most 100 candidates, first on staging:

```bash
node scripts/jobs/repair-deep-search-terminal-intent.mjs --remote --env staging --limit=100
```

After reviewing the specific canonical job, owner and payment, apply one repair:

```bash
node scripts/jobs/repair-deep-search-terminal-intent.mjs --remote --env staging \
  --write --job-id=<reviewed-job-id> --reason="<incident-reference-and-reason>"
```

Omit `--env staging` only when deliberately targeting production. A repeated
command is idempotent; a changed attempt, completed report, or mismatched intent
is rejected by D1. Verify the saved audit row, failed canonical/owner status,
settled payment, and absence of repeated reconciliation errors after the owning
Worker's scheduled sweep. Submit a new user-authorized request if still needed.

## Case Refresh and canonical recovery

The minute reconciler resumes `admitted` items whose admission lease has expired
or disappeared. It preserves the retry generation and reuses an already-created
canonical job, including interruption before item linkage. Losing schedulers do
not release the winner's reservation. Terminal projection reconciliation updates
only the currently selected item/revision and preserves prior artifact pointers.
Snapshot drift reads `patient_snapshot_heads`, including A → B → A reuse and
snapshot changes while work is running.

Inventory remaining drift using opaque IDs, item/retry generation, reservation
expiry, canonical linkage, projection revision, and snapshot head. Let the
reconciler run before using the fresh-session Admin Operations resolution flow.
Do not manually reset terminal jobs or release active reservations. A poisoned
canonical terminal row records `terminal_reconciliation_failed` and a bounded
backoff; pending dispatch and unrelated execution recovery continue. Investigate
that row and its owner contract instead of clearing terminal intent.

## Notifications and payments

Care reminders expose email only. A reminder is sent only after its durable email
outbox has a provider message receipt. The notifications cron reconciles a saved
receipt after interruption. Historical SMS/push schedules are disabled rather
than reporting fictitious delivery. Old `sent` history without a receipt is not
proof of delivery and must not be bulk replayed.

Report attachments belong to the attachment-aware processor. Its 15-minute
recovery scan reconstructs due pending rows and expired leases from durable
payloads, preserving the recipient, language and PDF reference. Generic template
processing excludes these rows. Five provider attempts exhaust the durable
budget, regardless of broker redelivery count. Malformed legacy payloads become
`failed` with `invalid_report_email_payload`; inspect source authorization and
request a fresh send through the normal UI rather than inventing missing fields.
Previously failed attachment rows are retained for review, not blindly reopened.

Payment recovery includes pending rows with an enqueue receipt older than fifteen
minutes and expired submitting leases. Redispatch preserves the payment-batch
provider idempotency key and durable attempt count. Terminal batches remain
terminal. For an exhausted or ambiguous historical payment, inspect the provider's
idempotent result and local settlement records before any explicit resolution;
never create a replacement charge simply to make a queue drain.

Template and report emails enter `submitting` immediately before the provider
call. A saved provider receipt allows the next notification cron to publish
`sent`. An interrupted submission with no receipt stays in `submitting`.
After the in-flight send has ended, review Cloudflare Email Sending Activity
for the recipient and submission time. Attach a confirmed provider message ID
to that outbox row using its ID, `submitting` status, and lease token as guards.
The next cron records delivery. Reset the row to `pending` under the same guards
only when provider evidence confirms rejection. An inconclusive search leaves
the row in `submitting` for follow-up.

## Professional artifact erasure and audit

Migration `0087` inventories professional HIS JSON and patient-education Markdown,
including deterministic keys left by interrupted publication, before account
cascades remove their D1 references. Existing PDF inventory and the common durable
R2 deletion processor remain in force. Other families' relational result IDs are
not treated as R2 keys.

The cleanup Worker audits one page of at most 100 `pro-reports/` objects per run.
Recognized source objects older than seven days without a surviving canonical
owner or professional result reference are recorded individually in APP_KV under
`professional-artifact-audit:orphan:<object-key>`. Its continuation lives at
`professional-artifact-audit:cursor`. Unknown paths, recent objects, and live
owners are retained. The audit reports counts without logging clinical content.

After deployment, inspect the durable findings and correlate each candidate with
account-erasure records, retention constraints, D1 references and active work.
The audit deliberately does not delete historical orphans automatically. Only a
reviewed erasure inventory should be passed through the existing artifact-deletion
outbox, with per-key verification and an operations record. Preserve unresolved
findings; do not infer deletion authority merely from a missing owner row.

Migration `0086` assigns new notification history to an immutable recipient user
ID. Unowned legacy rows are not backfilled by email address because an address
cannot establish historical ownership. Account erasure deletes owned history,
legacy rows addressed to the deleted account, and third-party notification
payloads referring to that patient/requester. Changing an address preserves the
same principal's history; reusing an address does not transfer it.
