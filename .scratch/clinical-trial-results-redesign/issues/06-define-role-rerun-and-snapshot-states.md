# Define role, rerun, and Patient Snapshot state behavior

Type: grilling
Status: resolved
Blocked by: 03

## Question

Which actions may patients, caregivers, and support staff take while seeing the
same ranked evidence; how should Waiting, Running, Retrying, Needs attention,
stale-snapshot, empty, partial, and completed states preserve the last valid
result and transition atomically to a new Trial Candidate Assessment?

## Answer

Patient and authorized managed-patient users retain rerun actions; support is
view-only unless its existing capability allows mutation. The UI exposes only
Waiting, Running, Retrying, Complete, and Needs attention. Each matching job
now stages an immutable result set, readers remain on the latest completed set,
and publication switches atomically only after successful completion. Empty and
terminal states fail closed without fabricated progress.
