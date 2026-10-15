# Patient Needs attention

Patient Workspaces share the derived read model in
`app/lib/services/patient-actions.server.ts`. `getPatientActions` returns root
issues, counts, capabilities and a polling signature. `getPatientActionDetails`
returns current evidence, affected families, revision and fingerprint.
`resolvePatientAction` accepts a typed decision, expected revision, source
fingerprint and patient-scoped idempotency key. `retryPatientAction` owns free
replacement recovery. Existing run-all callers keep their compatibility shape;
new presentation also receives explicit Case Refresh item states.

Patients, proxy owners, confirmed managing caregivers and administrators can
resolve patient-scoped evidence reviews and recover failed work through
`review.resolve` and `analysis.recover`. View caregivers, pending Manage,
revoked relationships and cross-patient actors cannot mutate. Infrastructure
administration, account access grants, patient-only research consent and wallet
ownership retain their owning policies.

`patient-action-registry.ts` maps review kinds, document reasons and dependency
blockers to handlers. Source corrections belong to their owning records, not an
independent issue-status table. Document decisions persist structured facts
without requiring a provider; omitted lab and timeline sections preserve
existing facts. Missing extraction records can receive a manual insight. Ready
or archived records settle their linked document tasks. Excluded work remains
visibly excluded and historical reports remain readable.

Migration 0072 adds immutable resolution commands, append-only phase receipts,
condition decisions and precise review references. Migration 0073 adds reviewer
authority to trial evidence and criterion reviews. Migration 0074 adds safe
provider diagnostic fields and retry hints. Migration 0075 adds an atomic
document resolution marker and nullable lab reviewer authority. Command
insertion guards the source revision and snapshot and deduplicates
patient-scoped keys. Conflicting key reuse returns 409. Phases apply evidence, rebuild and verify the snapshot,
resume work, and close the owning task. A durable accepted command can display
saved/pending while the minute Case Refresh reconciler repairs interrupted
application. Drafts do not close tasks or authorize execution.

Review submissions contain transport failures within the panel and preserve
entries and the idempotency key when a response is interrupted. Retrying the
same decision retrieves the accepted command rather than duplicating it.
Successful confirmations close the panel and announce the saved state; drafts
remain open.

Guideline selection reviews are the fallback for uncertain model recommendations.
Clear matches are selected by the [Case Refresh policy](case-refresh.md#automatic-guideline-selection)
and do not require a patient choice. A later decisive result can settle an
existing selection-only review without recording a human confirmation.

Condition decisions record record-based or personal-knowledge provenance,
actor, authority and supersession lineage. The selection participates in
snapshot metadata and hashing and becomes a governed trial-evidence source.
Patient and caregiver confirmation never becomes clinician verification.
Criterion rejection and correction keep append-only source and prior-event
references. Enrollment Verification remains the responsibility of the trial
site and qualified care team.

Unchanged inputs wake eligible existing items. Changed inputs create a linked,
zero-credit successor for affected already-authorized standard families.
Affected unstarted items are superseded and reservations settle through the
payment service. Original jobs, reports and payments are retained. Independently
failed siblings are not restarted by a condition decision.

Free replacement limits are enforced by a guarded D1 command insert: five
minutes between replacements of the same issue, three per issue per rolling
24 hours, and ten per patient per rolling 24 hours shared by caregivers.
Longer provider retry hints take precedence. Duplicate accepted commands reuse
the same generation and allowance. Throttles return 429, Retry-After and the
next permitted time. Worker attempt limits still apply. New analyses and
expanded scope continue through the existing pricing workflow.

The Needs attention page is available under patient, support-patient and
managed-patient workspaces. Shared workspace banners link from Home, Explore,
Documents and Reports. The caregiver Queue includes action counts. Selecting an
issue adds an `attention` query parameter to the originating URL; the shared
panel preserves patient and navigation context, traps keyboard focus and
restores it on close. Mobile uses the full viewport. Copy covers all sixteen
locales. Optional explanation and filling assistance uses Assistant limits and
usage counters, displays uncertainty and never submits or populates a decision
without the user's action. Provider failure leaves the manual form usable.

Document status polling revalidates workspace loaders when status counts
change. This refreshes the sidebar and attention read model after extraction
creates an issue, including when the workspace initially had zero issues.
Unchanged status counts do not trigger additional loader requests.

Safe provider diagnostics include HTTP status, error code, timeout stage,
model, request ID and retry hint. They exclude request/response bodies and
clinical payloads. Infrastructure configuration failures remain operational
work; patient recovery permissions use the workspace capabilities and server
limits above. A passing synthetic probe establishes current availability and
does not identify a historical failure cause. The two reported trial/genomics
failures were left untouched at the user's request; see the release record below.

PDF recovery uses the existing report owners and PDF queue adapter; it shares
the command journal and patient retry allowance. The existing scheduled PDF
repair remains available. No analysis or PDF recovery creates a new charge.

A later confirmed diagnosis appends a successor decision and supersedes
affected pending successor work. Atomic job claims reject superseded items.
Already claimed work and historical artifacts remain intact.

Ready documents can receive later corrections. Each journal decision creates a
new manual insight and job with supersession lineage; failed extraction jobs,
earlier text artifacts and historical reports remain intact. Confirmed facts
with unknown dates remain visible as undated evidence. Polling retains form
entries and requires acknowledgement of changed source evidence before applying
a decision. Save for later retains entries even when the source has changed.
An unchanged confirmed condition keeps its snapshot and creates no execution.

The extracted-Markdown edit path also allocates a separate source job and text
artifacts. A failed or incomplete extraction leaves the correction in manual
review and excludes its evidence; it does not publish readiness or continue
using a condition selection from the superseded source. Metadata-only document
date changes preserve individual lab and timeline dates. Source removal archives
the record while keeping historical references. See
[Clinical evidence and Patient Snapshots](clinical-evidence.md) for these
publication boundaries and durable snapshot recovery.

Historical Deep Search regeneration retains the existing query and round count,
uses current records and links the zero-credit replacement to the immutable
command. Case Refresh has the existing Deep Search queue producer for durable
replay. Free failure recovery against a changed snapshot similarly creates only
the affected already-authorized families. Linked replacements inherit the
original issue's shared cooldown and daily allowance. Original failed work and
unrelated failed reports remain historical records.

Document readiness and its command marker change in one guarded owner-record
update. Reconciliation can distinguish its own applied correction from a newer
source revision. Archived or superseded sources settle the command without
reviving the document. Unchanged confirmations avoid another snapshot and
execution. Historical-only decisions leave independently authorized current
work intact.

Trial evidence and criterion decision identifiers participate in reassessment
request keys. Patient-workspace review authority can request that reassessment;
activation of the trial assessment engine remains an operational setting.

Individual criterion review sends an explicit criterion scope while existing
bulk confirmation retains its compatible default. A first correction derives
its source from the assessment rather than asking for a nonexistent prior
review. Later corrections must match existing review lineage. Unselected
criteria retain their prior confirmation state.

The [2026-10-08 production release record](../validation/patient-needs-attention-production-release-2026-10-08.md)
contains deployed versions, migration results and verification evidence. The
reported trial and genomics failures were retained at the user's request;
repairing their parent's projection did not retry the failed executions.

Document attention cards identify the source record and explain the stored
review reason in the workspace language. Missing clinical dates are presented
as “Confirm clinical dates,” with the date field at the top of the guided
review panel. This flow accepts a date-only decision and an explicit confirmation
that the date applies to all undated results and events in this record. It does
not request diagnoses, treatments, medications, extracted-text edits or a reason.
An accepted decision claims the document revision and queues free reprocessing;
it does not mark empty clinical facts as reviewed or immediately make the record
ready. Only that recovery job can use the accepted date as a manual fallback;
source-supported row dates retain their own dates. If the date is unknown or
does not apply to every undated observation, save for later rather than guess.
Other document review reasons retain the full-record form and required reason.
Empty affected-analysis sections
are omitted. Stored raw provider diagnostics are not rendered as patient copy.
