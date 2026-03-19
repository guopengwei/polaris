# Polaris System Architecture

## Overview

Polaris is a multi-worker Cloudflare application designed for healthcare patient management. It relies on edge computing for low latency and high scalability.

User-facing copy refers to the generic "AI" assistant; the stack currently uses
Google Gemini (via `@google/genai`) for model execution.

## Core Components

### 1. Cloudflare Workers
The backend logic is distributed across several micro-workers:

*   **`app`**: The primary entry point. Handles server-side rendering (SSR) of the React Router frontend, user-facing API routes, and pricing/credit management (dedicated `/pricing` route). Now includes **Proxy Patient** dashboard routes (`/dashboard/proxy/:id/*`) which mirror the patient experience for caregiver-managed records.
*   **`api`**: A dedicated REST API worker for external integrations. Includes endpoints for proxy patient management.
*   **`doc`**: Handles document ingestion. It retrieves binaries from R2, performs OCR via Gemini, and extracts structured data (biomarkers, timeline events, clinical implications, and report dates) using an intelligent, context-aware de-duplication strategy and on-the-fly PHI redaction. Supports billing redirection for proxy patient uploads.
*   **`ai`**: Processes background AI tasks like summarization and deep search. Uses **Gemini 3.1 Pro** with tuned thinking levels for optimal reasoning balance.
*   **`molecular-tumor-board`**: Runs comprehensive analysis across paired pathology and genomics reports using **Gemini 3.1 Pro** with Google Search grounding. Uses a two-pass generation strategy (structured extraction + narrative) and enforces automated quality checks before finalizing reports.
*   **`notification`**: Manages email delivery and push notifications.
*   **`payments` / `payouts`**: Handles Stripe integrations and reward logic.
*   **`trial-matcher`**: Matches patients to clinical trials using a multi-phase asynchronous pipeline (`search`, `assess`, `finalize`) with KV checkpointing for scalability and progress tracking.
*   **`second-opinion`**: Generates AI-powered second opinions based on the latest patient data snapshot, supporting custom focus questions and standalone execution (decoupled from baseline guideline runs).
*   **`pdf`**: Asynchronously generates professional medical PDF reports for all AI analysis results using `@react-pdf/pdfkit` with support for global languages (CJK) and structured clinical formatting.
*   **`pro-reports`**: Exclusive to **Professional caregivers**. Generates HIS/EMR-ready clinical data and plain-language patient education reports using **Gemini 3-Flash**.
*   **`analytics` (Monitors)**: Specialized workers (Cost, Stream, Queue) that query the Analytics Engine to trigger operational alerts.
*   **AI Resilience (LLM Job Runtime & Sweepers)**: A shared system for managing background AI task lifecycles. reasoning workers (MTB, Trials, Guidelines, Second Opinion, AI, Pro Reports) use a canonical `llm_jobs` table for state tracking. Scheduled **Stuck-Job Sweepers** automatically detect and re-queue tasks that have stalled or become stuck in 'queued' or 'processing' states, ensuring self-healing and high reliability.

### 2. Data Storage

*   **D1 (SQLite)**: The primary relational database. Stores user data, patient records, metadata, and app state. Automated query metrics are emitted to the Analytics Engine.
*   **R2 (Object Storage)**: Stores raw document binaries (PDFs, Images) and generated assets. Automated operation metrics are emitted to the Analytics Engine.
*   **KV (Key-Value Store)**: Used for high-speed caching, particularly for LLM responses (encrypted) and session data.
*   **Analytics Engine**: High-cardinality event store for operational metrics (`http.request`, `queue.job`, etc.). Used by monitor workers for cost and reliability tracking.

### 3. Asynchronous Processing (Queues)
Polaris uses Cloudflare Queues to decouple heavy processing from the user request loop:

*   `polaris-documents`: Triggers the `doc` worker for processing new uploads.
*   `polaris-ai-tasks`: Offloads complex reasoning tasks.
*   `polaris-notifications`: Ensures reliable delivery of emails.
*   `polaris-molecular-tumor-board`: Executes tumor board runs from the dashboard action.
*   `polaris-trials`: Clinical trial matching assessments.
*   `polaris-second-opinion`: Synthesizing second opinion reports.
*   `polaris-report-pdf`: Generating professional PDF reports.
*   `polaris-pro-reports`: Generating HIS/EMR clinical data and patient education reports.

## Diagram

```mermaid
graph TD
    User[User / Client] -->|HTTPS| AppWorker[App Worker (SSR)]
    User -->|API| APIWorker[API Worker]
    
    AppWorker --> D1[(D1 Database)]
    AppWorker --> KV[(KV Cache)]
    AppWorker --> Queue[Cloudflare Queues]
    
    Queue --> DocWorker[Doc Worker]
    Queue --> AIWorker[AI Worker]
    Queue --> TumorBoardWorker[Molecular Tumor Board Worker]
    Queue --> TrialMatcherWorker[Trial Matcher Worker]
    Queue --> PDFWorker[PDF Worker]
    Queue --> ProReportsWorker[Pro Reports Worker]
    
    DocWorker --> R2[(R2 Storage)]
    DocWorker --> D1
    DocWorker --> GeminiFlash[Gemini (gemini-3-flash-preview)]
    
    AIWorker --> D1
    AIWorker --> GeminiPro[Gemini (gemini-3.1-pro-preview)]
    
    TumorBoardWorker --> D1
    TumorBoardWorker --> GeminiPro[Gemini (gemini-3.1-pro-preview)]
    
    TrialMatcherWorker --> D1
    TrialMatcherWorker --> KV
    TrialMatcherWorker --> GeminiFlash[Gemini (gemini-3-flash-preview)]
    TrialMatcherWorker --> GeminiPro[Gemini (gemini-3.1-pro-preview)]

    PDFWorker --> R2
    PDFWorker --> D1

    ProReportsWorker --> D1
    ProReportsWorker --> R2
    ProReportsWorker --> GeminiFlash[Gemini (gemini-3-flash-preview)]

    %% Observability
    AppWorker -.-> AE[(Analytics Engine)]
    DocWorker -.-> AE
    AIWorker -.-> AE
    D1 -.->|Auto-metrics| AE
    R2 -.->|Auto-metrics| AE
    
    AE --- MonitorWorkers[Analytics Monitor Workers]
    MonitorWorkers -->|Alerts| Admin[Platform Admin]
```
