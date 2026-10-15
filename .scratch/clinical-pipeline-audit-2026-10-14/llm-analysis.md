# LLM, prompts, clinical analysis and report-generation review

Reviewed current source at `b65e1e14671d75128589be0ec1bf6090986da9ec`, 2026-10-14. This is the Spec/behavior axis of the comprehensive review. No product code changed. These are engineering findings about evidence handling and output contracts, not a clinical validation or a claim that a harmful report was observed in production.

## Confirmed findings

### LLM-01 — P1 — MTB reloads a different document revision under the original generation identity

**Location:** `workers/molecular-tumor-board/sources.ts:123-135`; caller `workers/molecular-tumor-board/index.ts:1228-1254`; producer `app/lib/services/molecular-tumor-board.server.ts:597-604,858-866`.

**Trigger and behavior:** Start an MTB job using pathology/genomics revision A, then reprocess either document before queue consumption or a retry. The producer hashes the exact source texts, but the queued payload retains only document IDs. The consumer selects the latest nonempty insight ordered by update/create/job ID; it never rechecks the original input hash or loads a pinned insight revision. The result therefore contains revision B under A's input identity. The consumer records B as lineage, which does not repair the mismatch with the originally authorized snapshot/hash. In the grounded path, a previously persisted evidence bundle is also reused without binding it to the new extraction (`index.ts:1333-1347`), so retry can combine B's case facts with A's external research.

**Impact:** A report can appear to answer an immutable, snapshot-bound request while using later evidence; retries and cached report reuse are not reproducible. This applies to both production prompt 6 and grounded prompt 7. The root review separately covers Case Refresh selecting live documents; deduplicate that orchestration aspect while retaining this consumer-level revision drift.

**Solution:** Persist immutable insight IDs, source artifact keys/digests, and snapshot identity for each role when creating the task. Load those exact revisions during every attempt, verify digests, and bind cached extraction/grounding to that package. If sources disappear, fail with a recoverable source-unavailable state; create a new task for new evidence.

**Regression plan:** Enqueue A, insert B, and verify generation still consumes A; retry after external evidence is cached and verify the same package is used. Assert source change produces a new generation key and artifact rather than silently changing an existing request.

### LLM-02 — P1 — Production MTB publication accepts invented external citations

**Location:** `workers/molecular-tumor-board/index.ts:159-222,1420-1439,1476-1478`; `workers/molecular-tumor-board/quality.ts:369-390,486-499`.

**Trigger and behavior:** A model returns a report with enough words, sections, numbered citations and plausible HTTPS links, even if no provider-grounded evidence supports them. Production has `GROUNDED_EVIDENCE_V1_MTB=false` (`wrangler.molecular-tumor-board.jsonc:69`), so it uses the free-text path. `generateMolecularTumorBoardReport` discards grounding metadata, and the publication check verifies bibliography syntax and count, not source membership or claim attribution. `extractLegacyModelAuthoredReferences` then promotes URLs found in the report into the source directory. This is the accepted current prompt-6 contract, not merely a historical artifact reader.

**Evidence:** An isolated diagnostic probe generated all required sections with filler and eight fabricated `https://nonexistent.invalid/paper-N` references. `assessMolecularTumorBoardReportQuality({promptVersion:6,...}).isValid` returned `true`. No network or model call was needed.

**Impact:** Unsupported interpretation can be distributed with an apparently complete bibliography. Structural checks cannot substantiate the report's source-bound clinical claims.

**Solution:** Apply provider-derived source/span validation to every publication path. Publish only claims supported by those spans; where evidence is unavailable, deliver an explicitly partial record-only report. Do not simply activate prompt 7 globally before repairing LLM-08 and verifying the release. Minimum word/reference quotas must never require unsupported material.

**Regression plan:** Reject fabricated URLs even with valid formatting/counts; reject uncited or mismatched clinical claims; accept partial reports with honest abstention; assert the provider source directory, persisted manifest and presented references are identical.

### LLM-03 — P1 — A hidden 16k source cap can remove the entire prerequisite analysis

**Location:** `app/lib/analysis-report/prompt-contract.ts:8-9,103-126`; `workers/second-opinion/shared.ts:490-505`; also `workers/guideline/shared.ts:717-736`.

**Trigger and behavior:** Second Opinion concatenates the patient summary and prerequisite guideline-analysis JSON into one patient evidence block and requests a 100,000-character packet. The shared builder still caps every source to 16,000 characters. For a summary of at least 16,000 characters, the entire prerequisite analysis is omitted. Consumers keep only `.text`, dropping `truncated`; the resulting packet contains no omission marker. Guideline analysis independently requests a 90,000-character packet but loses the last 4k of a reference already balanced into a 20k excerpt, and also clips long patient summaries.

**Evidence:** A probe using a 16,000-character summary and a `CURRENT_GUIDELINE_ANALYSIS` sentinel showed `truncated=true`, sentinel absent and no truncation notice in the actual prompt text. This is a separate downstream defect from the document agent's 24k snapshot-summary budget finding.

**Impact:** The job can pass dependency checks and publish an assessment although the model never received that dependency or later patient facts. The manifest still describes the full supplied snapshot/analysis.

**Solution:** Separate patient facts, prior analysis and reference sections into independently identified sources with explicit budgets. Preserve complete structured facts, select relevant guideline sections, and propagate source-level omission metadata into generation and the delivered assessment. Reassess/abstain when omitted evidence is necessary; do not rely on a silent prefix slice.

**Regression plan:** Exercise summaries and analyses around the 16k/24k boundaries; place a decisive fact and prerequisite field at the end and assert they reach the model or produce a visible partial result. Verify section-balanced guideline excerpts remain balanced after packet construction.

### LLM-04 — P2 — Guideline scalar claims and invented section references bypass evidence validation

**Location:** `workers/guideline/shared.ts:560-595,638-675`.

**Trigger and behavior:** A response supplies the generic `patient:1`/`guideline:1` IDs, one finding, a nonempty invented guideline-section label, and no `reportPaths`. Array sanitization removes unsupported rows, but diagnosis summary, TNM staging, dietary approach, inherited-risk classification, caregiver guidance and executive summary remain. The section validator checks only that an array is nonempty; it never checks headings against the supplied guideline. Empty report-path coverage is valid. This contradicts the enhanced prompt's mandatory binding contract at `shared.ts:746-752`.

**Evidence:** A probe returned `overallAssessment="compliant"`, score 100, unsupported scalar diagnosis/dietary text, empty `reportPaths`, and `guidelineSections=["INVENTED SECTION"]`. `performGuidelineAnalysis` accepted it in one generation call and preserved the claims and score.

**Impact:** The evidence sidecar can look structurally valid while failing to substantiate the most prominent clinical statements. This finding is about missing enforceable coverage/identifier validation, not an expectation that a JSON schema can establish medical truth.

**Solution:** Supply an exact section registry and reject unknown sections; enforce coverage for all populated clinical scalar fields and arrays. Distinguish unknown/abstention text from assessed assertions. Bind findings to exact source excerpts/locators and verify those references before publishing the associated fields or score.

**Regression plan:** Empty path coverage, invented sections, and an unlinked TNM/diagnosis/diet field must be rejected or cleared with an explicit partial state. Keep the existing linked-array removal/remapping tests.

### LLM-05 — P2 — The hereditary-risk schema cannot express unknown

**Location:** `workers/guideline/shared.ts:292-302`; `app/lib/guideline/report.ts:633-637`; display `app/components/guideline/HolisticCareTab.tsx:141-165`.

**Trigger and behavior:** When family history/genetic assessment is absent, `familialPattern` is still required and its only accepted values are `likely_familial`, `possibly_familial`, and `likely_sporadic`. No unknown/not-assessed/null value is valid, including for an overall insufficient-evidence report. The existing fixture explicitly combines "No inherited risk assessment available" with `likely_sporadic` (`tests/guideline-audience.test.ts:40-43`). The UI displays this as a risk classification whenever the narrative is present. The legacy normalizer also defaults invalid values to `likely_sporadic` (`report.ts:175-191`).

**Impact:** Missing evidence is converted into a categorical hereditary-risk suggestion, potentially falsely reassuring or unnecessarily alarming a patient.

**Solution:** Add an explicit `not_assessed` state throughout schema, TypeScript, manifests, UI, localization and exports. Require evidence for the three assessed categories. Preserve legacy unknowns rather than coercing them to sporadic.

**Regression plan:** No family history, conflicting history and incomplete genetic tests must render "not assessed" without an assessed risk badge; an explicit supported assessment remains displayable.

### LLM-06 — P1 — Patient education bypasses the established source and medication safeguards

**Location:** `workers/pro-reports/patient-education.ts:20-26,33-54`; `workers/pro-reports/index.ts:333-342,443-458`.

**Trigger and behavior:** Generate a take-home report from a snapshot with absent or historical medication evidence. This prompt requests "Current medications … how to take them" and actionable advice but has no source-only, untrusted-input, missing-evidence, medication-reconciliation, or non-prescribing rules. Unlike HIS export, it enables Google Search. The only acceptance condition is nonempty Markdown; any resulting medication instructions or invented plan are persisted and queued for PDF.

**Evidence:** A diagnostic passed "No reconciled current medications available" with a stubbed response containing an invented dose and unfinished advice. `processPatientEducation` accepted it unchanged. The prompt omits `MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS`, which the guideline, Second Opinion and assistant paths already use.

**Impact:** A professional-facing request creates a patient-facing take-home artifact with a materially weaker medication/evidence boundary than the rest of the system. This establishes an unsafe acceptance path; it does not establish actual model incidence.

**Solution:** Reuse the governed evidence packet and reconciliation constraints. Make the report a source-linked explanation of an explicitly documented plan; no inferred dose/currentness/contacts. Disable search for transcription and separate any general education into clearly sourced, non-patient-specific content. Validate a structured education payload and deterministic source bindings before rendering Markdown/PDF; provide an explicit review/insufficient-evidence status.

**Regression plan:** Historical, stopped, conflicted and absent medications cannot appear as current administration advice. Prompt-injection text in a record stays data. Missing plan/contacts/appointments remain unknown. Unsupported advice cannot pass publication solely because it is nonempty.

### LLM-07 — P2 — Provider-truncated education reports are cached and exported as complete

**Location:** `workers/pro-reports/index.ts:453-467`; reuse/publication `index.ts:317-319,342-358`.

**Trigger and behavior:** Gemini returns nonempty text with `finishReason=MAX_TOKENS` or another non-success reason. `generateGeminiText` never checks completion status and returns that text. Patient education accepts, stores and exports it; later attempts reuse any nonempty R2 artifact rather than regenerating.

**Evidence:** A mock provider returned `# Report\nCall the care team if` with `MAX_TOKENS`. The real `processPatientEducationJob` wrote it to `pro-reports/patient-education/job.md`, queued PDF generation, and returned success. The diagnostic uses the real job and generation helper, with storage/provider/snapshot dependencies mocked.

**Impact:** Patients can receive a report missing sections or the end of a safety instruction, and retries preserve it permanently.

**Solution:** Reject incomplete provider output before storage, apply bounded regeneration policy, validate required sections, and record completion metadata with the artifact. Validate old cached artifacts before reuse. Share the completion gate already used by guideline and Second Opinion generation.

**Regression plan:** MAX_TOKENS/SAFETY/non-success outcomes with partial text must produce no R2 artifact or PDF message; a later successful retry is accepted; preexisting unvalidated fragments are not reused.

### LLM-08 — P2 — Grounded research briefs erase negation, exact variants and quantitative biomarkers

**Location:** `workers/shared/grounded-evidence.ts:818-825,864-897`; consumers `workers/deep-search/gemini-grounding.ts:368-400`, `workers/second-opinion/index.ts:1352-1361`, `workers/molecular-tumor-board/index.ts:1780-1793`.

**Trigger and behavior:** The de-identification step reconstructs clinical content from regex-selected vocabulary instead of retaining a structured relation. Negation is excluded; common variants without `p.`/`c.` prefixes and numeric string measurements are dropped. Arrays lose object association and global deduplication further collapses repeated values. Deep Search concatenates context, biomarker data, guideline seed and the user question, then keeps only the first 40 selected terms, so a later custom question can disappear too.

**Evidence:** Two deterministic probes showed: (a) "No evidence of lung adenocarcinoma" and "lung adenocarcinoma" produce identical briefs; (b) `{biomarker:"KRAS G12C",pdl1:"90%",tmb:"30 mut/Mb"}` and `{biomarker:"KRAS G12D",pdl1:"0%",tmb:"2 mut/Mb"}` produce identical briefs when paired with the same tumor type.

**Impact/scope:** The improved citation pipeline can faithfully retrieve/cite evidence for the wrong or underspecified case. These paths are enabled in checked-in staging/preview, while default production grounding flags remain false. Treat this as a release blocker for the grounded path, not evidence of current production incidence.

**Solution:** Create a typed, de-identified research DTO preserving `(fact, value, unit, polarity, status, timing, gene/variant)` relationships and the explicit research question. Remove identifiers from fields rather than rebuilding clinical meaning from a vocabulary. Mark uncertain facts; never flatten historical/negated findings into positive search terms.

**Regression plan:** Contrast paired positive/negative findings, G12C/G12D, PD-L1/TMB units/thresholds, multiple biomarkers with opposite results, prior therapies, and non-English source text. Assert clinically distinct cases remain distinct while direct identifiers are removed.

### LLM-09 — P2 — GeminiAdapter destroys its own retryable error classification

**Location:** `workers/ai/adapters/gemini.ts:344-353,414-435`; retry loop `:192-216`.

**Trigger and behavior:** The completion gate throws `AiResponseError(...,{retryable:true})` for an incomplete response. The surrounding catch catches that typed error, ignores its properties and creates `AiTransportError` using a substring test for timeout/network/503/429. A `MAX_TOKENS` message matches none and becomes nonretryable; `invokeWithRetry` exits after one call despite remaining attempts. Provider 500/502 errors without one of those substrings have the same classification risk.

**Evidence:** A probe supplied MAX_TOKENS followed by a complete response and `maxAttempts=3`. `generateText` rejected with `retryable:false`; the provider was called exactly once.

**Solution:** Rethrow known typed errors unchanged. Classify provider errors from structured status/reason and use a shared sanitized error mapping. Treat token exhaustion according to a bounded continuation/regeneration policy rather than an accidental terminal conversion.

**Regression plan:** Typed retryability survives adapter boundaries; MAX_TOKENS and retryable 5xx use the expected bounded recovery; nonretryable authentication/safety failures remain terminal. No raw provider payload should enter user-visible errors/logs.

### LLM-10 — P2 — The record-only Second Opinion pass still has an external search tool

**Location:** `workers/second-opinion/shared.ts:840-871`; declared contract `app/lib/analysis-report/prompt-contract.ts:137-155`; manifest attribution `workers/second-opinion/shared.ts:285-331`.

**Trigger and behavior:** Every Second Opinion generation enables `googleSearch`, including production prompt 2, whose common contract explicitly says external grounding is not permitted. The code discards grounding metadata and accepts structurally valid output. It then automatically labels takeaways/gaps/ordinary questions as patient-plus-guideline evidence. With prompt 3 a separate validated external-research pass exists, but the initial supposedly record-only pass still has the same search tool.

**Impact:** A tool result can influence record-only assessments without passing the external evidence validator, and generated findings are then attributed to sources that did not necessarily supply them. The confirmed defect is the executable trust-boundary mismatch, not a claim that a particular live response performed a search.

**Solution:** Remove search from the record-only pass; keep external research exclusively in the independent validated path. Store actual field-level evidence bindings instead of assigning both input sources to every generated claim.

**Regression plan:** Assert record-only generation requests contain no tools; adversarial external-claim responses cannot acquire patient/guideline provenance; only separately validated claims can populate externally researched sections.

## Quality improvements, not independently confirmed bugs

- Establish an adjudicated clinical evaluation corpus spanning incomplete/contradicted records, exact molecular variants, medication reconciliation, rare disease, poor OCR, and every supported report language. Mechanical schema/citation tests are necessary but cannot measure factual support, usefulness, or clinical appropriateness. Measure supported-claim precision, missed material facts, abstention quality, source freshness and clinician-rated readability separately.
- Replace MTB word-count/reference-count incentives with evidence coverage and explicit uncertainty. The current quality score can reward more prose without more evidence; do not force a minimum number of external references when the case has little supported evidence.
- Keep patient observations, machine-derived prior analysis, source documents and external evidence as distinct types. Second Opinion currently labels a concatenated summary and machine guideline JSON as one patient source. Making that distinction explicit improves both source auditing and prompt quality.
- Add source-aware readability checks. The grounded Second Opinion mapper duplicates a complete claim into both name and rationale/relevance, and assigns every alternative moderate confidence (`index.ts:1386-1403`); a structured concept/title versus exact supported statement would reduce duplication without paraphrasing away evidence.

## Coverage and verification

Read current `CONTEXT.md`, `docs/README.md`, product overview, MTB contract, Trial Candidate Assessment contract and Oct-14 release note. Inspected the generation/validation/source boundaries in guideline, Second Opinion, Deep Search, MTB, pro-reports, shared grounding/evidence packets, generic Gemini adapter/cache behavior, current trial criterion prompt/model output validation, and assistant role/medication prompt construction. Spot-checked document ingestion completion handling; ownership and detailed extraction/snapshot behavior belong to the document-review slice.

Existing focused suites: **10 files, 102 tests passed**. Command:

```sh
node_modules/.bin/vitest run tests/guideline-audience.test.ts tests/grounded-evidence.test.ts tests/second-opinion.fail-closed.test.ts tests/deep-search.citations.test.ts tests/molecular-tumor-board-grounded-report.test.ts tests/workers/molecular-tumor-board-helpers.test.ts tests/workers/pro-reports.test.ts tests/gemini-adapter.test.ts tests/trial-candidate-assessment.v4-eligibility.test.ts tests/trial-candidate-assessment.v5-three-answers.test.ts
```

Diagnostic probes: **2 files, 8 tests passed**, demonstrating the defects described above. Preserved as `llm-probes.test.ts.txt` and `llm-completion-probes.test.ts.txt` so the normal regression suite does not assert defective behavior. Observed run summaries are in `llm-verification.log`.

Positive observations: guideline/Second Opinion reject malformed structured output and incomplete provider responses; guideline strips unlinked clinical array rows; grounded evidence validates exact spans, references and URLs; Deep Search strips unsupported material and validates citation continuity; trial model findings preserve unknown on missing/invalid evidence, require bound patient/registry IDs and never directly create Verified Conflicts; HIS export has a mandatory unverified-draft warning and source-transcription prompt; assistant/guideline/Second Opinion already share medication-reconciliation constraints. These existing improvements are not re-reported as unfixed historical issues.

No live provider calls, source-adjudication study, deployed-data review, paid generation, or clinical certification was performed. Findings based on adversarial stubs establish acceptance failures and deterministic data loss, not their frequency in production. Trial discovery/ranking has extensive separate governance code; the reviewed tests passed and this slice found no additional verified trial-policy defect.
