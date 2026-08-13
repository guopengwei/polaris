# 18 — Add fail-closed model-assisted criterion assessment

**What to build:** Add model assistance within the approved assessment boundary, requiring complete criterion coverage, structured outputs, evidence references, and deterministic validation. Any invalid or unavailable output becomes unknown or manual review.

**Blocked by:** [Produce deterministic Criterion Findings and Verified Conflicts](17-produce-criterion-findings-and-conflicts.md); Wayfinder decision — [Define the model-assisted assessment boundary](../../oncology-trial-candidate-assessment/issues/11-define-model-assisted-assessment.md)

**Status:** ready-for-agent

- [ ] Enforce the approved inputs, prohibited inputs, output schema, model metadata, and evidence-reference contract.
- [ ] Process all criteria with bounded chunking while detecting omissions, duplicates, and cross-chunk inconsistencies.
- [ ] Validate evidence references against the bound Patient Snapshot and Registry Versions before accepting a finding.
- [ ] Convert timeouts, refusal, malformed output, unsupported conclusions, and model unavailability into safe non-conclusive states.
- [ ] Add tests with a deterministic model double for complete, partial, hallucinated, contradictory, timed-out, and schema-invalid outputs.

