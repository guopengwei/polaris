# AI Worker

**Entry Point:** `workers/ai/index.ts`

## Overview
The AI Worker handles general-purpose background AI tasks that are too slow for the request-response cycle but don't fall into specialized categories like Guidelines or Deep Search.

## Responsibilities
- **Summarization:** Generating summaries of long documents or patient histories.
- **Chat Support:** (Optionally) handling complex assistant queries that require long context windows.
- **Context Aggregation:** Building the prompt context from multiple patient records.
- **Lifecycle Management**: Uses the **Canonical LLM Job Runtime** (`llm_jobs`) for state tracking and is protected by the **Stuck-Job Sweeper**.

## Queues
- **Consumer:** `polaris-ai-tasks`
- **AI Resilience:** Stuck AI tasks are automatically detected and re-queued via `ai/sweeper.ts`.
- **Telemetry:** Records `queue.job` metrics to the Analytics Engine for reliability tracking.

## Architecture
It uses the `LLM_CACHE` (KV) to store and retrieve model responses, reducing costs and latency for repeated queries.
