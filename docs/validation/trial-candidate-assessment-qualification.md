# Trial Candidate Assessment local qualification

Date: 2026-08-13

Scope: local engineering evidence for contract version
`trial-candidate-assessment/1`. This document is not clinical validation,
source admission, external legal approval, operational-readiness approval, or
public-launch authorization.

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
the disabled production boundary.

## Verification results

All commands ran from the repository root.

| Command | Result |
| --- | --- |
| `pnpm exec vitest run tests/trial-candidate-assessment.discovery.test.ts tests/trial-candidate-assessment.job-seam.test.ts tests/trial-candidate-assessment.persistence.test.ts tests/trial-candidate-assessment.presentation-seam.test.ts tests/trial-candidate-assessment.view.test.tsx` | Passed: 5 files, 36 tests |
| `pnpm exec vitest run tests/drizzle-meta.test.ts tests/trial-candidate-assessment.persistence.test.ts` | Passed: 2 files, 18 tests |
| `pnpm check` | Passed with 12 pre-existing optional-chain warnings and one Biome configuration deprecation notice; no errors |
| `pnpm typecheck` | Passed |
| `pnpm build` | Passed client and SSR production builds |
| `pnpm exec vitest run --testTimeout=10000` | Passed: 311 files, 1,980 tests; 2 files and 3 tests skipped by existing integration/live-test controls. The default 5-second run hit unrelated auth/dashboard load timeouts; all three timed-out files passed when rerun directly. |

The first full-suite attempt correctly failed because migration 0039 was not
yet present in Drizzle's journal. The migration was regenerated through
Drizzle Kit, producing `0039_snapshot.json` and a journal entry. The focused
migration tests and complete suite then passed. This failure and repair are
part of the evidence; the earlier failed run is not represented as success.

## Release state

The checked-in runtime state is `disabled` and the evidence-verification flag
is `false` in both application and trial-worker configuration. The new routes
therefore cannot influence ordinary production users. The legacy path remains
unchanged and available for rollback. The production serving boundary also
requires an evaluated approval authorization object; configuration strings
alone cannot activate it. The runtime loads a fresh, target-state-specific,
digest-bound authorization with named approvers and exact benchmark,
conformance, contract, and policy versions from D1. No such approval artifact
is fabricated or provisioned by this change, so production remains closed.

The creation API is a separate administrator-only qualification boundary. It
loads source admission from persisted, digest-bound governance evidence, runs
the deterministic ClinicalTrials.gov adapter itself, builds coverage and
explicit clusters, runs the assessment in shadow mode, persists the immutable
package plus aggregate operational evidence, and always returns
`influenceAllowed: false`. It is unavailable in ordinary production states.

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
- activate limited/public release through the governed state machine;
- only after releasability and rollback proof, contract the score-first legacy
  implementation and complete public-launch qualification.

Until those gates are satisfied, local checks must not be described as proof
that the system is clinically validated, globally comprehensive, production
approved, or safe for public activation.
