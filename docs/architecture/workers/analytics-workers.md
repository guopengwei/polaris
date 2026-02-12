# Analytics Workers

**Files:** `workers/analytics/*.ts`

## Overview
A collection of specialized monitors that feed data into Cloudflare Analytics
Engine. These are not a single monolithic worker but a set of scripts often
triggered by Cron.

## Modules

### Cost Monitor (`cost-monitor.ts`)
- **Metric:** Estimated infrastructure cost.
- **Inputs:** Token usage (Gemini), request counts (Workers), storage (R2).
- **Output:** Alert if spending exceeds configured thresholds.
- **Phase 3 hardening:** emits monitor query-failure alerts.

### Stream Monitor (`streaming-monitor.ts`)
- **Metric:** Reliability of streaming LLM responses.
- **Purpose:** Detects hanging streams or high-latency/high-payload responses.
- **Phase 3 hardening:** alerts when Analytics SQL parsing/query execution
  fails.

### Doc Ingestion Monitor (`doc-ingestion-monitor.ts`)
- **Metric:** End-to-end success rate of the document pipeline.
- **Alerts:** Triggers if failure rate exceeds threshold in a sliding window.
- **Phase 3 hardening:** alerts when Analytics SQL parsing/query execution
  fails.

### Queue Reliability Monitor (`queue-reliability-monitor.ts`)
- **Metric:** Queue execution reliability + retry pressure.
- **Alerts:** Triggers when queue failure rate exceeds threshold or max retry
  attempts cross configured limits.
- **Phase 3 hardening:** emits monitor query-failure alerts and queue hotspots
  in alert context.

### Smoke Monitor (`smoke-monitor.ts`)
- **Metric:** `analytics.synthetic_smoke`
- **Purpose:** Dedicated scheduled worker for non-production write/query smoke
  verification.
- **Implementation detail:** Core probe logic lives in `smoke-check.ts`.
- **Ops defaults:** disabled in production, enabled in staging/development via
  wrangler env overrides.
