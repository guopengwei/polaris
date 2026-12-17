# Document Workflow validation, December 2, 2026

The feature branch starts at the deployed Flash revision `0accebce`. The document Worker can run ordinary new PDF, PNG and JPEG uploads independently. Workflow admission defaults to zero. The native PDF pilot has its own gate and defaults to disabled. Migration 0096 must precede deployment. See the [runtime runbook](../operations/runtime.md) and the [release procedure](../operations/deployment.md).

## Deployed release

On December 2, 2026, the [release workflow](https://github.com/guopengwei/polaris/actions/runs/46991394319) deployed commit `59a85569511075bd87fc7b8eaf87aa1e46c41162` to staging and production. It applied additive D1 migration 0096 in both environments, deployed 19 Worker versions per environment, and recorded the signed manifests and rollback baselines. Both databases reported zero pending migrations after deployment.

| Environment | Active app version | Active document Worker version |
| --- | --- | --- |
| Staging | `87138e31-2c12-4ddb-bc83-d9c06eb2262d` | `14d28a3b-fdf5-4e11-b5f2-20f0d93ac985` |
| Production | `9a9876ca-2696-43db-b644-560a4e0e7079` | `7305b16c-c405-44ed-8791-2b5caa558c27` |

Cloudflare reported 100% traffic on each listed version. The public revision endpoints returned the deployed SHA and both sign-in pages returned HTTP 200. The staging browser suite passed 48 tests and skipped 20. [Staging revision](https://polaris-app-staging.dpathsg.workers.dev/polaris-revision.json) · [Production revision](https://polaris.dpath.ai/polaris-revision.json)

Wrangler confirmed the registered `DocumentIngestionWorkflow` class on both document Workers. The staging instance `document-release-59a85569-probe-g1` completed the eligibility step against remote D1. Its synthetic job ID had no matching row, so the run ended before extraction. Production admissions remain at zero and the native PDF pilot is disabled. Real-provider latency, cost and clinical quality remain open before cohort expansion.

## Scheduling and transfer

The bundled staging Worker ran in local workerd with disposable Workflows, D1, R2 and an instrumented synthetic provider. In the staggered pair, A's first transcription call stayed open for 180 seconds and B arrived nine seconds later. Times below are milliseconds from durable acceptance. Ready was polled every 250 ms.

| Case | Documents | Useful work p50 / p95 | Observed Ready | Provider generation calls |
| --- | ---: | ---: | --- | ---: |
| Staggered pair | 2 | 28 / 80 | A 180209, B 374 | 2 per document |
| Burst with five available slots | 5 | 28 / 60 | p50 404, p95 406 | 2 per document |
| 50 MiB upload | 1 | 60 / 60 | 363 | 2 |

Percentiles use nearest rank. No job timed out in these eight synthetic runs. The upload endpoint received all 52,428,800 bytes in chunks. The large input exercised transfer and local runtime memory behavior. The synthetic provider did not decode the file. Remote Worker CPU, memory and provider billing still require staging measurements.

## Recovery and quality

The D1 tests cover lost launch acknowledgements, duplicate starts, capacity expiry, 429 retry hints, exhausted 524s, credential failure, a disabled external-processing gate, corrupt or reused transcription, and a response arriving after archival. Additional regressions cover an upload-attempt receipt write failing after payment, stale retry and failure callbacks, and downstream repair after publication.

The fixture command generates ten synthetic PDFs, checks every native-routing decision and makes no provider calls. The live modes compare the deployed model settings, the native pilot, lower Flash thinking effort, and Flash structured extraction separately. Each uses the same inputs and scores dates, values, units, redaction, repeated negative findings and review routing. Results report call statuses, counts, and extraction timings. Set the contracted input and output prices per million tokens through `DOCUMENT_BENCHMARK_USD_PER_MILLION` to include cost, keyed by exact model name. A missing rate yields a null cost.

```sh
pnpm exec tsx scripts/perf/document-quality.mjs fixtures
# With an approved synthetic GEMINI_API_KEY, run each policy on the same corpus.
pnpm exec tsx scripts/perf/document-quality.mjs baseline 3
pnpm exec tsx scripts/perf/document-quality.mjs low-thinking 3
pnpm exec tsx scripts/perf/document-quality.mjs faster-facts 3
pnpm exec tsx scripts/perf/document-quality.mjs native 3
```

The production dependency audit passed after patching React Router to 7.18.5 and ws to 8.23.0. Staging secret inventory confirmed the document Worker has a Gemini credential configured. The local benchmark environment has no provider credential. Provider-backed scores, cost, staging load, representative clinical-review latency and production cohort evidence remain outstanding. Use those results to calibrate the provisional 12-minute deadline and the initial two-slot capacity before expansion.

## Release preflight

Wrangler packaged the document Worker with both environment bindings. The graph dry run discovered all deployment targets. The local build, typecheck, frozen dependency installation and schema checks passed. Read-only D1 inventory showed only migration 0096 outstanding on staging. This workstation has no local `.dev.vars`. Production secret-name inventory matched the manifest for both affected Workers. Staging has the Gemini credential and omits the intentionally disabled OpenAI and Stripe credentials. These checks did not apply a migration or deploy a Worker.

The release candidate includes implementation commits `9971fe67` and `ced81b4a`. The full local suite passed 3,523 tests with three skipped. The focused suite passed 36 checks covering Workflow execution, native PDF routing and binary ingestion. The release targets staging and production with Workflow admission at zero and the native PDF pilot disabled.

The [initial release run](https://github.com/guopengwei/polaris/actions/runs/46990132743) stopped at the route budget before staging. Grouping shared navigation icons and admin dashboard icons brought all six measured routes within the existing limits. The local production build measured 219.7 KiB of gzipped JavaScript for Assistant and 219.5 KiB for the admin dashboard.
