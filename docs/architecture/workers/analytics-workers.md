# Analytics Workers

**Files:** `workers/analytics/*.ts`

## Overview
A collection of specialized monitors that feed data into Cloudflare Analytics Engine. These are not a single monolithic worker but a set of scripts often triggered by Cron.

## Modules

### Cost Monitor (`cost-monitor.ts`)
- **Metric:** Estimated infrastructure cost.
- **Inputs:** Token usage (Gemini), Request counts (Workers), Storage (R2).
- **Output:** Alert if spending exceeds daily thresholds.

### Stream Monitor (`streaming-monitor.ts`)
- **Metric:** Reliability of streaming LLM responses.
- **Purpose:** Detects hanging streams or high latency.

### Doc Ingestion Monitor (`doc-ingestion-monitor.ts`)
- **Metric:** End-to-end success rate of the document pipeline.
- **Alerts:** Triggers if failure rate > 10% in a sliding window.
