# Load Testing Playbook

This playbook validates Phase 6 reliability targets. It uses the lightweight Node-based load generator at `scripts/perf/loadtest.mjs`.

---

## Prerequisites
- The API worker must be reachable (local `wrangler dev`, staging, or production). When testing production, provision an API token that authorises document ingestion and pass it as `AUTH_BEARER_TOKEN`.
- Ensure downstream queues (DOCUMENT_QUEUE, AI_QUEUE) are healthy. The script does not verify queue consumers—monitor the `worker.pipeline` test or queue dashboards during the run.
- Increase the D1 write limit in staging if you plan to run the load test repeatedly; documents are created in bulk during the run.

---

## Running the Script

```bash
# Local example (targets http://127.0.0.1:8787 for 60s with 8 workers)
pnpm loadtest

# Staging example
TARGET_BASE_URL="https://polaris-api-staging.example.com" \
CONCURRENCY=24 \
DURATION_SECONDS=180 \
AUTH_BEARER_TOKEN="staging-service-token" \
pnpm loadtest
```

- `TARGET_BASE_URL` – base URL for the API worker (defaults to `http://127.0.0.1:8787`).
- `CONCURRENCY` – number of virtual workers issuing requests in parallel.
- `DURATION_SECONDS` – total runtime for each worker loop.
- `AUTH_BEARER_TOKEN` – optional bearer token forwarded as `Authorization: Bearer <token>`.

The script writes structured errors to stderr and prints a summary with success rate, average latency, and P95 latency to stdout. Capture these metrics and compare them to the SLO targets on the Polaris SLO dashboard.

---

## Post-run Clean-up
- Review the document ingestion queue to ensure all messages were processed.
- Delete generated documents if they are not required for follow-up analysis (`storageKey` is namespaced with `loadtest/`).
- Archive the run summary (stdout + dashboard screenshot) in the release artefacts directory to support the go/no-go decision.
