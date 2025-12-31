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

## Error reporting

Application code reports critical exceptions with `reportError(message, error, context?)`.

- Source: `app/lib/utils/error-reporting.server.ts`
- Context is scrubbed via `redactForLogging` before it is logged (avoid adding PHI).
- Operational hint: when debugging best-effort flows (email sends, i18n dictionary loads),
  search logs for `operation` values like `sendVerificationEmail`,
  `sendPasswordResetEmail`, or `loadI18nDictionary`.
