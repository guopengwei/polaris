# Clinical Trial Results Redesign Acceptance

Date: 2026-08-18

Fixed point: `15131ce3`

## Delivered boundary

- One shared, condition-aware ranked experience serves patient,
  managed-patient, support, and assessment deep-link contexts.
- Canonical Trial Candidate Assessments remain primary. Persisted matches are
  a separately labeled Legacy Assessment fallback and are never merged.
- The enabled experience filters the complete retained recruiting set. The
  disabled legacy surface retains its prior 30-row limit.
- Migration `0048_trial_result_set_publication.sql` adds backward-compatible
  per-job result-set identity so a rerun cannot overwrite the visible completed
  result before publication.
- `CLINICAL_TRIAL_RESULTS_EXPERIENCE` is `true` in staging and `false` in the
  production/default boundary.

## Repository verification

- `pnpm test`: 337 files passed, 2 skipped; 2178 tests passed, 3 skipped.
- `pnpm typecheck`: passed.
- `pnpm build`: passed.
- Focused presentation, view, execution, persistence, migration, locale,
  authorization, and Worker tests passed.
- `pnpm lint`: passed with 10 pre-existing optional-chain warnings and the
  existing Biome configuration deprecation notice.
- `pnpm d1:writes:check`: passed; no D1 batch or transaction write model was
  introduced.
- Focused post-review gate: 5 files and 38 tests passed, covering registry
  source fidelity, presentation/export parity, execution, and view behavior.
- The final dialog-focused gate passed all 3 tests after the live staging
  keyboard check.

## Staging deployment

- Staging D1 database: `polaris-staging-db`
  (`f4633917-94b2-44f1-b162-2be74bef6a12`).
- Migration `0048_trial_result_set_publication.sql`: applied successfully.
- Complete Worker graph: 23 successful, 0 failed.
- Final main-app staging version: `6e8260a7-b915-4e9f-8794-e598c7df6850`.
- Trial matcher staging version: `b15e39a9-6329-44f9-87ca-31c0f22fd82d`.
- Staging route:
  `https://polaris-app-staging.dpathsg.workers.dev`.
- Wrangler output confirmed staging-specific D1, R2, KV, Queue, service, and
  Analytics Engine bindings plus the exact-true experience flag.
- The expected Wrangler warnings document top-level bindings that intentionally
  do not inherit into staging, including outbound email.

Production was not deployed or activated. Repository push, staging release,
and production release remain separate states.

## Retry incident hardening

The exact managed-patient rerun job
`5ad26c16-ad75-471e-9ac3-f2f6cb9c2042` exhausted three attempts after a model
request outlived its lease and a later assessment returned criterion decisions
without patient evidence. The job is terminally failed and was not silently
resumed or mutated during remediation.

- Model requests now have a five-minute abort deadline.
- Active attempts renew ownership with a compare-and-set lease guard before
  persisting matches, checkpoints, or terminal state.
- A reclaimed stale attempt cannot overwrite output from the current attempt.
- Unsupported `met` or `not_met` criterion decisions are downgraded to
  `unknown` with an explicit site-verification question instead of failing the
  complete candidate batch.
- The UI now reports attempt 1 as running and renders a retry using the stored
  attempt number without the prior off-by-one label.
- Focused execution, engine, Worker, and runtime tests passed; the full test,
  lint, typecheck, and D1 write-model gates passed before deployment.

## Atomic rerun proof

Synthetic patient: `nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ`

Fresh job: `ce712a10-848b-4e22-becf-5d2ed1f4086e`

1. During retry, D1 contained 100 staged rows under the fresh job result-set
   identity while the browser continued showing the prior completed 30-row
   Legacy Assessment and its earlier-Patient-Snapshot notice.
2. The retry state truthfully showed `Retrying · Attempt 2`; no synthetic
   percentage progress appeared.
3. On completion at `2026-08-18 07:17:01`, the visible result switched
   atomically to the newly ranked set led by `NCT05197322`.
4. After removal of the legacy surface cap behind the enabled boundary, the
   shared staging experience reports `100 of 100 Trial Candidates`.

Evidence:

- `evidence/patient-rerun-retrying-prior-visible.png`
- `evidence/patient-rerun-staged-hidden.png`
- `evidence/patient-rerun-completed-atomic-swap.png`

## Browser and output acceptance

- Patient results: wide desktop and 320-pixel light.
- Theme/adaptation: 320-pixel dark with reduced motion and 375-pixel dark RTL.
- Shared support results: 768 and 1024 pixels, with all 100 retained candidates.
- The exact support-patient route showed `Stage III colorectal cancer Trial
  Candidates`, `Results for John`, and `100 of 100 Trial Candidates` against
  the final staging version.
- The final support-patient browser check confirmed 100 result-bearing cards,
  independent shortlist controls, and an `Email shortlist` mail link whose
  body retained only the selected candidate together with rank, reasoning,
  unknowns, source identity, and the eligibility boundary.
- Managed-patient empty state: waiting, no fabricated snapshot date, no legacy
  warning, no result controls, and a focused `Find Trial Candidates` action.
- Interaction states: filtered result, filtered empty state, expanded criteria,
  study-detail dialog, shortlist stability, and Escape focus restoration.
- Live staging dialog verification confirmed focus entry, modal containment,
  Escape close, and focus restoration to the originating `Study and logistics
  details` button. The detail surface also retained sponsor, description,
  travel/site, registry-source, version, and freshness metadata.
- Legacy criteria whose kind was not captured are explicitly labeled as kind
  unspecified; the adapter does not reinterpret them as inclusion criteria.
- Print/PDF: candidate hierarchy, screening warning, historical warning,
  heuristic `N/100` wording, findings, and page-break behavior inspected; no
  eligibility percentage was emitted.
- Deterministic tests cover waiting, running, retrying, failed-with-prior,
  failed-without-prior, stale snapshot, score unavailable, canonical, Legacy
  Assessment, and restricted evidence states.
- Automated export parity now exercises score-unavailable, restricted-evidence,
  and shortlisted variants across discussion, email, print, PDF, copied text,
  and CSV outputs.
- Shortlisted server exports retain canonical rank, reject unknown candidate
  identifiers, exclude other candidates' review history, and redact raw
  evidence, correction, registry, rule, method, assessment, and snapshot
  identifiers from shareable output.

The complete browser-state matrix remains unqualified. Failed, stale-snapshot,
score-unavailable, canonical/Legacy, and restricted states have deterministic
coverage but were not all reproduced in both patient and caregiver browsers.
The managed-patient evidence is an empty state rather than a result-bearing
clinical-content parity check. The corresponding ticket criteria remain open;
this document does not treat automated coverage as browser evidence.

Evidence files are retained under `evidence/`, including:

- `patient-desktop-light.png`
- `patient-mobile-320-light.png`
- `patient-mobile-320-dark-reduced-motion.png`
- `patient-mobile-375-dark-rtl.png`
- `support-results-768.png`
- `support-results-1024.png`
- `support-results-final-email-shortlist.png`
- `caregiver-managed-patient-empty-fixed.png`
- `patient-filtered-nct.png`
- `patient-filter-empty.png`
- `patient-expanded-criteria.png`
- `patient-study-details-dialog.png`
- `patient-results-print.pdf`
- `patient-results-print-page1.png`

## Rollback

Set the staging `CLINICAL_TRIAL_RESULTS_EXPERIENCE` value to `false`, build,
deploy the main staging app through the environment-aware repository path, and
verify the new immutable version. Stored canonical assessments, historical
Legacy Assessments, and per-job result sets remain intact. Do not reverse the
migration or deploy production as part of presentation rollback.
