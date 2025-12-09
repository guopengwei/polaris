# Monitoring & Observability

Polaris uses Cloudflare Analytics Engine and Logs for observability.

## Key Metrics

*   **`doc.gemini_extraction`**: Latency and success rate of document OCR.
*   **`doc.guideline_analysis`**: NCCN guideline matching performance.
*   **Queue Depth**: Monitoring backlog in `polaris-documents` and `polaris-ai-tasks`.

## Alerts

Alerts are configured to trigger on:
*   Queue processing failures > 10%
*   Worker exceptions (captured via `reportError`)
