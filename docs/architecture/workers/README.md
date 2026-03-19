# Worker Services

Polaris is composed of multiple specialized Cloudflare Workers. Each worker handles a specific domain of the application, communicating via Service Bindings, Queues, and shared storage (D1/R2/KV).

## Core Services
- **[App Worker](./app-worker.md)**: Main SSR application (React Router).
- **[API Worker](./api-worker.md)**: External REST API.

## Data Processing
- **[Document Worker](./doc-worker.md)**: Ingestion and OCR pipeline with context-aware de-duplication and PHI redaction.
- **[Exports Worker](./exports-worker.md)**: Bulk data export jobs.
- **[Cleanup Worker](./cleanup-worker.md)**: Maintenance and garbage collection.

## AI & Intelligence
- **[AI Worker](./ai-worker.md)**: General background AI tasks.
- **[Deep Search Worker](./deep-search-worker.md)**: Research agent.
- **[Guideline Worker](./guideline-worker.md)**: NCCN guideline matching.
- **[Second Opinion Worker](./second-opinion-worker.md)**: AI diagnostic review.
- **[Molecular Tumor Board Worker](./molecular-tumor-board-worker.md)**: Paired pathology/genomics deep research with credit gating.
- **[Trial Matcher Worker](./trial-matcher-worker.md)**: Clinical trial matching engine using a multi-phase asynchronous pipeline for scalability and progress tracking.
- **[PDF Worker](./pdf-worker.md)**: Asynchronous generation of professional medical PDF reports.
- **[Pro Reports Worker](./pro-reports-worker.md)**: Exclusive AI-powered reporting for Professional caregivers (HIS/EMR export, patient education).
- **AI Resilience**: All reasoning workers utilize a shared **Canonical LLM Job Runtime** and automated **Stuck-Job Sweepers** (logic in `workers/shared/llm-jobs/`) to ensure high availability and self-healing.

## Business Logic
- **[Notification Worker](./notification-worker.md)**: Email and push delivery.
- **[Payments Worker](./payments-worker.md)**: Stripe and credit logic.
- **[Payouts Worker](./payouts-worker.md)**: Reward distribution.
- **[Cohorts Worker](./cohorts-worker.md)**: Patient population segmentation.

## Observability
- **[Analytics Monitors](./analytics-workers.md)**: Cost and health tracking scripts.
