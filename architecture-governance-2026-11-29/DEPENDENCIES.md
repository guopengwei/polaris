# 实施依赖与精确文件锁

由 `tickets.json` 生成。拓扑层只说明前置关系，不表示同层都能并行；还必须检查 `conflicts.json` 和语义契约。需要决策的票不会因代码依赖完成而自动变为可领取。

| 拓扑层 | 工单 |
| --- | --- |
| 0 | [FE-01A](issues/01-fe-01a.md), [FE-01C](issues/03-fe-01c.md), [FE-02](issues/05-fe-02.md), [FE-04A](issues/07-fe-04a.md), [FE-04B](issues/08-fe-04b.md), [FE-05](issues/09-fe-05.md), [FE-06](issues/10-fe-06.md), [FE-08](issues/12-fe-08.md), [FE-10](issues/14-fe-10.md), [FE-11A](issues/15-fe-11a.md), [WF-01-A](issues/17-wf-01-a.md), [WF-03](issues/20-wf-03.md), [WF-05-SO](issues/25-wf-05-so.md), [WF-09](issues/33-wf-09.md), [WF-12-CONCURRENCY](issues/41-wf-12-concurrency.md), [WF-13-A](issues/43-wf-13-a.md), [WF-14](issues/45-wf-14.md), [PL-01](issues/46-pl-01.md), [PL-02A](issues/47-pl-02a.md), [PL-03](issues/49-pl-03.md), [PL-07](issues/55-pl-07.md), [PL-08A](issues/56-pl-08a.md), [PL-09](issues/58-pl-09.md), [PL-10](issues/59-pl-10.md), [PL-11](issues/60-pl-11.md), [SEC-01](issues/61-sec-01.md) |
| 1 | [FE-01B](issues/02-fe-01b.md), [FE-11B](issues/16-fe-11b.md), [WF-01-B](issues/18-wf-01-b.md), [WF-02](issues/19-wf-02.md), [WF-05-GA](issues/24-wf-05-ga.md), [WF-06](issues/26-wf-06.md), [PL-02B](issues/48-pl-02b.md), [PL-04A](issues/50-pl-04a.md), [PL-05](issues/53-pl-05.md), [PL-06](issues/54-pl-06.md), [PL-08B](issues/57-pl-08b.md) |
| 2 | [FE-01D](issues/04-fe-01d.md), [FE-03](issues/06-fe-03.md), [FE-07](issues/11-fe-07.md), [FE-09](issues/13-fe-09.md), [WF-04-PUB](issues/23-wf-04-pub.md), [WF-07](issues/27-wf-07.md), [WF-10-MODEL](issues/36-wf-10-model.md), [WF-12-FINALIZE](issues/42-wf-12-finalize.md), [PL-04B](issues/51-pl-04b.md), [PL-04C](issues/52-pl-04c.md) |
| 3 | [WF-04-ASSESS](issues/21-wf-04-assess.md), [WF-08-AI](issues/28-wf-08-ai.md), [WF-08-DS](issues/29-wf-08-ds.md), [WF-08-GA](issues/30-wf-08-ga.md), [WF-08-MTB](issues/31-wf-08-mtb.md) |
| 4 | [WF-04-DISC](issues/22-wf-04-disc.md) |
| 5 | [WF-08-TR](issues/32-wf-08-tr.md), [WF-10-SO](issues/38-wf-10-so.md), [WF-11](issues/40-wf-11.md) |
| 6 | [WF-10-DS](issues/34-wf-10-ds.md), [WF-10-GA](issues/35-wf-10-ga.md), [WF-10-MTB](issues/37-wf-10-mtb.md), [WF-10-TRANSLATE](issues/39-wf-10-translate.md), [WF-13-B](issues/44-wf-13-b.md) |

## 前置边

| 工单 | 必须先完成 |
| --- | --- |
| FE-01B | FE-01A |
| FE-01D | FE-01B, FE-01C |
| FE-03 | FE-01B |
| FE-07 | FE-01B, FE-05, FE-06, WF-05-SO |
| FE-09 | FE-11B |
| FE-11B | PL-09 |
| WF-01-B | WF-01-A |
| WF-02 | WF-01-A, PL-09 |
| WF-04-ASSESS | WF-04-PUB |
| WF-04-DISC | WF-04-ASSESS |
| WF-04-PUB | WF-03, PL-04A |
| WF-05-GA | WF-05-SO |
| WF-06 | WF-09 |
| WF-07 | WF-05-SO, WF-06 |
| WF-08-AI | WF-07, WF-09 |
| WF-08-DS | WF-07, WF-09 |
| WF-08-GA | WF-07, WF-09, WF-05-GA |
| WF-08-MTB | WF-07, WF-09 |
| WF-08-TR | WF-07, WF-09, WF-04-DISC |
| WF-10-DS | WF-10-SO, WF-08-DS |
| WF-10-GA | WF-10-SO, WF-08-GA |
| WF-10-MODEL | WF-06 |
| WF-10-MTB | WF-10-SO, WF-08-MTB |
| WF-10-SO | WF-07, WF-04-DISC, WF-10-MODEL |
| WF-10-TRANSLATE | WF-10-SO, WF-05-GA, PL-10 |
| WF-11 | WF-04-DISC |
| WF-12-FINALIZE | WF-12-CONCURRENCY, WF-01-B, WF-06 |
| WF-13-B | WF-13-A, WF-09, WF-01-A, WF-07, WF-08-GA, WF-08-DS, WF-08-TR, PL-08A |
| PL-02B | PL-01, PL-02A |
| PL-04A | PL-03, PL-09 |
| PL-04B | PL-04A, FE-02, WF-02 |
| PL-04C | PL-04A |
| PL-05 | PL-11, PL-09 |
| PL-06 | PL-09 |
| PL-08B | PL-11, PL-08A |

## 多票共享写路径

以下路径必须串行持有写锁。全量每对冲突在 `conflicts.json`；新增路径同样参与。只读/写交集为审查提醒，不能据此推断全部语义风险已覆盖。

| 路径 | 票 |
| --- | --- |
| `app/components/dashboard/trials/clinical-trial-results-experience.tsx` | FE-09, FE-11B |
| `app/components/documents/document-upload-panel.tsx` | FE-08, PL-04B |
| `app/components/guideline/CaregiverGuidelinesContent.tsx` | FE-05, WF-05-GA |
| `app/components/guideline/utils.tsx` | WF-05-GA, PL-04B |
| `app/lib/auth/auth.server.ts` | PL-04A, SEC-01 |
| `app/lib/case-refresh/workloads.ts` | WF-06, WF-13-B |
| `app/lib/env.server.ts` | PL-01, PL-02B, PL-04B |
| `app/lib/hooks/use-documents.ts` | FE-01B, FE-03 |
| `app/lib/hooks/use-foreground-task.ts` | FE-01A, FE-01B |
| `app/lib/hooks/use-support-queue-stream.ts` | FE-02, PL-04B |
| `app/lib/i18n/meta.ts` | FE-04A, PL-04B |
| `app/lib/i18n/root-fallback-copy.ts` | FE-04A, FE-04B |
| `app/lib/jobs/process-email-notifications.server.ts` | PL-04A, PL-04B |
| `app/lib/observability/redaction.ts` | PL-03, PL-04A |
| `app/lib/patient-workspace-presentation.ts` | FE-04A, FE-06 |
| `app/lib/services/case-refresh-retry.server.ts` | WF-02, WF-13-B |
| `app/lib/services/case-refresh.server.ts` | WF-02, WF-13-B |
| `app/lib/services/credits.server.ts` | PL-02A, PL-02B |
| `app/lib/services/deep-search-worker.server.ts` | WF-06, WF-13-B |
| `app/lib/services/document-actions.server.ts` | WF-02, PL-04B |
| `app/lib/services/document-retry-dispatch.server.ts` | WF-02, PL-04B |
| `app/lib/services/guideline-worker.server.ts` | WF-05-GA, WF-13-B |
| `app/lib/services/molecular-tumor-board.server.ts` | WF-06, WF-10-MODEL |
| `app/lib/services/patient-context.server.ts` | WF-01-A, WF-01-B, WF-13-B |
| `app/lib/services/patient-historical-deep-search.server.ts` | WF-06, WF-13-B |
| `app/lib/services/patient-snapshot-read.server.ts` | WF-01-A, WF-01-B |
| `app/lib/services/second-opinion-worker.server.ts` | WF-05-SO, WF-13-B |
| `app/lib/services/support-ai-report-translation.server.ts` | WF-05-GA, WF-05-SO, WF-10-TRANSLATE, PL-10 |
| `app/lib/services/support-patient-access.server.ts` | PL-04B, PL-06 |
| `app/lib/services/support-queue-analytics.server.ts` | PL-04A, PL-04B |
| `app/lib/services/trial-matching.worker.server.ts` | WF-06, WF-13-B |
| `app/lib/services/ux-analytics.server.ts` | PL-04A, PL-04B |
| `app/lib/utils/error-reporting.server.ts` | PL-03, PL-04A |
| `app/lib/utils/logger.server.ts` | PL-03, PL-04A |
| `app/middlewares/auth-guard.ts` | PL-04B, PL-06 |
| `app/root.tsx` | FE-11A, PL-04A |
| `app/routes/admin/cache.tsx` | FE-04A, PL-04B |
| `app/routes/admin/caregivers.$caregiverId.tsx` | FE-04A, PL-04B |
| `app/routes/admin/caregivers.tsx` | FE-04A, PL-04B |
| `app/routes/admin/operations.tsx` | FE-04A, WF-02 |
| `app/routes/admin/patients.$patientId.tsx` | FE-04A, PL-04B |
| `app/routes/admin/patients.tsx` | FE-04A, PL-04B |
| `app/routes/admin/users/index.tsx` | FE-04A, PL-04B |
| `app/routes/api/patient-actions.ts` | WF-02, PL-04B |
| `app/routes/api/support.translate-ai-report.ts` | WF-05-GA, WF-05-SO, PL-10 |
| `app/routes/auth/complete-profile.tsx` | FE-04A, PL-04B |
| `app/routes/auth/forget-password.tsx` | FE-04A, PL-04B |
| `app/routes/auth/reset-password.tsx` | FE-04A, PL-04B |
| `app/routes/auth/sign-in.tsx` | FE-04A, PL-04B |
| `app/routes/dashboard/biomarkers.tsx` | FE-04A, PL-04B |
| `app/routes/dashboard/deep-search.tsx` | FE-04A, PL-04B |
| `app/routes/dashboard/documents.$documentId.tsx` | FE-04A, PL-04B |
| `app/routes/dashboard/managed-patients.$proxyPatientId/biomarkers.tsx` | FE-04A, PL-04B |
| `app/routes/dashboard/managed-patients.$proxyPatientId/guidelines.tsx` | FE-04A, PL-04B |
| `app/routes/dashboard/managed-patients.$proxyPatientId/second-opinion.tsx` | FE-07, PL-04B |
| `app/routes/dashboard/managed-patients.$proxyPatientId/self-reports.tsx` | FE-04A, PL-04B |
| `app/routes/dashboard/messages.tsx` | FE-04A, PL-04B |
| `app/routes/dashboard/molecular-tumor-board.tsx` | FE-01B, FE-04A, PL-04B |
| `app/routes/dashboard/research-contribution.tsx` | FE-04A, FE-10, FE-11B, PL-04A, PL-04B |
| `app/routes/dashboard/second-opinion.tsx` | FE-04A, FE-07, PL-04B |
| `app/routes/dashboard/self-reports.tsx` | FE-04A, PL-04B |
| `app/routes/dashboard/support.patients.$patientId/_layout.tsx` | FE-04A, WF-02 |
| `app/routes/dashboard/support.patients.$patientId/deep-search.tsx` | FE-05, PL-04B |
| `app/routes/dashboard/support.patients.$patientId/research-contribution.tsx` | FE-10, PL-04A, PL-04B |
| `app/routes/dashboard/support.patients.$patientId/second-opinion.tsx` | FE-01B, FE-01D, FE-05, WF-05-SO, PL-04B |
| `app/routes/dashboard/support.patients.$patientId/summary.tsx` | FE-01B, FE-01D, WF-05-SO |
| `app/routes/dashboard/support.patients.$patientId/trials.tsx` | FE-01B, PL-04B |
| `app/routes/dashboard/support.queue.tsx` | FE-02, FE-04A, PL-04A, PL-04B |
| `app/routes/dashboard/support.tsx` | FE-04A, PL-04A |
| `app/routes/dashboard/trials.$nctId.tsx` | FE-04A, PL-04B |
| `app/routes/settings/account.tsx` | FE-04A, PL-04B |
| `app/routes/settings/password.tsx` | FE-04A, PL-04B |
| `biome.json` | FE-10, PL-09 |
| `config/architecture.json` | FE-11B, WF-02, PL-04A, PL-04B, PL-04C, PL-05, PL-06, PL-09 |
| `config/test-projects.json` | WF-13-B, PL-08A, PL-08B |
| `docs/architecture/adrs/foreground-command-observation.md` | FE-01C, FE-01D |
| `docs/architecture/clinical-lineage-compatibility.md` | WF-13-A, WF-13-B |
| `docs/development/testing-and-quality.md` | PL-07, PL-08A, PL-08B |
| `docs/reference/configuration.md` | PL-01, PL-02B |
| `package.json` | WF-14, PL-01, PL-07, PL-08A, PL-09, SEC-01 |
| `pnpm-lock.yaml` | WF-14, SEC-01 |
| `scripts/quality/check-architecture.mjs` | PL-06, PL-09 |
| `tests/analysis-lineage-legacy-reproduction.test.ts` | WF-13-A, WF-13-B |
| `tests/analysis-lineage.server.test.ts` | WF-13-A, WF-13-B |
| `tests/analysis-lineage.test.ts` | WF-13-A, WF-13-B |
| `tests/api.caregiver.queue.stream.test.ts` | PL-04A, PL-04B |
| `tests/architecture-guard.test.ts` | PL-06, PL-09 |
| `tests/auth-config.test.ts` | PL-04B, SEC-01 |
| `tests/auth.integration.test.ts` | PL-08B, SEC-01 |
| `tests/clinical-summary-request.test.ts` | FE-01C, FE-01D |
| `tests/credit-atomicity.server.test.ts` | PL-02A, PL-02B |
| `tests/credits-free-trial-limit.test.ts` | PL-02A, PL-02B |
| `tests/deep-search.worker.runtime.test.ts` | WF-08-DS, WF-13-B |
| `tests/document-upload-panel.test.tsx` | FE-08, PL-04B |
| `tests/drizzle-meta.test.ts` | PL-05, PL-11 |
| `tests/env-runtime-parity.test.ts` | PL-01, PL-02B |
| `tests/env.server.test.ts` | PL-01, PL-02B |
| `tests/error-reporting.server.test.ts` | PL-03, PL-04A, PL-04B |
| `tests/gemini-model-defaults.test.ts` | WF-10-MODEL, PL-01 |
| `tests/guideline.worker.runtime.test.ts` | WF-05-GA, WF-08-GA, WF-10-GA, WF-13-B |
| `tests/llm-jobs.dispatch.test.ts` | WF-06, WF-08-TR |
| `tests/log-redaction.test.ts` | PL-03, PL-04A |
| `tests/migrations-runtime.test.ts` | PL-08B, PL-11 |
| `tests/molecular-tumor-board.worker.test.ts` | WF-08-MTB, WF-10-MTB |
| `tests/new-llm-job-contract.test.ts` | WF-06, WF-13-B |
| `tests/observability-redaction.test.ts` | PL-03, PL-04A |
| `tests/patient-historical-actions.server.test.ts` | WF-02, WF-13-B |
| `tests/polling-adapter-contracts.test.tsx` | FE-01B, FE-01D |
| `tests/provider-diagnostics.test.ts` | PL-04C, SEC-01 |
| `tests/root-error-fallback.test.tsx` | FE-04A, PL-04A, PL-04B |
| `tests/schema-contract.test.ts` | PL-05, PL-08B, PL-11 |
| `tests/second-opinion-report.test.ts` | WF-05-SO, PL-04C |
| `tests/second-opinion.worker.runtime.test.ts` | WF-05-SO, WF-07, WF-10-SO, WF-13-B |
| `tests/support-second-opinion-poll-coverage.test.ts` | FE-01C, FE-01D |
| `tests/support-summary-refresh-contract.test.ts` | FE-01C, FE-01D |
| `tests/trial-candidate-assessment.view.test.tsx` | FE-09, FE-11B |
| `tests/trial-match-phase-modules.test.ts` | WF-03, WF-04-ASSESS, WF-04-DISC, WF-04-PUB |
| `tests/trial-matcher.engine.test.ts` | WF-03, WF-04-ASSESS, WF-04-DISC, WF-04-PUB, PL-04A |
| `tests/trial-matcher.timeout-recovery.test.ts` | WF-04-ASSESS, WF-04-DISC, WF-08-TR, PL-04A |
| `tests/trial-matcher.worker.test.ts` | WF-04-ASSESS, WF-04-DISC, WF-04-PUB, WF-08-TR, WF-13-B |
| `tests/utils/analysis-lineage-fixtures.ts` | WF-13-A, WF-13-B |
| `tests/utils/migration-runner.ts` | PL-08B, PL-11 |
| `tests/utils/test-env.ts` | PL-08B, PL-11 |
| `tests/worker-context-security.test.ts` | PL-03, PL-04A, PL-04C |
| `tests/worker-logger.redaction.test.ts` | PL-03, PL-04A, PL-04C |
| `tests/workers/ai/sweeper.test.ts` | FE-01C, WF-08-AI, PL-04C |
| `tests/workers/molecular-tumor-board/sweeper.test.ts` | WF-08-MTB, PL-04C |
| `vite.config.ts` | FE-11A, FE-11B, WF-14, PL-09 |
| `workers/ai/index.ts` | FE-01D, WF-08-AI, PL-04A |
| `workers/ai/sweeper.ts` | FE-01D, WF-08-AI, PL-04C |
| `workers/cleanup/index.ts` | PL-04A, PL-04C |
| `workers/deep-search/index.ts` | WF-08-DS, WF-10-DS, WF-13-B |
| `workers/doc/index.ts` | WF-06, WF-12-CONCURRENCY, WF-12-FINALIZE |
| `workers/guideline/handlers.ts` | WF-05-GA, WF-06, WF-13-B |
| `workers/guideline/index.ts` | WF-08-GA, WF-10-GA |
| `workers/guideline/prompts.ts` | WF-05-GA, WF-10-GA |
| `workers/guideline/retry.ts` | WF-08-GA, WF-10-GA |
| `workers/guideline/shared.ts` | WF-05-GA, WF-10-GA, WF-13-B |
| `workers/molecular-tumor-board/index.ts` | WF-08-MTB, WF-10-MODEL, WF-10-MTB, PL-04C |
| `workers/molecular-tumor-board/sweeper.ts` | WF-08-MTB, PL-04C |
| `workers/second-opinion/index.ts` | WF-05-SO, WF-07, WF-10-SO |
| `workers/second-opinion/jobs.ts` | WF-05-SO, WF-06, WF-07, WF-13-B |
| `workers/second-opinion/retry.ts` | WF-05-SO, WF-07, WF-10-SO |
| `workers/second-opinion/serialize.ts` | WF-05-SO, PL-04C |
| `workers/second-opinion/shared.ts` | WF-05-SO, WF-10-SO, WF-13-B |
| `workers/shared/llm-jobs/dispatch.ts` | FE-01D, WF-06, WF-08-TR |
| `workers/shared/llm-jobs/runtime.ts` | WF-06, WF-07, WF-08-TR, WF-13-B |
| `workers/shared/llm-jobs/sweeper.ts` | FE-01D, PL-04C |
| `workers/shared/llm-jobs/terminalizer.ts` | WF-07, WF-08-GA, PL-04C |
| `workers/shared/llm-jobs/types.ts` | WF-06, WF-07, WF-08-TR |
| `workers/shared/logger.ts` | PL-03, PL-04A |
| `workers/trial-matcher/assessment-batching.ts` | WF-03, WF-04-ASSESS |
| `workers/trial-matcher/assessment-phase.ts` | WF-04-ASSESS, WF-04-DISC |
| `workers/trial-matcher/checkpoint.ts` | WF-04-DISC, PL-04A |
| `workers/trial-matcher/engine.ts` | WF-03, WF-04-ASSESS, WF-04-DISC, WF-04-PUB, PL-04A |
| `workers/trial-matcher/index.ts` | WF-04-ASSESS, WF-04-DISC, WF-04-PUB, WF-08-TR, WF-13-B, PL-04A |
| `workers/trial-matcher/model-request.ts` | WF-10-SO, PL-04A |
| `workers/trial-matcher/ranking-publication.ts` | WF-03, WF-04-PUB |
| `workers/trial-matcher/registry-source.ts` | WF-04-DISC, WF-11 |
| `workers/trial-matcher/runner.ts` | WF-03, WF-04-ASSESS, WF-04-DISC, WF-04-PUB |
| `workers/trial-matcher/types.ts` | WF-04-ASSESS, WF-04-DISC, WF-04-PUB |
