# Trial Candidate Assessment implementation status

Updated: 2026-08-13

The local replacement implementation is complete behind a default-disabled,
no-influence release boundary. It is not clinically or publicly activated.

## Local implementation delivered

Tickets 01 through 14 and 17 through 30 have local implementation evidence in
the versioned contract, D1 persistence, canonical read/presentation paths,
patient/managed/support routes, evidence-first UI, deterministic assessment,
model fail-closed validation, Review Tier and portfolio policies, discussion
exports, lifecycle/disposition controls, benchmark and conformance seams,
persisted source admission, deterministic ClinicalTrials.gov broad-first
retrieval, PHI-safe shadow monitoring and alerts, tests, and documentation.

Ticket 31's release and rollback state machine is implemented locally, but no
activation transition has been approved or performed. Its human approval and
operational evidence remain external. The serving boundary deliberately does
not accept the release-state environment strings as sufficient evidence and
stays closed until persisted attributable approvals are integrated.

Ticket 33's local integration, documentation, migration, lint, typecheck,
tests, and build evidence are recorded in
`docs/validation/trial-candidate-assessment-qualification.md`.

## Dependency-blocked completion

- Ticket 15 remains blocked on documented selection, source admission, and
  legal approval for the first non-ClinicalTrials.gov registry. The code
  includes an admission contract that fails closed, but it does not fabricate
  an approved source.
- Ticket 16 can present partial multi-source coverage and conflicts from the
  canonical contracts, but end-to-end evidence with an admitted second source
  remains blocked by Ticket 15.
- Ticket 27 has automated semantic/responsive presentation evidence and a
  localization-ready boundary, but clinical translation review and human
  assistive-technology/device QA remain external gates.
- Ticket 28 has a deterministic machine-readable engineering benchmark
  harness, but the clinical benchmark set and adjudication remain human-owned.
- Tickets 30 and 31 have no-influence, monitoring, release, and rollback code,
  including a no-influence creation path, persisted aggregate operations,
  consumption-attempt shutdown, and alert dispatch, but prospective shadow
  evidence, approval artifacts, on-call readiness, and rollback rehearsal
  remain external.
- Ticket 32 must not remove the legacy score-first path until the replacement
  is externally approved and releasable. Removing it now would weaken the
  rollback path and violate the ticket dependency.
- Ticket 33 cannot claim final clinical/public qualification until Tickets 15
  and 32 and all named human gates are complete.

The original per-ticket checklists remain unchanged so unchecked external and
integration acceptance criteria are not misrepresented as completed.
