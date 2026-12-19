# Polaris documentation

This directory describes the current system implemented by this repository.
Deployment records under `docs/validation/` identify which immutable version
actually reached an environment; current code documentation alone is not
deployment evidence. Start here instead of treating an implementation plan,
migration note, or old design document as current behavior.

## Read by task

| If you need to… | Read |
| --- | --- |
| Access the private v2 Care Space | [Private launch and current limitations](validation/neopolaris-private-2026-12-18.md) · [Account issuance](operations/deployment.md#private-account-issuance) |
| Review patient excerpts, labs, events and trials in v2 | [Labs, Timeline, guideline analysis and Record Assistant](product/insights.md) · [Local verification](validation/v2-insights-local-2026-12-19.md) |
| Rehearse with synthetic profiles | [Historical hosted demo](validation/neopolaris-demo-2026-12-18.md) · [Local rehearsal](operations/care-space-local.md) · [Verification and release gaps](validation/care-space-local-2026-12-17.md) |
| Review the December 16 merges and plan the next rollout | [Integration checks and release prerequisites](validation/clinical-workflow-integration-2026-12-16.md) · [Migrations 0101–0105](operations/database.md#workflow-and-report-migrations) |
| Understand Run all dependencies, trial screening latency and future-only activation | [Timing and release verification](validation/run-all-trial-screening-2026-12-03.md) · [Case Refresh](architecture/case-refresh.md) · [Activation procedure](operations/deployment.md#case-refresh-release-preparation-and-cutover) |
| Review the December 2 remediation and rollout | [Release verification](validation/code-review-release-2026-12-02.md) |
| Review the November architecture governance changes and release status | [Ticket results](../architecture-governance-2026-11-29/PROGRESS.md) · [Release verification](validation/architecture-governance-release-2026-11-30.md) |
| Determine source provenance for queued historical analyses | [Clinical lineage compatibility](architecture/clinical-lineage-compatibility.md) |
| Understand Summary dispatch recovery and authorized Second Opinion polling | [Foreground refresh decision](architecture/adrs/foreground-command-observation.md) |
| Check billing units and rollout values | [Billing configuration units](operations/billing-config-units.md) |
| Assess the auth dependency release gate | [Dependency triage](operations/dependency-security-triage.md) · [Account identity migration](operations/auth-account-identity-migration.md) |
| Understand the product and its safety boundary | [Product overview](product/overview.md) |
| Follow a patient, caregiver, clinician, proxy, uploader, or admin journey | [User journeys](product/user-journeys.md) |
| Understand the runtime and request/job flows | [Architecture overview](architecture/overview.md) |
| Apply the patient-workspace capability policy | [Patient-workspace access](architecture/patient-workspace-access.md) |
| Understand Reports and caregiver Queue read models | [Report and Queue read models](architecture/report-and-queue-read-models.md) |
| Find a Worker, queue, schedule, or binding | [Worker topology](architecture/workers.md) |
| Understand persistence and consistency | [Data and storage](architecture/data-and-storage.md) |
| Understand accepted sources, corrections and Patient Snapshot identity | [Clinical evidence and Patient Snapshots](architecture/clinical-evidence.md) |
| Understand LLM evidence, completeness and publication rules | [Clinical analysis contracts](architecture/clinical-analysis-contracts.md) |
| Understand clinical-date parsing, report dates and review prompts | [Clinical date handling](reference/clinical-date-handling.md) · [Report-date release verification](validation/report-date-selection-2026-12-03.md) |
| Review the trial matching performance rollout | [Trial performance release](validation/trial-matching-performance-2026-10-12.md) |
| Review the international clinical-date production deployment | [International clinical dates release](validation/international-clinical-date-production-release-2026-10-09.md) |
| Review clinical table dates, optional-date styling and sidebar count refresh | [Clinical table dates release](validation/clinical-table-date-production-release-2026-10-09.md) |
| Review timeline language consistency and preserved source translations | [Timeline language release](validation/timeline-language-production-release-2026-10-10.md) |
| Review automatic closure after date confirmation | [Date panel closure release](validation/clinical-date-panel-close-production-release-2026-10-09.md) |
| Review date-only confirmation and scoped recovery | [Clinical date confirmation release](validation/clinical-date-confirmation-production-release-2026-10-09.md) |
| Review document row overlap and continuation-page date findings | [Document row layout release](validation/document-row-layout-production-release-2026-10-09.md) |
| Review merged OCR date headers and source-checked date corrections | [Merged clinical dates release](validation/merged-clinical-date-production-release-2026-10-09.md) |
| Review Explore status consistency | [Completed analyses and trial PDFs](validation/explore-report-pdf-2026-12-04.md) · [October status release](validation/explore-status-production-release-2026-10-11.md) |
| Review automatic guideline selection | [Automatic guideline release](validation/automatic-guideline-production-release-2026-10-11.md) |
| Review interrupted diagnosis confirmation handling | [Diagnosis confirmation release](validation/diagnosis-confirmation-production-release-2026-10-10.md) |
| Understand patient self-service review and recovery | [Needs attention](architecture/patient-actions.md) |
| Review the Needs attention production deployment and verification | [Needs attention release](validation/patient-needs-attention-production-release-2026-10-08.md) |
| Review document review explanations and clinical-date guidance | [Document review UI release](validation/document-review-ui-production-release-2026-10-08.md) |
| Review document batches of five and processing-date placeholders | [Document batching release](validation/document-batching-production-release-2026-10-08.md) |
| Understand Case Refresh, currentness, review, and release activation | [Case Refresh](architecture/case-refresh.md) |
| Find canonical pages and compatibility redirects | [Routes and navigation](reference/routes-and-navigation.md) |
| Run the application locally | [Local development](development/local-development.md) |
| Choose and run verification | [Testing and quality](development/testing-and-quality.md) |
| Build accessible, localized, RTL-safe UI | [Accessibility and UI contracts](development/accessibility-and-ui.md) |
| Configure an environment | [Configuration reference](reference/configuration.md) |
| Review the Gemini 4 Hydrogen production rollout | [Hydrogen production release](validation/gemini-hydrogen-production-release-2026-11-14.md) |
| Review the Operations health correction | [Operations health release](validation/operations-health-production-release-2026-11-14.md) |
| Deploy staging or production | [Deployment](operations/deployment.md) |
| Change or operate D1 | [Database operations](operations/database.md) |
| Recover jobs or operate queues | [Runtime operations](operations/runtime.md) · [Document queue recovery verification](validation/document-queue-recovery-2026-12-03.md) |
| Recover interrupted Case Refresh planning | [Case Refresh planning recovery](operations/case-refresh-planning-recovery.md) |
| Coordinate clinical pipeline migrations or inventory retained artifacts | [Clinical pipeline rollout and historical inventory](operations/clinical-pipeline-audit-rollout.md) |
| Provision report fonts and regenerate PDF presentations | [Report PDFs](operations/report-pdf.md) |
| Recover October 14 review inconsistencies and audit retained professional artifacts | [Review recovery procedures](operations/codebase-review-recovery.md) |
| Review October 12 production deployment | [Code review production release](validation/code-review-production-release-2026-10-12.md) |
| Review October 12 remediation and rollout constraints | [Code review remediation](validation/code-review-remediation-2026-10-12.md) |
| Review the campaign export staging cron fix | [Campaign export recovery](validation/campaign-export-recovery-staging-2026-10-12.md) |
| Roll out caregiver Manage and professional workflows | [Caregiver Manage rollout](operations/caregiver-manage-rollout.md) |
| Review the Analytics retirement and production release evidence | [Analytics retirement validation](validation/analytics-worker-retirement-2026-08-28.md) |
| Understand or operate Molecular Tumor Board reports | [Molecular Tumor Board](molecular-tumor-board.md) |
| Check Gemini Google Search for Molecular Tumor Board | [December 4 deployment and release preparation](validation/mtb-gemini-search-2026-12-04.md) |
| Review the structured MTB local implementation checks and rollout limits | [Structured MTB local validation](validation/mtb-structured-result-local-2026-10-15.md) |
| Review the structured MTB staging and production deployment | [Structured MTB production release](validation/mtb-structured-result-production-release-2026-10-16.md) |
| Review the August 28–29 stabilization and production evidence | [Two-day stabilization validation](validation/production-stabilization-2026-08-28-29.md) |
| Review the full UX remediation evidence | [UX remediation validation](validation/ux-remediation-2026-08-30.md) |
| Review the production UX deployment and hotfix | [Production UX deployment](validation/production-ux-remediation-deployment-2026-08-30.md) |
| Review the production journey/Reports/Queue deployment | [Production journey and UX deployment](validation/production-journey-ux-remediation-deployment-2026-08-30.md) |
| Review the patient advanced-report access hotfix | [Production patient report access hotfix](validation/production-patient-report-access-hotfix-2026-08-30.md) |
| Review the durable job-dispatch production release | [Production durable job dispatch deployment](validation/production-durable-job-dispatch-deployment-2026-08-30.md) |
| Review the analysis source-label production release | [Production analysis source-label removal](validation/production-analysis-source-label-removal-2026-09-04.md) |
| Review the Case Refresh production cutover, rollback, fixes, and soak baseline | [Production Case Refresh cutover](validation/production-case-refresh-cutover-2026-09-05.md) |
| Check the document Workflow scheduling and extraction rollout | [Document Workflow validation](validation/document-workflows-2026-12-02.md) |
| Review trial provider timeout recovery | [Trial provider recovery](validation/trial-provider-recovery-production-2026-10-11.md) |
| Review the October 14 codebase fixes and deployment | [Codebase review production release](validation/codebase-review-production-release-2026-10-14.md) |
| Review the 35 clinical pipeline audit fixes and deployment | [Clinical pipeline audit production release](validation/clinical-pipeline-audit-production-release-2026-10-14.md) |
| Work on Trial Candidate Assessments | [Trial Candidate Assessment](trial-candidate-assessment.md) |
| Validate the trial-results UI | [Clinical Trial Results Experience](clinical-trial-results-experience.md) |
| Use repository-specific agent workflows | [Agent documentation](agents/README.md) |

The domain glossary is [`CONTEXT.md`](../CONTEXT.md). It defines clinical
terms, not implementation details.

## Documentation classes

Polaris documentation has four classes. The class determines whether a file
may be used as evidence for current behavior.

1. **Current system documentation** — the product, architecture, development,
   operations, reference, and active feature documents linked above.
2. **Domain language** — `CONTEXT.md`, which is the source of truth for product
   terminology and safety-sensitive wording.
3. **Research and validation evidence** — `research/` and `validation/`. These
   support decisions but do not define the implementation.
4. **Historical delivery records** — `superpowers/specs/` and
   `superpowers/plans/`. These explain the intent at the time they were written.
   They are not current-system documentation; confirm every claim in code and
   current docs.

## Sources of truth

Documentation explains behavior; it does not replace executable
configuration. When sources disagree, use this order and correct the docs:

| Concern | Authoritative source |
| --- | --- |
| Package commands and tool versions | `package.json`, `pnpm-lock.yaml` |
| Routes | `app/routes.ts`, then modules under `app/routes/` |
| Canonical URL builders | `app/lib/routes.ts` |
| Reports and Queue read models | `app/lib/services/report-index.server.ts`, `app/lib/services/support-queue.server.ts` |
| Patient-workspace authorization | `app/lib/services/patient-workspace-access.server.ts` |
| Database shape | `app/lib/database/schema.ts`, then `drizzle/` migrations |
| Worker names, bindings, queues, schedules, and environment overrides | `wrangler*.jsonc` |
| Deployment order | `scripts/deploy-all-workers.mjs` |
| Variables and secret inventory | `config/env.manifest.json` |
| Secret-to-Worker mapping | `secrets[].targets` in `config/env.manifest.json` |
| Runtime behavior | implementation under `app/` and `workers/` |
| PDF font assets | `config/pdf-fonts.json`, `scripts/pdf/prepare-fonts.mjs`, then the environment's R2 objects |
| Domain terms | `CONTEXT.md` |

## Keeping docs current

Update documentation in the same change when behavior, configuration, or an
operator procedure changes.

- Link to executable sources instead of copying large schemas or variable
  lists.
- Put durable system behavior in architecture docs and step-by-step human
  actions in operations docs.
- Put feature-specific contracts beside the feature docs only when they are
  too detailed for the architecture overview.
- Add dated plans to `superpowers/plans/`; never promote a plan to current
  documentation without reconciling it with the implementation.
- Prefer one canonical page. Keep an old path only as a short relocation note.
- Test commands before publishing them and use explicit `--env staging` or
  remote flags for any command that could reach Cloudflare resources.
