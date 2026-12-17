# Data and storage

Polaris combines D1, R2, KV, Queues, and Analytics Engine. Each store has one
role; durable clinical and financial state belongs in D1 or R2, never only in a
queue message or cache.

## D1

`app/lib/database/schema.ts` is the current Drizzle schema. SQL migrations in
`drizzle/` are the deployable history. The schema is large, so documentation
describes cohesive areas rather than caching every column:

| Area | Representative records |
| --- | --- |
| Identity and access | users, sessions, accounts, patient profiles, caregiver grants, audit entries |
| Collaboration | message threads, messages, tasks, attachments, reminders |
| Clinical records | documents, upload attempts, processing jobs, insight revisions, entities, annotations, timeline and biomarkers |
| Clinical context | Patient Snapshots, lineage, LLM jobs and outputs |
| Decision support | guideline, second-opinion, Deep Search, trial, and Molecular Tumor Board jobs/reports |
| Research | campaigns, consents, exports, cohort filters, reward and payment batches |
| Billing | Stripe customers, credit balances, immutable credit transactions, checkout sessions, job payment records |
| Operations | rate limits, notifications, dead letters, Case Refresh, Clinical Review Tasks, release sets and activation |
| Clinical rework | resumable batches/items, original snapshot lineage, archive checksums, deterministic replacements, and guarded promotion state |

Read the schema declaration for names, types, defaults, indexes, and
relationships. Read the latest relevant migration when behavior depends on a
trigger, data conversion, or rollout order that the Drizzle declaration cannot
express.

## Read models without new storage

The Reports index and caregiver Queue add no tables or migrations. Reports
reads the five existing report/job families, Patient Snapshots, trial PDF
rows, and authorized patient display identity into one serializable result.
Queue reads accepted caregiver relationships, open attention events, and the
message/task/document counts needed for global sorting and metrics.

These services own no independent write workflow. Report history never copies
report bodies or creates a mutable aggregate artifact, and Queue preferences
remain browser and URL state rather than durable clinical state. The Reports
snapshot fallback can call the shared reader, which may rebuild a dirty head;
read-model aggregation is not a guarantee that every dependency is side-effect
free. See
[Report and Queue read models](report-and-queue-read-models.md).

Caregiver Manage grants include patient-confirmation provenance. Null
confirmation fields deliberately make historical Manage rows effectively View;
downgrade, revoke, and deletion clear the confirmation.

Document extraction validates clinical dates against source-body evidence in
`app/lib/documents/structured-extraction.ts`. The shared international parser
handles Unicode decimal digits, localized Gregorian months, known OCR
typography and explicit supported calendars. Source indices and clinical-day
semantics are preserved. Compact values require recognized clinical labels;
prior-report, demographic and scheduling dates remain excluded. Ambiguous
ordering, incomplete precision and unsupported calendars cause review rather
than guessed dates. Unsupported lab or timeline dates cause
`missing_clinical_dates` manual review; upload time is never substituted. See
[Clinical date handling](../reference/clinical-date-handling.md) for coverage
and limits.

Migration `0056_caregiver_manage_confirmation.sql` added
`manage_confirmed_at` and `manage_confirmed_by` as nullable columns. It did not
backfill confirmation, so deployment was privilege-preserving. Manage request,
approval, denial, reconfirmation-required, downgrade, and revocation events are
retained in the support audit history. The operational notification backfill
is idempotent and separate from schema application.

## D1 consistency rules

Every workflow must tolerate stopping between statements.

- Create durable request/job state before sending a queue message.
- Record queue acknowledgement separately from job execution state; a received
  message may confirm acknowledgement if the producer's follow-up write was
  interrupted.
- Use stable execution identities and unique indexes to collapse retries of
  the same work. Equal clinical inputs do not make separate report generations
  the same execution.
- Claim work and advance state with guarded conditional updates.
- Make terminal writes repeatable.
- Use a sweeper or bounded repair command when a persisted state can become
  stranded.
- Keep backfills bounded and resumable.

Application and operational code must not issue manual `BEGIN`/`COMMIT` or call
D1 `batch()`. `pnpm d1:writes:check` enforces the repository rule. Credit
mutations use the trigger-based ledger mode introduced by migration; callers
insert the validated ledger event rather than updating the wallet separately.

Case Refresh reservations use migration
`0071_global_admission_capacity.sql`'s Worker/state/lease index. Atomic
reservation statements sum unexpired active leases across every release set;
the release-set column remains provenance, not a capacity partition.

## R2

The `R2` binding stores binary uploads and large generated artifacts, including
source documents, extracted text/Markdown, generated report PDFs, selected
report payloads, export bundles, and avatars. D1 stores the object key,
metadata, state, and provenance needed to authorize and find an object.

Document insight rows still support legacy inline text when an older row has
not been backfilled. New read paths should load metadata first and fetch the
large artifact only when required. R2 writes and D1 pointer writes are separate
operations, so writers use deterministic keys and repairable ordering.

Molecular Tumor Board source discovery can inspect many ready documents, but
it resolves only three documents concurrently. Each document may read both a
Markdown and extracted-text object, keeping concurrent R2 reads bounded while
preserving newest-first source ranking.

Removing a document from a case archives and excludes its current evidence.
Source files, extraction revisions, annotations, snapshots, and historical
reports remain retained for authorized historical access. The active document
list excludes archived sources. This action is not physical erasure; account
erasure and any graph-aware retention decision use their separate durable
deletion workflow.

PDFs are presentation derivatives of exact report artifacts. Their versioned
R2 keys preserve earlier bytes when a presentation is regenerated. Shared Noto
font objects live under `system/fonts/` in each environment's R2 bucket; they
are deployed assets, not patient records. The manifest and provisioning steps
are documented in [Report PDFs](../operations/report-pdf.md).

## KV

`APP_KV` supports small shared values where relational querying and strong
durability are unnecessary. KV is not the source of truth for job state,
patient access, billing, consent, or report provenance.

Trial matching checkpoints use deterministic R2 objects with SHA-256, size,
schema version, phase, and cursor metadata in D1. During the rollout window,
the checkpoint store may read and promote a surviving legacy KV checkpoint;
production code does not create new KV checkpoints. Missing or corrupt objects
fail closed and raise an operational alert. The cleanup Worker removes aged R2
checkpoint objects that are not referenced by D1, covering interrupted and
concurrent publications without racing active uploads.

## Queues

Queue messages carry references to durable state. Producers and consumers are
listed in [Worker topology](workers.md) and defined in `wrangler*.jsonc`.
Retries and dead-letter behavior are part of each consumer's interface.

## Analytics Engine and logs

Workers write PHI-safe counters and dimensions to the `METRICS` Analytics
Engine binding where configured. The sole analytics Worker queries those
signals and emits alerts. Logs are for operational identifiers, state,
duration, attempt counts, and safe error categories—not prompts, report bodies,
patient names, source excerpts, or raw clinical content.

## Retention and access provenance

Migrations `0078`–`0085` add recovery and ownership state. Apply them before
upgrading the app and affected Workers; retain these additive migrations during
an application rollback.

Account deletion saves an R2 manifest in the same D1 statement that deletes the
user and cascades related rows. Better Auth runs that statement before its own
credential cleanup. Restrictive audit, Clinical Rework, and proxy-owner foreign
keys reject the entire deletion; credentials, clinical rows, and objects remain
intact, and the caller receives a retention-review conflict. This does not
transfer proxies or weaken retention rules. Successful deletions leave a
source-independent manifest for immediate cleanup and scheduled retries,
including generated report PDFs, trial artifacts, attachments, and owned avatar
keys. Clinical Rework archives remain protected by their restrictive references.

New caregiver invitations live in `caregiver_email_invitations`, independently
of authentication users. Verified email ownership binds an unexpired invitation
to a pending View relationship; the usual acceptance and Manage confirmation
steps still apply. Migration `0084` retires only invitation placeholders without
credentials, sessions, accepted relationships, managed patients, or clinical
activity, retaining an inactive principal for audit references.

## Clinical evidence and snapshot publication

`patient_snapshot_heads` distinguishes the current clinical occurrence from
immutable snapshot content. Publishing uses a revision compare-and-set; a
publisher that loses the comparison rebuilds its context. Returning from state
A to B to A points back to A without changing historical snapshot contents.
The shared snapshot reader resolves this head before falling back to retained
snapshot history.

Migration `0090` makes clinical invalidation durable. Triggers on profile,
self-report, document, insight, entity, lab, timeline, condition-decision, and
care-task writes increment the patient's head revision and mark it dirty in
the same statement. Readers rebuild dirty heads; the Case Refresh scheduled
handler also processes up to 50 dirty heads per pass, rotating failed rows
behind unattempted ones. Publication clears only the exact revision read before
aggregation.

Snapshot identity uses canonical English labels and exact source/fact manifests;
localized views do not move the clinical head. Accepted-source selection occurs
before narrative limits, and omissions are explicit. Document metadata changes,
fact confirmation, source correction and archival have separate scopes. The
complete contract, empty-context behavior, ownership guards and regression map
are in [Clinical evidence and Patient Snapshots](clinical-evidence.md).

## Report generation and execution ownership

Canonical job terminal intent is persisted before owner/payment effects, and a
D1 trigger prevents a new attempt from taking that intent. Case Refresh artifact
promotion requires the current item revision, projection ownership, release and
snapshot. Migration `0091` persists planning commands and revisions so admission
cannot consume a partially initialized dependency graph; interrupted planning
resumes from the durable command. See [Case Refresh](case-refresh.md).

Migration 0099 records the activation scope on each new release event. A
future-only switch keeps the prior release eligible for a selected result on
its original snapshot. Item ownership and the snapshot head are rechecked at
publication. A later activation with historical refresh clears that retention.

Migration `0092` separates report caching from publication: each Guideline
Analysis and Second Opinion execution owns one immutable result ID. Completed
content is never overwritten by another generation or by retry stage/failure
updates. Cache eligibility includes the evidence contract, model and versions;
Second Opinion pins the snapshot’s document and insight revisions. Its Google Search evidence checkpoint belongs to that execution and snapshot. PDFs use a
versioned presentation derivative so rebuilding does not overwrite earlier bytes.
See [clinical pipeline rollout](../operations/clinical-pipeline-audit-rollout.md)
for migration, retained-history inventory, and font asset prerequisites.

## Collaboration revisions

Message threads use a database-issued mutation revision for polling. Pagination
uses `(created_at, id)` cursors, and automatic read marking includes only IDs
returned to that reader. Read-only caregivers cannot change read state.

## Professional sources and notification ownership

Migrations `0086`–`0089` extend the review remediation contracts. Legacy generation
code runs through a database scoped to the canonical job's original attempt and
trace. Owner, result and metadata mutations include that ownership predicate in
the SQL statement; a prior ownership read alone is insufficient. Canonical payment
settlement follows persisted terminal intent. Single-trial jobs terminalize against
their trial match, without requiring a batch owner. Deep Search completion requires
a completed report with content. Each poisoned recovery row is isolated and backed
off independently from dispatch recovery.

Clinical summaries are cached by snapshot, prompt version and effective language.
Regeneration creates a new immutable job identity and keeps the published summary
until replacement. Polling preserves terminal failure; an explicit retry or new
snapshot/language can create a fresh attempt. The clinical-summary owner insert
atomically creates its
canonical job and dispatch intent through the `0088` outbox trigger. Professional
report readers separate the latest execution from the last published artifact and
show the artifact's captured snapshot/guideline provenance; currentness uses the
authoritative snapshot head.

Notification history is principal-owned, not address-owned. Rendering escapes
user text and allowlists URL values in both immediate and scheduled delivery.
Task reminder identity includes task, reminder type, due occurrence and recipient.
Email-only care reminders require a provider receipt; report attachments have a
separate durable delivery processor. See the [recovery procedures](../operations/codebase-review-recovery.md)
for retry budgets, historical-data limits, account erasure and professional source
artifact auditing. Analytics has no HTTP operations surface; privileged queries
remain scheduled-only.

Support report translations use the current request's D1 binding and encryption keyring. Guideline analysis and Second Opinion have separate cache namespaces. Their fingerprints include immutable source revision, artifact identity, language pair, translation rule, prompt version and model. A hit returns the original derivative timestamp. Translation entries expire after 24 hours. The database rejects writes after source removal, including late cache upserts, and deletes the corresponding namespace and artifact ID when its report is deleted or cascaded. An expired or invalid translated report is regenerated. Unreadable encrypted envelopes and missing keys surface a cache error. The next request initializes its own cache, so correcting the keyring permits recovery without restarting the Worker. Keep older decrypt keys during rotation.

Trial discovery caches public registry pages for 15 minutes under a hash of the full registry URL. It validates each hit and refetches on a miss, expiry, malformed payload or read error. A failed write still returns the fetched page. Trial assessment caches validated candidate findings for six hours. Its key includes the assessment scope, model, context, trial identifier, title, eligibility criteria and registry version. Invalid evidence references or an unreadable entry trigger reassessment of that candidate. A write failure still returns the validated assessment.

Both use the disposable encrypted LLM cache. Each caller owns its namespace, fingerprint, validation and expiry policy. Trial job recovery instead uses the durable checkpoint store described above. The D1 record identifies the R2 object and its integrity metadata across retries.


### Erasing report presentations

Apply migration 0105 with the corresponding PDF, cleanup and translation workers.
Pause PDF publication during cutover and drain old workers first. Every generated
presentation registers its owner before upload. Account deletion captures the
keys in the durable manifest and delays cleanup until 30 minutes after the last
upload intent to outlast in-flight queue writes. A bounded sweep inventories
the account’s exact reports prefix on each cleanup pass for older versions.
Do not reuse deleted account IDs. Previously completed erasures and old,
noncanonical storage layouts require separate operator reconciliation.
