# Clinical evidence and Patient Snapshots

The current Patient Snapshot contains accepted evidence from the patient record.
Changing, excluding, or withdrawing evidence can change that snapshot without
rewriting the sources or reports used by earlier analyses. This page describes
the document-to-snapshot boundary; [clinical analysis contracts](clinical-analysis-contracts.md)
describe how analyses consume that evidence, and [Case Refresh](case-refresh.md)
describes replacement work and Analysis Currentness.

## Document changes and their scope

| Action | Current evidence | Retained history |
| --- | --- | --- |
| Edit title, type or document date | Updates document metadata and advances its revision. Changing the document date does not change individual lab or timeline dates. | Existing fact dates and their provenance remain intact. |
| Confirm missing clinical dates | A guided, scoped decision queues reprocessing. Only the matching recovery job may apply the confirmed fallback to unsupported or absent row dates. | Already source-supported row dates remain intact. |
| Correct extracted Markdown | Creates a separate manual source job and text artifacts, and excludes the document while the correction is assessed. | The previous extraction and its source artifacts remain available. |
| Confirm structured facts | Records an authorized decision against the expected source revision. Readiness is published only after its facts are applied. | Supersession and reviewer provenance identify the prior source and the decision. |
| Remove a document from the case | Archives the source and excludes it from new context and the active document list. | Source bytes, insight revisions, annotations, snapshots and report lineage remain retained. |

Ordinary date editing is not clinical fact confirmation. The detailed parsing,
source-validation and date-only confirmation rules are in
[Clinical date handling](../reference/clinical-date-handling.md).
Document removal is not physical erasure; the separate account-retention and
deletion workflow must respect protected historical references.

If correction extraction fails or produces no validated structured result,
the document remains in manual review and its evidence stays excluded. Saving
new text does not make the source ready or permit old contradictory facts to
remain current. A record-derived condition selection is usable only while its
exact source job is still the accepted ready revision. Guided decisions and
interrupted command recovery are described in [Needs attention](patient-actions.md).

## Ownership of extraction and publication

Document processing writes carry the expected document revision, latest source
job and attempt ownership. Structured-data mutations and compensating cleanup
check ownership in the SQL statement itself. Status transitions, retry/failure
handling and insight-pointer publication also reject superseded owners. A check
before an R2 or provider call alone cannot authorize a later write.

Insight text is written under a distinct attempt/revision object key before its
D1 pointer is published. If the guarded D1 statement rejects the attempt, only
that attempt's new objects are eligible for immediate cleanup. An ambiguous D1
error may mean the pointer committed, so those bytes are retained for later
reconciliation rather than removed blindly. This ordering is recoverable across
R2 and D1; it is not a cross-store transaction.

## Selecting accepted evidence

Document-derived insight and entity rows must belong to a ready document and
its latest processing job. Latest-job ordering uses queued time followed by
SQLite row order to distinguish jobs created in the same second. Lab and
timeline facts may additionally use an older source job explicitly retained by
the latest insight's metadata. Manually entered evidence follows its own
patient-scoped provenance.

Eligibility is applied in SQL before narrative selection. Historical extraction
rows therefore cannot consume a limit ahead of currently accepted sources.
The source manifest includes every eligible insight revision and retained fact
source, independently of which summaries fit in the narrative. The fact manifest
records kind, identifier, source job/document where applicable, and a content
digest. Hashing includes these manifests and condition resolution as well as
canonical context, so replacing a source revision changes identity even when
its visible prose is similar.

## Context budgets and language

The stored summary uses canonical English labels. An explicitly requested
localized view can render different text while preserving the same snapshot
identifier and clinical head. Changing the reader's language does not publish
a replacement clinical snapshot. Source text is not automatically translated
by this deterministic rendering step.

The shared summary budget is 24,000 characters. Medication-reconciliation
constraints and structured clinical sections precede document narratives;
flagged lab results are prioritized. Individual summary, self-report and
timeline text is retained until that shared budget is applied. Narrative
selection covers at most 25 documents, with explicit omission disclosure for
additional eligible summaries. Truncation keeps complete lines/rows and avoids
empty headings or a table header without data.

These rules expose incompleteness; they do not promise that every fact fits in
every prompt. Omission metadata and visible notices accompany the context.
Consumers must enforce their own completeness contract and abstain or stop
when required evidence is omitted. A source manifest is provenance, not proof
that the model saw the full source text.

## Snapshot publication and recovery

`patient_context_snapshots` stores reusable content identities;
`patient_snapshot_heads` records which occurrence is current for the patient.
Returning from evidence state A to B and later back to A can reuse A's content
identity while advancing the head revision. Selecting the newest timestamp is
not a substitute for reading the head.

Migration 0090 adds dirty state and a refresh-attempt timestamp. Triggers on
profiles, self-reports, documents, insights, entities, biomarkers, timeline
events, condition decisions and care tasks advance the head revision and set
dirty in the same statement as the clinical mutation. Publication clears dirty
only if the revision read before aggregation still matches. A competing change
forces a fresh build rather than publishing stale context.

The shared latest-snapshot reader rebuilds dirty heads before returning current
context. The Case Refresh scheduled reconciler also processes up to 50 dirty
heads per pass, oldest attempt first; it records each attempt before rebuilding
and leaves failures dirty for retry. This is separate from the document
Worker's recovery of completed document jobs whose snapshot stage is pending.
Neither a successful cron event nor a healthy HTTP endpoint alone proves that
the dirty backlog has drained; use the aggregate checks in
[Runtime operations](../operations/runtime.md).

Withdrawing the last clinical fact from an existing record publishes an explicit
empty context so earlier facts cannot remain current. A genuinely new patient
with no context or retained record history can have no snapshot. Historical
snapshots and analyses are preserved in both cases.

## Source and regression map

| Boundary | Implementation | Regression coverage |
| --- | --- | --- |
| Metadata and source exclusion | [document storage](../../app/lib/services/document-storage.server.ts) | [storage tests](../../tests/document-storage.server.test.ts) |
| Manual corrections and readiness | [document insights](../../app/lib/services/document-insights.server.ts) | [insight tests](../../tests/document-insights.server.test.ts) |
| Attempt and R2 pointer ownership | [attempt guards](../../workers/doc/attempt.ts), [insight publication](../../workers/doc/insight-publication.ts) | [attempt interleavings](../../tests/clinical-pipeline/document-attempts.test.ts) |
| Evidence selection, manifests and budgets | [eligibility](../../app/lib/services/patient-context-eligibility.ts), [context builder](../../app/lib/services/patient-context.server.ts), [formatters](../../app/lib/services/patient-context-formatters.ts) | [document/snapshot regressions](../../tests/clinical-pipeline/document-snapshot.test.ts) |
| Head publication and durable invalidation | [snapshot reader](../../app/lib/services/patient-snapshot-read.server.ts), [0090 migration](../../drizzle/0090_clinical_snapshot_invalidation.sql) | [document/snapshot regressions](../../tests/clinical-pipeline/document-snapshot.test.ts) |

Deployment evidence and retrospective review have separate scopes. The
[October 14 release record](../validation/clinical-pipeline-audit-production-release-2026-10-14.md)
establishes what was deployed and checked. The
[historical inventory procedure](../operations/clinical-pipeline-audit-rollout.md)
selects retained artifacts for review; it does not certify their clinical content.
