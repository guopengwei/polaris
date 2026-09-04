# Production case reprocessing follow-up

Status: completed

The automated production refresh completed on 2026-09-04. This tracker owns
the clinical decisions that the maintenance workflow deliberately could not
make. The aggregate execution evidence is in
`docs/validation/production-case-reprocessing-2026-09-04.md`.

On 2026-09-04 the operator explicitly excluded these cases from the refresh.
The child issues are closed as `wontfix`; no clinical data was inferred or
promoted as part of that disposition.

Do not copy patient names, document contents, diagnoses, or other protected
health information into these files. Resolve the affected records through the
authenticated product workflow using the deterministic attention-event
selectors documented in each issue.
