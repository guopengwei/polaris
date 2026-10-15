# Current-code audit: document processing and Patient Snapshots

Reviewed current HEAD `b65e1e14671d75128589be0ec1bf6090986da9ec` on 2026-10-14. This is a whole-current-code review, not a claim that the findings were introduced by the last commit. No product code was changed. Historical `.scratch` reviews and `docs/superpowers` delivery plans were not used as proof of current defects.

Read current `CONTEXT.md`, `docs/README.md`, `docs/architecture/data-and-storage.md`, `docs/architecture/case-refresh.md`, and `docs/reference/clinical-date-handling.md`; followed repository and Workers review guidance. The current implementation already improves source-date grounding, processing status ownership, snapshot-head compare-and-set publication, upload durability, and document artifact cleanup. The remaining defects are primarily at boundaries between these mechanisms.

## Findings

### DS01 — P1: changing document metadata rewrites source-supported clinical event and lab dates

**Location:** `app/lib/services/document-storage.server.ts:682–704`, particularly the unconditional document-wide predicates at lines 693 and 704.

**Trigger and evidence:** A ready report contains a surgery dated 2020-01-01 and a lab dated 2026-09-01, each with `entry_date/high` provenance. Calling the ordinary metadata edit with document date 2026-10-14 changes both source-supported dates to 2026-10-14 and replaces their provenance with `manual/high`. The probe reproduces this through the real service and migrated test database. This also occurs when a user confirms the existing document date and `dateProvenanceConfirmed` is true.

**Impact:** Historical treatment chronology, lab recency, trend interpretation, and downstream trial eligibility evidence change without any explicit decision about those facts. The code defines `preservedRowDateSources`, but applies that exclusion only when clearing the date; the date-setting branch updates every row.

**Solution:** Scope metadata edits to document metadata. If document-date-dependent rows must move, update only rows explicitly derived from the old document date with matching provenance; retain `entry_date`, explicitly confirmed per-row dates, and other independent source dates. Use the existing scoped date-confirmation command for missing/unsupported dates, with a preview of affected facts and recorded scope. Keep the original date and decision provenance in append-only history.

**Regression:** Set and reconfirm a report date with multiple independent event/lab dates; assert those dates and provenance remain unchanged, while eligible document-date-derived rows update.

### DS02 — P1: snapshot truncation silently removes clinical facts and can leave an empty section header

**Location:** `app/lib/services/patient-context.server.ts:529–550`; section ordering at 446–469.

**Trigger and evidence:** With 25 permitted document summaries at approximately 600 characters plus 300-character implications, a synthetic urgent potassium value of 7.5 is omitted. The resulting 23,979-character snapshot ends at `## Lab Results`; no lab row remains. The medication-reconciliation safety section is also missing. This is reproduced using the real snapshot builder.

`lastSectionEnd` is assigned immediately after a heading, rather than after the completed section. The blank-line/table branch is unreachable because line 531 skips empty lines. All source summaries are placed before labs, timeline, and the safety section, so long narrative text consumes the entire budget.

**Impact:** Reports and assessments consume an apparently current snapshot while missing material recent clinical evidence. The input hash includes the untruncated text, and document count still says 25, without a representation of omitted content. Correcting a dropped lab changes the snapshot identity even though the model still cannot see the correction.

**Solution:** Build a structured clinical snapshot first and render a bounded representation with explicit section budgets. Reserve space for safety constraints, primary disease, treatment chronology, recent critical labs, and material unknowns. Allocate remaining space to document summaries. Track completed sections correctly and record omitted counts/source references and a visible incompleteness flag; oversized clinically material evidence should trigger a controlled retrieval/compression path, not silent loss.

**Regression:** Boundary fixtures around 24k characters, multiple headings, long single sections, critical facts in late sections, and multilingual content. Assert complete rows, preserved safety constraints, explicit omissions, and inclusion of the critical fact.

### DS03 — P1: a superseded structured extraction can delete a newer job's clinical rows

**Location:** `app/lib/services/document-structured-data.server.ts:453–475`, 517–525, 612–634; rollback deletion at 788–795.

**Trigger and evidence:** Pause old job A after its latest-job check, publish and persist newer job B, then resume A. A unconditionally deletes all timeline/lab/entity rows by document ID and writes its own rows. The deterministic interleaving probe does exactly this between the latest-job check and row persistence: the final document contains only `SUPERSEDED WRONG FACT`; B's `NEWEST CORRECT FACT` is gone.

**Impact:** `completeJob`'s guarded document status does not recover B's deleted rows. Its stale cleanup can subsequently remove A's rows as well, leaving a ready document with missing structured facts. The error compensation path also deletes document-wide state and restores a captured older snapshot, so an older failing attempt can erase newer successful work.

**Solution:** Persist job/revision-scoped immutable facts, then atomically promote a document's accepted fact-revision pointer using the same ownership/revision predicate as status publication. Readers must use the accepted revision/manifest. Cleanup and compensation must only affect the calling job/attempt's staged rows. If retaining direct table mutations temporarily, guard every delete, insert, update, and restoration inside its SQL statement with the expected latest job and document revision; a prior read is not sufficient.

**Regression:** Inject job B before every destructive write and rollback boundary of A; B's facts and document state must remain intact. Also test a reclaimed attempt of the same job, partial insert failure, and interrupted promotion.

**Related current read-path weakness:** `patient-context.server.ts:777–786` admits labs/timeline rows based on document ID only, not their accepted source revision. An additional probe shows an old job's row included under a new job's source manifest. Legitimately retained rows from partial manual confirmations need explicit per-row provenance, not blanket latest-job filtering; the accepted manifest must represent that distinction.

### DS04 — P1: removing the last current fact leaves the obsolete snapshot authoritative

**Location:** `app/lib/services/patient-context.server.ts:186–192`, 459–460; `ensureLatestSnapshot` has the same early return at 261–264.

**Trigger and evidence:** Build a snapshot containing a primary diagnosis, then clear the only diagnosis and rebuild. `updatePatientContextSnapshot` returns `{updated:false,snapshotId:null}` and leaves the old head untouched. `getLatestPatientSnapshot` still returns the old diagnosis. The same no-content path is reached after deleting the last self-report, lab, or timeline entry when no other context exists.

**Impact:** Currentness and report readers continue treating withdrawn facts as the patient's current state. Snapshot-drift reconciliation sees no new head and cannot invalidate the old analyses. Merely setting the head to null would not fix the current reader, which falls back to historical snapshots at `patient-snapshot-read.server.ts:17–30`.

**Solution:** Publish an explicit empty/tombstone snapshot occurrence when a previously populated clinical context becomes empty, and mark dependent analyses stale/not applicable. Distinguish an uninitialized legacy head from an intentionally empty current state. Preserve historical content without treating it as current.

**Regression:** Create a snapshot, remove the last fact through each supported mutation, and assert a new empty head, stale prior analyses, no resurrected diagnosis, and correct A→empty→A behavior.

### DS05 — P1: deleting an analyzed document fails on protected snapshot references; unprotected deletion also destroys history

**Location:** `app/lib/services/document-storage.server.ts:794–803`; required snapshot FK at `app/lib/database/case-refresh-schema.ts:267–269`.

**Trigger and evidence:** Build a document snapshot and a completed Case Refresh referencing it, then call `deletePatientDocument`. Before deleting the document, the function hard-deletes every matching snapshot. The database rejects this with `FOREIGN KEY constraint failed` because Case Refresh intentionally uses `ON DELETE RESTRICT`. The database-backed probe verifies that exact error and that the document remains.

**Impact:** A normal document deletion becomes unusable once analyzed. For snapshots without a restrictive reference, this instead destroys immutable history (and cascades clinical-summary jobs through their snapshot FK); other stored context hashes and provenance may lose their source. The deletion preparation has already happened, while the source deletion has not.

**Solution:** Align deletion with retention and the existing archive/exclusion workflow. For retained sources, archive/exclude the document from active context, publish a replacement snapshot, keep historical snapshot/artifact provenance, and report the result explicitly. If physical erasure is required, use a separately specified graph-aware erasure workflow with deliberate retention handling; do not delete snapshots opportunistically as cache invalidation. Decide eligibility before preparing any destructive job.

**Regression:** Delete/exclude a document referenced by completed and in-progress Case Refresh, clinical summary, and historical report artifacts; verify controlled behavior, preserved history where required, active-context removal, and idempotent artifact cleanup.

### DS06 — P1: snapshots include clinical evidence that their source manifest does not identify

**Location:** `app/lib/services/patient-context.server.ts:440–445`, 753–786.

**Trigger and evidence:** Create 26 ready documents. Put a recent lab in the oldest document; give the other 25 short newer summaries. The snapshot includes `LINEAGELESS TEST`, but both `documentIds` and `sourceInsights` omit its document/job. The probe verifies this. Entity/condition aggregation similarly accepts the larger set while narrative document IDs come from the 25-summary subset.

**Cause:** `latestReadyInsightDocumentIds` is built before the 25-document slice. Labs and timeline use the larger set, while the manifest is constructed solely from the sliced summaries.

**Impact:** Analysis lineage, source review, impact reporting, and the current deletion invalidation predicate do not cover all evidence actually used. A source change or deletion can leave facts whose origins cannot be resolved from the artifact's captured manifest. Row IDs, manual confirmations, self-reports, and source revisions are also absent from this manifest.

**Solution:** Build an evidence manifest from every included fact, independent of narrative display budgets. Include actual document/insight/job and row/decision IDs with immutable revision hashes. Generate document IDs from that union and have all downstream lineage/currentness logic consume it. Explicitly preserve provenance for rows retained from an earlier extraction during partial confirmation.

**Regression:** More than 25 documents with a material fact in document 26; mixed current/retained row revisions; manual/self-reported facts; verify each fact resolves to its captured source and mutations mark every impacted analysis stale.

### DS07 — P2: raw-history query limits silently crowd out still-current sources

**Location:** `app/lib/services/patient-context.server.ts:611–617`, 627–629, then filtering at 740–765. Similar pre-filter caps exist on lab and timeline queries.

**Trigger and evidence:** Two ready source documents, with 51 retained extraction revisions of the newer one, produce a one-document snapshot. The older source with `KEY PRIOR DIAGNOSIS` is omitted although the intended 25-current-document budget has ample room. The real query scans the latest 50 insight rows, then drops superseded rows and deduplicates documents. Many smaller histories produce the same issue.

**Impact:** Reprocessing one source can remove unrelated still-valid clinical history without changing that history. Nonready document rows can similarly consume lab/timeline limits before filtering; the result can contain fewer than the advertised budgets despite available valid data.

**Solution:** Select the accepted/latest revision per document and apply ready-status/provenance eligibility in SQL before clinical relevance ordering and limiting. Apply per-type clinical budgets to eligible facts, not historical rows. Preserve explicit omissions for any intentional limit. Avoid selecting all job history into memory merely to find latest jobs.

**Regression:** Multiple revisions per document, many failed/manual-review documents, and >50 lab rows from excluded documents; unchanged current sources remain included up to the intended budget.

### DS08 — P1: legacy markdown editing publishes a successful clinical review even when re-extraction failed

**Location:** `app/lib/services/document-insights.server.ts:479–514`, followed by unconditional finalization at 418–426 / 563–577. API entry: `app/routes/api/documents.$documentId.markdown.ts:84–92`.

**Trigger and evidence:** A patient corrects text from a positive finding to “no malignancy; prior finding withdrawn.” Missing Gemini configuration or any provider failure makes `rebuildStructuredDataFromManualReview` return null. The caller persists the corrected text, retains the old summary/implications and structured clinical rows, marks the document ready, closes review tasks, and returns success. The probe verifies a ready corrected document whose current snapshot still contains `OLD POSITIVE FINDING` and the positive cancer summary. An existing test also deliberately exercises the swallowed provider-error branch.

**Impact:** The UI says the correction succeeded while subsequent analyses still use contradicted clinical facts. This path also lacks the automatic worker's `missing_clinical_dates` and `empty_structured_results` publication gates, so incomplete extraction can be published as complete.

**Solution:** Persist edited text as a draft/new source revision; do not promote it to accepted clinical evidence until structured re-extraction succeeds and passes the same completeness/date checks, or explicit fact-by-fact confirmation resolves it. Keep a durable retryable service problem on provider failure. Regenerate a coherent summary from the accepted facts rather than preserving a summary that can contradict corrected source text.

**Regression:** Provider timeout, missing key, empty output, omitted dates, and a correction retracting an existing positive result; never mark the new clinical revision ready or close its blocker until evidence is valid. Explicit draft saving may succeed but must be labeled as such.

### DS09 — P2: the legacy markdown route overwrites the original extraction revision

**Location:** `app/lib/services/document-insights.server.ts:191–193`, 314–320, 375–398.

**Trigger and evidence:** The PATCH markdown API does not pass `manualReviewId`. If an insight exists, no new job/revision is created. New source text and metadata are written back to that job's existing insight, and replaced R2 text artifacts are removed at lines 407–415. The audited correction probe confirms the original job row is mutated. The newer guided resolution route creates an immutable manual job; this compatibility route still bypasses that behavior.

**Impact:** Historical analysis lineage that points to the original job now resolves to edited evidence. Original machine output, provenance, and text are no longer reproducible from that revision. There is also no document-revision claim protecting this compatibility edit while an automatic retry publishes.

**Solution:** Route all markdown edits through the same durable revision command used by guided review. Give every accepted edit a unique immutable job/revision, preserve source artifacts and original metadata, and compare-and-set the active document revision. Old reports should resolve the evidence they originally consumed.

**Regression:** Generate analysis from extraction A, edit to B, and verify A's artifact bytes, metadata, and lineage remain unchanged while new work resolves B; race editing with automatic reprocessing.

### DS10 — P2: a caller's display language changes the global clinical snapshot head

**Location:** `app/lib/services/patient-context.server.ts:561–562`, localized rendering at 420 and hash at 482–499; unconditional publication at 333–335 / 393–394.

**Trigger and evidence:** Call `ensureLatestSnapshot` on unchanged facts with `language:"en"`, then `language:"zh"`, then English again. All calls succeed; English and Chinese produce different snapshot IDs, and the single patient head moves EN→ZH→EN. The probe verifies this. Guideline page/request paths and document ingestion pass explicit language overrides; other readers use account preference.

**Impact:** Caregivers or requests using different languages can make each other's otherwise unchanged clinical analyses stale and trigger automatic snapshot-drift replacements. Running jobs may fail promotion solely because another reader rendered the same clinical facts in another language.

**Solution:** Separate a language-neutral clinical snapshot identity/head from localized renderings. Key localized views by clinical snapshot plus effective language and rendering version. Keep language-specific analysis jobs/results separate without republishing clinical state. If language preference itself is a governed fact, record an explicit patient preference change rather than treating each caller's override as one.

**Regression:** Concurrent English/Chinese readers and jobs on unchanged clinical data share a clinical snapshot/head; derivatives differ by language; no clinical drift event or paid-work invalidation occurs.

### DS11 — P2: manual clinical mutations can permanently miss snapshot invalidation after one transient failure

**Location:** `app/lib/services/patient-dashboard/self-reports.server.ts:134–145`; equivalent catch-and-continue paths in labs, timeline, document metadata (`document-storage.server.ts:748–759`), and manual review (`document-insights.server.ts:658–667`).

**Trigger and evidence:** The authoritative clinical write succeeds, then snapshot generation fails. The error is logged/swallowed and the mutation returns success. Unlike document-worker completion, these paths create no `snapshot_refresh_pending` marker or other durable rebuild intent. Current snapshot readers and `reconcileSnapshotDrift` compare existing stored heads; they do not inspect the underlying changed tables. This is established by tracing code; it was not separately fault-injected in the audit probes.

**Impact:** Reports/currentness can retain old facts indefinitely until the patient happens to enter a route that calls `ensureLatestSnapshot`. Scheduled reconciliation does not repair an unrecorded source mutation because the old head itself still looks current.

**Solution:** Persist a patient clinical revision/dirty marker or durable snapshot-rebuild outbox in the same atomic statement as every clinical mutation. A bounded reconciler rebuilds and acknowledges that exact revision, and read models show stale/pending evidence while dirty. Use one shared mutation/publication seam instead of duplicating best-effort snapshot calls across services.

**Regression:** Fault injection immediately after each clinical mutation and during snapshot publication; retrying/reconciliation must rebuild without another page visit and cannot acknowledge an older revision over a newer mutation.

## Verification and coverage

- Ten database-backed observed-behavior probes passed; these deliberately assert the defective behavior as audit evidence, not desired regression behavior. Source is preserved as `document-snapshot.probe.test.ts.txt` so it is not a normal executable test or typecheck input. Output: `document-snapshot-probe-results.txt`.
- Ten existing suites passed, **85 tests**: patient-context trust, prior clinical-state regressions, document storage, structured persistence/flagging, document insights, extraction context window, document PHI processing, binary ingest, document-status writes, and Case Refresh document-change integration.
- Direct command: `node node_modules/vitest/vitest.mjs run <files>`. An initial `pnpm exec` invocation aborted because its automatic dependency verification attempted a module purge without a TTY; no installation or dependency change was performed. Parent review is running broader verification with dependency verification disabled.
- Reviewed the automatic queue path from claim through binary/source extraction, structured persistence, ready/manual-review publication, snapshot refresh, and durable snapshot retry. Reviewed metadata edits, legacy/manual source edits, deletion, source filtering, clinical chronology/provenance, head reuse, localized identity, lineage, and Case Refresh snapshot-change/drift handling.
- No production records or external model requests were used. Fixtures are synthetic. The audit does not claim universal medical extraction correctness or exhaustive race enumeration. Prompt/model-output evaluation and report rendering are covered by parallel review slices.

## Suggested implementation order

1. Prevent clinical date destruction (DS01), unsafe manual-review promotion (DS08), and stale-writer deletion (DS03).
2. Make snapshot contents and source identity trustworthy: explicit empty state (DS04), bounded clinically prioritized rendering (DS02), complete manifest (DS06), eligibility-before-limits (DS07).
3. Repair lifecycle boundaries: retained-source deletion (DS05), immutable edit revisions (DS09), durable mutation invalidation (DS11), language-neutral identity (DS10).
4. Backfill/audit already affected records only with retained source evidence. Inspect manual document-date bulk changes, ready legacy edits with failed extraction, orphaned/mismatched fact provenance, and analyses generated from truncated or incomplete manifests. Do not silently relabel historical reports as regenerated or clinically verified.
