# Load Testing

Polaris includes a lightweight load test runner for the document ingestion entrypoint.

## What it does

- Sends `POST` requests to `TARGET_BASE_URL/v1/documents` for a fixed duration.
- Records success/failure counts plus average and p95 latency.

## Usage

Start a local server (Wrangler defaults to `http://127.0.0.1:8787`), then run:

```bash
pnpm loadtest
```

### Configuration

The runner is controlled via environment variables:

- `TARGET_BASE_URL` (default: `http://127.0.0.1:8787`)
- `DURATION_SECONDS` (default: `60`)
- `CONCURRENCY` (default: `8`)
- `AUTH_BEARER_TOKEN` (optional; sent as `Authorization: Bearer …`)

Example:

```bash
TARGET_BASE_URL=http://127.0.0.1:8787 DURATION_SECONDS=30 CONCURRENCY=4 pnpm loadtest
```

## Safety notes

- Prefer running against local or staging environments.
- If you point this at a deployed environment, it can enqueue background work and incur
  database/AI/provider costs.
