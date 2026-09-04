# 01 — Resolve primary-condition exceptions

Status: wontfix

Four refreshed production cases require clinical input: three have multiple
condition candidates and one has no supported condition evidence. Automated
maintenance must not choose or invent a diagnosis.

Use the open `patient_attention_events` whose IDs begin with
`case-reprocess:20260904:condition:` to locate the cases in the authenticated
workflow. Review the supporting documents, choose a candidate only when the
evidence supports it, and add evidence when the condition is missing.

Completion criteria:

- Every ambiguous case has an authorized condition selection recorded against
  its current snapshot, or a documented decision not to select one.
- The missing-condition case has supported source evidence, or a documented
  decision that guideline analysis is not applicable.
- Any newly resolved case is reprocessed with a new reviewed production batch
  ID and verified against the latest snapshot.
- The corresponding attention event is cleared only after verification.

## Comments

- 2026-09-04: Created from the production reprocessing completion audit.
- 2026-09-04: Closed without clinical mutation after the operator instructed
  the maintenance run to ignore these cases.
