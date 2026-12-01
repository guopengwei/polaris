# WF-05-GA • Guideline analysis family contract

- Implementation `codex/wf-05-ga` at `5b882930b72c33bf66182d5215aeac0ad7d414fa`, rebased on `c42ec2003351419f26a6da1726e1e97341ef52a7`.
- The app-owned family contract has a single dependency (Zod). Its canonical field definitions drive strict generation validation, typed readers, evidence normalization and the two Gemini projections. The preexisting semantic score/status checks and source-bound evidence repair remain with their owners.

## Caller closure, compatibility and deletion

| Consumer | Migrated behavior |
| --- | --- |
| Guideline Worker shared analysis generation, evidence, handlers, persistence and utils | Import the family contract directly; Worker runtime types and row identities stay with the Worker. Both complete response schemas compare equal to the captured pre-migration projections. This includes enum ordering, minLength, nullable object/number representation, bounds, additionalProperties and the enhanced evidence requirement. |
| Queries, service dispatch and upgrade, translation API, PDF, caregiver and patient UI | Domain DTOs are inferred from the family schema. Two legacy labels (NCCN category, supplement recommendation) retain free-form strings in display/historical reports. |
| Guideline report readers | Strict inputs are checked before any aliases, defaults or score coercion. Historical inputs retain bounded normalization, optional source details, and unassessed status semantics. |
| Recommendation jobs | Keep their separate applicability, cache, payment and reconciliation contract. Clinical policy, model, prompt/schema version, authorization, stored JSON, artifact and PDF destinations were untouched. |

Removed the obsolete Worker DTO module, Worker-wide forwarding exports, duplicated JSON schema declaration and repeated hand-written structural checks. No imports of the deleted Worker types remain.

## Validation

| Actual command or check | Result |
| --- | --- |
| Ticket’s seven frozen tests before change | 36 passed |
| Seven original suites plus projection and Worker runtime after rebase | 54 passed in 9 files |
| Canonical sorted-key digest of both entire published provider schemas | Exact match for both modes. New tests also pin evidence requirements and the numeric score projection |
| `pnpm typecheck`, `git diff --check`, commit hooks | Passed |
| `pnpm build` and `pnpm perf:route-budgets` on combined checkout | Passed all six route gates |
| `pnpm lint` | Architecture/i18n/Biome passed. The integrated shared LLM runtime exceeded its existing size limit at this SHA (1190 lines, limit 1070). Integrator notified. Separate typecheck passed. |

Independent integrator review approved the strict/legacy separation and the provider projection. Revert the commit to restore the former type and schema owners; the wire and stored formats require no migration.

## Touched files

- `app/components/guideline/CaregiverGuidelinesContent.tsx`
- `app/components/guideline/DiagnosisTab.tsx`
- `app/components/guideline/DoctorQuestionsTab.tsx`
- `app/components/guideline/ExecutiveSummaryTab.tsx`
- `app/components/guideline/HolisticCareTab.tsx`
- `app/components/guideline/ToxicityTab.tsx`
- `app/components/guideline/TreatmentStrategyTab.tsx`
- `app/components/guideline/utils.tsx`
- `app/components/patient/guideline/GuidelinePatientOverview.tsx`
- `app/lib/guideline/contract.ts`
- `app/lib/guideline/report.ts`
- `app/lib/queries/guidelines.server.ts`
- `app/lib/services/analysis-report-upgrade-request.server.ts`
- `app/lib/services/guideline-worker.server.ts`
- `app/lib/services/llm-jobs.server.ts`
- `app/lib/services/support-ai-report-translation.server.ts`
- `app/routes/api/support.translate-ai-report.ts`
- `tests/doctor-questions-tab.test.tsx`
- `tests/guideline-audience.test.ts`
- `tests/guideline-contract-projection.test.ts`
- `tests/guideline-report.test.ts`
- `tests/guideline.worker.runtime.test.ts`
- `workers/guideline/evidence.ts`
- `workers/guideline/handlers.ts`
- `workers/guideline/persistence.ts`
- `workers/guideline/shared.ts`
- `workers/guideline/types.ts`
- `workers/guideline/utils.ts`
- `workers/pdf/utils/guideline-markdown.ts`
