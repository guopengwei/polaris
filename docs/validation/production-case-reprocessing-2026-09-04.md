# Production case reprocessing — 2026-09-04

## Scope

This receipt records the production refresh of every patient profile with at
least one ready clinical document, plus recovery of previously failed document
ingestions that could safely be retried. Historical deep-search requests were
not replayed because they are question-specific. Documents already classified
as `manual_review` were not automatically promoted or retried.

All maintenance requests used an admin recovery actor, deterministic batch
identities, and `free_admin` payment records. No patient or caregiver credits
were charged.

## Production releases

- Main app: `261ef5a8-6812-4983-9cad-d0d385a61a2a`
- Document worker: `a0307725-1264-4597-a7fd-a94469569e0a`
- Second-opinion worker owner-terminalization fix:
  `66fe2d30-2c3f-4b6c-913b-03a272b1fff0`

The release includes the bounded case runner, generation-aware trial recovery,
canonical snapshot-condition repair, failed-document retry, and corrected
second-opinion owner terminalization.

## Execution summary

- The initial inventory found 60 cases with ready documents. Fifty-seven were
  scheduled; three stopped before scheduling because their primary condition
  had multiple candidates and requires human selection.
- Historical clinical artifacts were inventoried and checksum-archived to R2:
  547 artifacts from the original rework batch and 50 delta artifacts.
- All 34 initial trial failures received bounded, paced retries. Thirty-three
  cases recovered. One case exhausted five generations, including reduced
  30-candidate and 10-candidate workloads, and remains a manual trial-data
  review item.
- The 33 recovered trial children were reconciled to their replacement result
  references. Matching parent states were recomputed, and 33 deterministic
  reconciliation events preserve the recovery audit trail.
- Five cases with failed guideline or molecular-tumor-board children were
  rerun individually. Four completed immediately. The fifth exposed legacy
  condition evidence without the resolver fingerprint required by the
  guideline worker; the snapshot repair was fixed, deployed, and the case then
  completed.
- Thirty-five old failed document ingestions, all from one additional case,
  were retried through the normal document queue. Twenty-one recovered to
  `ready`; fourteen were safely reclassified as `manual_review`. The newly
  eligible case was then refreshed against its latest snapshot, increasing the
  final ready-document case inventory from 60 to 61.

## Final invariants

- Latest canonical condition states: 57 resolved, 3 ambiguous, 1 missing.
- Latest refresh-run states: 56 completed and 2 partial; the partial runs are
  the missing-condition case and the bounded manual trial-review case. The
  three ambiguous cases stopped before a run was created.
- Current guideline and second-opinion coverage: 57 of 57 resolved cases.
- Current trial coverage: 57 cases, with one resolved case awaiting manual
  trial-data review and the three ambiguous cases not scheduled.
- Current molecular-tumor-board coverage: every case with both required source
  documents.
- All generated guideline, second-opinion, trial, and molecular-tumor-board
  reports have their expected current prompt/schema versions and PDF objects.
- Failed document count is zero. The 32 remaining manual-review documents are
  intentionally human-gated.
- All maintenance payment records are `free_admin` with zero credits charged;
  no usage transactions were created.
- No temporary `CLINICAL_REPROCESS_TOKEN` remains installed.

## Human follow-up

Three cases require an authorized primary-condition choice, and one case lacks
sufficient condition evidence. These conditions cannot be guessed by an
automated maintenance operation. One additional resolved case requires manual
review of its trial-matching inputs after repeated current-version assessment
failures. The report index marks older-snapshot artifacts as stale, so these
exceptions are not represented as current results. Five deterministic
`manual_review` attention events place these cases in the support queue with
PHI-safe reason metadata. Three additional patient-level events cover all 32
manual-review documents. Human completion criteria are tracked in
`.scratch/production-case-reprocessing-2026-09-04/`.

## Operator disposition

The operator subsequently instructed the maintenance run to ignore all eight
human-gated follow-ups. Their attention events were cleared with
`operatorDisposition=ignored_by_request`, and the local issues were closed as
`wontfix`. This disposition did not select a diagnosis, approve a document,
promote an artifact, or otherwise alter clinical content.
