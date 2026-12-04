# Report-date selection, December 3, 2026

When a document has one clear report date, Polaris uses it for findings that have no date of their own. A biopsy or addendum with its own date keeps that date. Conflicting report dates can still require review. The rule runs on upload and reprocessing. [Clinical date handling](../reference/clinical-date-handling.md)

## Document workflow verification

A synthetic upload contained a registration date of February 13, a biopsy on February 14 and a report date of February 18. The test provider proposed the registration date for an undated hemoglobin result. Processing saved February 18 for the report and hemoglobin, kept February 14 for the biopsy, and marked the document Ready after one structured extraction call. [Workflow regression](../../tests/document-execution-workflow.test.ts)

All 166 tests in the focused local run passed, covering report-date selection, document processing, uploads, on-demand full text and clinical snapshot updates. [Date selection](../../tests/structured-extraction.report-date.test.ts) · [Upload](../../tests/api.documents.upload.proxy.test.ts) · [Full text](../../tests/api.documents.markdown.test.ts) · [Snapshots](../../tests/clinical-pipeline/document-snapshot.test.ts)

## Release checks

The release ran against `28fa03ec592f40ce6a098339e8699fa164290f7c`. The full suite passed 3,622 tests and skipped three. Lint, the build budget, repository hygiene and the production dependency audit also passed. [Commit](https://github.com/guopengwei/polaris/commit/28fa03ec592f40ce6a098339e8699fa164290f7c) · [Release run](https://github.com/guopengwei/polaris/actions/runs/47256583913)

The staging browser suite passed 48 checks and skipped 20. It checked the deployed revision before and after exercising the synthetic patient, caregiver and administrator accounts. [Staging browser run](https://github.com/guopengwei/polaris/actions/runs/47256583913/job/144791394325)

## Deployment and live verification

Production deployment completed at 7:27 p.m. Pacific on December 3. The release recorded signed manifests and rollback baselines for both environments. Both D1 databases reported zero pending migrations. The release changed document processing code and required no changes to bindings, secrets or feature flags. [Staging deployment](https://github.com/guopengwei/polaris/actions/runs/47256583913/job/144789332958) · [Production deployment](https://github.com/guopengwei/polaris/actions/runs/47256583913/job/144792312833)

A separate Cloudflare check matched all 19 active Worker versions in each environment to its signed manifest. Every version served 100% of its Worker's traffic.

| Environment | App Worker version | Document Worker version |
| --- | --- | --- |
| Staging | `1b838476-d49c-4255-9aa3-92f2982d1c78` | `d07792ac-98de-4822-8a8a-f0985e0566d7` |
| Production | `54b52bb7-e66b-4fa9-b122-9d3d63b3816f` | `84b7575a-21cc-4f2b-b7b7-5f60a4f9c79d` |

Both public revision endpoints returned the deployed commit. Sign-in returned HTTP 200 in both environments. Unauthenticated requests to the dashboard, documents page and document full-text endpoint returned HTTP 401. The production Gemini proxy returned healthy. The date-selection check used the synthetic upload described above. Existing documents use the new rule when reprocessed. [Staging revision](https://polaris-app-staging.dpathsg.workers.dev/polaris-revision.json) · [Production revision](https://polaris.dpath.ai/polaris-revision.json)
