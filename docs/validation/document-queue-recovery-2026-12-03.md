# Document queue recovery, December 3, 2026

An interrupted transcription left an upload in Processing for more than 30 minutes. The first Worker had disconnected, and its claim still prevented another Worker from picking up the job. New queue attempts renew their claim every 30 seconds. If those renewals stop, another Worker can take over two minutes after the last successful renewal. The one-minute recovery sweep can also re-enqueue an ordinary upload after expiry. Queue delivery and extraction take additional time. [Runtime operations](../operations/runtime.md#documents)

Claims already held by the previous Worker keep their original 30-minute window. Migration 0100 adds the lease expiry and makes the last failed attempt update the current document and any active recovery batch together. [Database operations](../operations/database.md#document-queue-leases-0100)

## Recovery checks

The queue regression tests exercised native redelivery and the scheduled recovery path. Both completed the original job and settled a one-credit reservation once. When all attempts were exhausted, the job reached Failed and its credit was refunded once. A simulated storage error during that transition preserved the reservation until redelivery finished it. A newer document job kept its status when an older attempt failed. [Queue and billing regressions](../../tests/clinical-pipeline/document-attempts.test.ts)

In a local workerd run, a synthetic transcription stayed open for 124 seconds. The sweep left it alone, and a duplicate delivery deferred for 116 seconds. The original attempt reached Ready with one transcription and one structured extraction.

A second local run terminated the Worker process during a synthetic transcription, after its first renewal. The replacement Worker used the same persisted D1 database and R2 object. A sweep before expiry left the job alone. A sweep invoked at expiry re-enqueued it 118 seconds after the interruption, and the queue consumer brought the same document to Ready on attempt two.

## Release checks

The release tested `2e68af033510a6b7076b110b444eb02baba39163`. The full suite passed 3,630 tests and skipped three. Lint, the build budget, repository hygiene and the production dependency audit also passed. [Commit](https://github.com/guopengwei/polaris/commit/2e68af033510a6b7076b110b444eb02baba39163) · [Test run](https://github.com/guopengwei/polaris/actions/runs/47273948498/job/144843040402) · [Release run](https://github.com/guopengwei/polaris/actions/runs/47273948498)

The staging browser suite passed 48 checks and skipped 20 against the deployed revision. [Browser run](https://github.com/guopengwei/polaris/actions/runs/47273948498/job/144848775406)

## Production rollout

Production deployment completed at 9:48 p.m. Pacific on December 3. Both environments applied migration 0100. Direct D1 checks found the lease column, the interruption trigger and the migration record in each database, with zero pending migrations. [Staging deployment](https://github.com/guopengwei/polaris/actions/runs/47273948498/job/144846872088) · [Production deployment](https://github.com/guopengwei/polaris/actions/runs/47273948498/job/144849475338)

All 19 Worker versions in each environment matched its signed release manifest and served 100% of their respective traffic. Cloudflare confirmed the one-minute schedule and reported the following successful document Worker invocations between deployment and the live check.

| Environment | App Worker version | Document Worker version | Successful scheduled invocations |
| --- | --- | --- | --- |
| Staging | `cdfef5bd-ea5e-4550-97d8-2a01316a1331` | `0fe4ea56-d397-40e6-a643-b53af382d73c` | 3 of 3 |
| Production | `abb4f45c-cd87-4925-a43a-006109559c0b` | `c2abfa4b-44db-498e-a938-c843a6d81934` | 4 of 4 |

Both public revision endpoints returned the deployed commit. Sign-in returned HTTP 200 in each environment, and the documents dashboard and full-text endpoint required authentication. The production Gemini proxy also returned healthy. [Staging revision](https://polaris-app-staging.dpathsg.workers.dev/polaris-revision.json) · [Production revision](https://polaris.dpath.ai/polaris-revision.json)
