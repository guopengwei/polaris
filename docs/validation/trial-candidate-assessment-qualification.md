# Trial Candidate Assessment local qualification

Date: 2026-08-13

Scope: local engineering evidence for contract version
`trial-candidate-assessment/1`. This document is not clinical validation,
source admission, external legal approval, operational-readiness approval, or
public-launch authorization.

Addendum (2026-08-22): local engineering coverage now includes the
staging-only `trial-candidate-assessment/2` package path and
`discovery-fit/1`. This addendum does not authorize production generation or a
historical backfill.

Correction addendum (2026-08-22): `trial-candidate-assessment/3` adds governed
structured Patient Snapshot evidence, scope-first discovery,
criterion-count-neutral ranking, section-aware parsing, categorical Review
Priority, and patient concealment. Checked-in staging enables v3 alone for
patient-scoped qualification after the migration, rollback record, and named
staging authorization. No production deployment or patient backfill is
authorized.

Eligibility addendum (2026-08-23): `trial-candidate-assessment/4` adds bounded
candidate-specific automatic findings, immutable criterion-review batches,
and audience-safe patient summaries. Automatic findings have zero ranking,
tier, portfolio, and Verified Conflict influence until clinician confirmation
is applied to a later digest-matching reassessment.

Three-answer addendum (2026-08-23): `trial-candidate-assessment/5` replaces
public Review Priority with evidence-linked Clinical Relevance Rationale,
Screening Outlook, and Recruiting Site Proximity. Checked-in staging enables
v5 alone; production and development generation and presentation remain
disabled. This is engineering qualification, not clinical approval.

## Implemented evidence surfaces

- Job-to-assessment seam:
  `tests/trial-candidate-assessment.job-seam.test.ts`
- Recall-first ClinicalTrials.gov source seam:
  `tests/trial-candidate-assessment.discovery.test.ts`
- Assessment persistence and append-only review seam:
  `tests/trial-candidate-assessment.persistence.test.ts`
- Assessment-to-presentation and export conformance seam:
  `tests/trial-candidate-assessment.presentation-seam.test.ts`
- Accessible responsive React presentation:
  `tests/trial-candidate-assessment.view.test.tsx`
- D1 migration lineage and snapshots:
  `drizzle/0039_trial_candidate_assessments.sql`,
  `drizzle/0040_trial_candidate_supersession.sql`,
  `drizzle/0041_trial_candidate_shadow_operations.sql`,
  `drizzle/0042_trial_candidate_review_corrections.sql`, and
  `drizzle/0043_trial_assessment_release_authorizations.sql` and
  `drizzle/0044_trial_release_source_health.sql`, with matching
  Drizzle metadata snapshots
- Hybrid immutable package storage and normalized discovery indexes:
  `drizzle/0049_trial_assessment_packages.sql`
- V3 evidence reviews and study-scope audit:
  `drizzle/0050_trial_assessment_evidence_scope.sql`
- V4 eligibility indexes and criterion-review publication:
  `drizzle/0051_trial_assessment_eligibility_reviews.sql`
- Corrected policy regression coverage:
  `tests/trial-candidate-assessment.v3-policy.test.ts` and
  `tests/trial-candidate-assessment.patient-evidence.test.ts`
- V4 eligibility validation, abstention, ranking isolation, batching,
  successor lineage, and patient presentation safety:
  `tests/trial-candidate-assessment.v4-eligibility.test.ts`
- V5 three-answer generation, deterministic replay, relevance gating,
  Screening Outlook, proximity, ranking, portfolio, presentation, export, and
  qualification reporting:
  `tests/trial-candidate-assessment.v5-three-answers.test.ts`
- V5 normalized browse fields and immutable package round trip:
  `drizzle/0052_trial_assessment_three_answers.sql` and
  `tests/trial-candidate-assessment.store.test.ts`

The tests cover deterministic replay, governed evidence rejection, explicit
identity clustering, fail-closed model output, coverage-accounted lane union,
Criterion Findings, Verified Conflicts, Review Tiers, portfolio selection,
mandatory broad-first lanes, deterministic source pagination, declared stops,
bounded retries and partial failures, persisted source admission, governed
no-influence creation and immutable persistence, PHI-safe shadow operations,
consumption-attempt shutdown, decomposed registry criteria, explainable
coordinate-supported travel distance, append-only correction concurrency,
disposition-bearing print/PDF/CSV/copy/email-safe exports, persisted
release-authorization integration, complete
server-filtered cursor pagination, bounded initial read payloads,
explicit score-omitting Legacy Assessment adaptation, cross-audience invariants,
safe exports, immutable
persistence, immutable reassessment lineage, idempotent clinician dispositions,
lifecycle and Legacy Assessment isolation,
shadow non-influence, PHI-safe monitoring signals, release transitions, and
the active owner-authorized production boundary with fail-closed rollback.

## Verification results

All commands ran from the repository root.

| Command | Result |
| --- | --- |
| `pnpm exec vitest run tests/trial-candidate-assessment.discovery.test.ts tests/trial-candidate-assessment.job-seam.test.ts tests/trial-candidate-assessment.persistence.test.ts tests/trial-candidate-assessment.presentation-seam.test.ts tests/trial-candidate-assessment.view.test.tsx` | Passed: 5 files, 37 tests |
| `pnpm exec vitest run tests/drizzle-meta.test.ts tests/trial-candidate-assessment.persistence.test.ts` | Passed: 2 files, 18 tests |
| `pnpm check` | Passed with 12 pre-existing optional-chain warnings and one Biome configuration deprecation notice; no errors |
| `pnpm typecheck` | Passed |
| `pnpm build` | Passed client and SSR production builds |
| `pnpm exec vitest run --testTimeout=10000` | Passed after full activation: 311 files, 1,983 tests; 2 files and 3 tests skipped by existing integration/live-test controls. The default 5-second run previously hit unrelated auth/dashboard load timeouts; all three timed-out files passed when rerun directly. |
| `pnpm exec vitest run tests/trial-candidate-assessment*.test.ts tests/trial-candidate-assessment*.test.tsx tests/managed-patient-trial-assessment-action.test.ts tests/wrangler-configs.test.ts tests/drizzle-meta.test.ts tests/account-data-deletion.test.ts` | Passed: 17 files, 135 tests, including v4 eligibility and criterion-review coverage |
| `pnpm lint` | Passed; existing warning-only Biome diagnostics remain unchanged |
| `pnpm test` | Passed: 358 files and 2,350 tests; 2 files and 3 tests skipped by existing integration/live-test controls |
| `pnpm build` (v4) | Passed client and SSR production builds |
| `pnpm exec vitest run tests/trial-candidate-assessment*.test.ts tests/trial-candidate-assessment*.test.tsx tests/trial-matcher.worker.test.ts tests/trial-matcher.engine.test.ts tests/managed-patient-trial-assessment-action.test.ts tests/wrangler-configs.test.ts tests/drizzle-meta.test.ts tests/account-data-deletion.test.ts` (v5) | Passed: 21 files, 211 tests |
| `pnpm lint` (v5) | Passed; existing warning-only Biome diagnostics and the Biome configuration deprecation remain |
| `pnpm build` (v5) | Passed client and SSR production builds |
| `pnpm test` (v5 final) | Passed: 360 files and 2,368 tests; 2 files and 3 tests skipped by existing integration/live-test controls |

The first full-suite attempt correctly failed because migration 0039 was not
yet present in Drizzle's journal. The migration was regenerated through
Drizzle Kit, producing `0039_snapshot.json` and a journal entry. The focused
migration tests and complete suite then passed. This failure and repair are
part of the evidence; the earlier failed run is not represented as success.

## Release state

The checked-in runtime state is `active`; evidence verification and explicit
owner activation are exact `true` in application and trial-worker
configuration. Authenticated patients and authorized care audiences can read
patient-scoped presentations and exports. Sensitive evidence and review
changes remain clinician/administrator-only; raw packages remain
administrator-only. The legacy path remains available for rollback. Owner
activation records a product release decision and is not independent clinical
or legal validation.

The creation API is a clinician/administrator boundary. It
loads source admission from persisted, digest-bound governance evidence, runs
the deterministic ClinicalTrials.gov adapter itself, builds coverage and
explicit clusters, persists the immutable package, and removes the
no-influence path entirely for active creation: no shadow-run marker is written.
It returns
`influenceAllowed: true` only while the exact owner-authorized active
configuration is present.

## External and human-owned gates still open

- select and legally admit the first non-ClinicalTrials.gov registry;
- approve the clinical benchmark cases, error costs, subgroup expectations,
  and acceptance thresholds with qualified reviewers;
- complete prospective no-influence shadow evaluation with real source health,
  drift, incident, latency, abstention, and usefulness evidence;
- clinically review localized interface copy and source-language behavior;
- perform assistive-technology, device, breakpoint, zoom, reduced-motion, and
  representative-locale human QA beyond the automated component checks;
- approve monitoring ownership, on-call response, limited cohort, rollback
  rehearsal, and operational readiness;
- obtain fresh attributable clinical, governance, legal, and operations
  approvals bound to exact benchmark, conformance, policy, terminology, model,
  source, and contract versions;
- only after releasability and rollback proof, contract the score-first legacy
  implementation and complete public-launch qualification.

Owner-authorized activation must not be described as proof that the system is
clinically validated, globally comprehensive, or independently approved by
clinical, legal, governance, or operations reviewers.

## V5 acceptance and human QA matrix

The reproducible qualification API reports discovery recall, false exclusion,
false reassurance, Screening Outlook agreement, exact-rank agreement,
portfolio agreement, site-distance correctness, abstention, locked fixture
digests, source-freshness correctness, clinician-adjudicated usefulness,
policy versions, and subgroup performance separately. Subgroups carry the same
metric families and an explicit descriptive-only uncertainty state. The report
deliberately contains no acceptance thresholds; qualified clinical governance
must approve the cases, adjudicators, uncertainty method, subgroup plan, and
thresholds.

| Area | Required checks | Owner |
| --- | --- | --- |
| Clinical | Locked oncology cases, false exclusion, false reassurance, all three outlook states, compound-criteria abstention | Clinical governance |
| Geography | 7-day/30-day freshness boundaries, equidistant sites, missing coordinates, non-US sites, remote evidence, localized units | Clinical operations |
| Accessibility | Keyboard workflow, screen readers, focus return, 320 px, 200% and 400% zoom, high contrast, reduced motion | Accessibility reviewer |
| Localization | English plus representative LTR and RTL locales; exact registry text remains unchanged | Localization and clinical review |
| Operations | Shadow non-influence, PHI-free telemetry, source drift, queue failure, rollback to the last valid assessment | Operations and incident response |
| Governance | Contract lineage, privacy, legal, monitoring ownership, activation authorization | Governance, privacy, and legal |

Every production approval remains incomplete. Rollback disables the exact v5
staging generation and presentation flag; it does not rewrite or delete v5 or
historical assessments.
