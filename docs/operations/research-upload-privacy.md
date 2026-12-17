# Research publication and original-upload erasure (0107)

Before switching writers, stop export intake, drain prior exporters, and inspect
historical publications for missing audit or reward records. Quarantine incomplete
rows for a controlled reconciliation, never release them or automatically pay
them. Apply migration 0107 before starting the new exporters and admission code.
The export release gate still defaults to closed. Receipts without the
patient-presented offer digest cannot authorize new releases. Patients can
withdraw existing grants regardless of campaign status or offer changes, and
review current terms before a fresh grant. A withdrawal after publication does
not reverse the resulting obligation. Signing-key rotation invalidates pending
forms; reload the campaign before retrying.

Before enabling account erasure, drain original-upload writers predating 0107.
An active or uncertain original PUT at cascade time holds the independent
account tombstone for an hour using the D1 clock, no shorter than the existing
PDF drain. This assumes abandoned PUTs settle within that window. Verify that
bound before rollout; suspend attestation if storage latency exceeds it. A
late writer observing either success or failure reopens the account sweep;
the worker inventories the exact owner prefix, checks it again after deletion,
and only finishes its own claim. A lost acknowledgement does not require the
deleted upload-attempt row for discovery.

Raw object keys are retained only while cleanup needs them for retries. In the
same D1 statement that completes a job, the receipt drops them and retains
opaque item IDs, artifact classes, counts and timestamps. The migration also
minimizes existing completed receipts. Do not log or export pending manifests.

## Notification rollout

Configure the trusted HTTPS APP_BASE_URL on both the application and mail worker.
Replayed invitation notices also resolve this origin at dispatch. Only the
authenticated caregiver inbox can present the explicit acceptance action.
Notification history is a separate summary (id, kind, status, createdAt, sentAt);
no outbox data or recipient details belong in API consumers.

Legacy queued message notices lacking an exact grant or frequency fail closed.
An immediate preference is evaluated on each message. Daily and weekly notices
coalesce by recipient, grant, conversation, and delivery slot. Digest times are
UTC (weekly: Monday); the preference has no timezone or weekday field.
A change to cadence or digest time cancels stale queued notices at claim.
