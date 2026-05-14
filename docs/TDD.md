# Technical Design Document (TDD): Polaris

## 1. Architecture Overview
Polaris is built as a modern, serverless monorepo application. It leverages a microservices-inspired edge architecture using **Cloudflare Workers**. The main web application is built with **React Router v7** (formerly Remix) and rendered on the edge, while heavy backend processing is distributed across specialized worker queues and services.

**Key Technologies:**
- **Frontend Framework:** React 19, React Router v7 (Vite-based build).
- **Styling & UI:** TailwindCSS v4, Radix UI, Shadcn/ui components.
- **Backend Environment:** Cloudflare Workers.
- **Database & ORM:** Cloudflare D1 (SQLite), Drizzle ORM.
- **Authentication:** Better Auth.
- **Storage & Assets:** Cloudflare R2 (for PDFs, document images, and avatars).
- **Message Queues:** Cloudflare Queues for asynchronous processing.
- **AI/LLM Integrations:** Google Gemini (via `@google/genai` and `@ai-sdk/google`) primarily `gemini-3.1-pro-preview` and `gemini-3-flash-preview`.

## 2. Infrastructure & Workers
To ensure high availability and prevent single points of failure, the backend is split into multiple dedicated Cloudflare Workers, defined by individual `wrangler.*.jsonc` files:

1. **`wrangler.api.jsonc`**: Main API Gateway handling synchronous HTTP requests from the frontend.
2. **`wrangler.doc.jsonc` / `wrangler.pdf.jsonc`**: Handles document ingestion, parsing, OCR, and PDF rendering.
3. **`wrangler.gemini-proxy.jsonc`**: Acts as a proxy for Gemini LLM requests to manage rate limits and API keys securely.
4. **`wrangler.ai.jsonc`**: General AI orchestration for smaller NLP tasks.
5. **`wrangler.payments.jsonc` & `wrangler.payouts.jsonc`**: Stripe webhook handling, subscription management, and credit ledgers.
6. **`wrangler.notifications.jsonc`**: Dispatches system alerts, email notifications (via Cloudflare Email), and user toasts.

### 2.1 Core Clinical Intelligence Workers
Heavy AI analysis is delegated to distinct queues and worker deployments to maintain strict separation of concerns and handle massive token contexts:

- **`wrangler.trials.jsonc` (`trial-matcher` worker)**: 
  - Uses `gemini-3-flash-preview` to run a specialized extraction prompt targeting clinical trial parameters (`condition`, `cancerSubtype`, `biomarkers`, `mutations`, `variants`, `staging`). 
  - Implements a heuristic `TrialMatcherEngine` evaluating parsed Gemini JSON against trial databases. Computes a `diseaseMatchFactor` and handles geographic location tiering (`city`, `region`, `country`).
  - Calculates granular match signals directly to D1 (e.g., checking if a trial matches cancer subtype, applying penalty modifiers for missing subtypes or basket trials).
- **`wrangler.guideline.jsonc`**: 
  - Enforces strict JSON schemas for mapping unstructured patient summaries to highly structured, NCCN-like guideline databases.
  - Implements prompt logic to resolve "legacy names and abbreviations" to modern guideline IDs, forces primary-site priority, and calculates a `confidence` floating-point value alongside a textual rationale.
- **`wrangler.molecular-tumor-board.jsonc`**: 
  - Implements a "V5" two-pass strategy:
    1. **Extraction Pass:** Pulls highly structured data out of massive pathology and genomics OCR outputs.
    2. **Synthesis Pass:** Feeds the structured extraction back into `gemini-3.1-pro-preview` with strict markdown generation rules.
  - Uses a **Quality Correction Prompt** loop to enforce formatting rules.
  - Executes a dedicated translation prompt step that explicitly freezes markdown syntax, citation markers, and English medical terminology while translating prose.
- **`wrangler.deep-search.jsonc`**: 
  - Utilizes specialized Gemini grounding capabilities. Employs `buildRoundPrompt` and `buildReportPrompt` architecture to iteratively explore the patient context space and generate evidence-backed research.
- **`wrangler.second-opinion.jsonc`**: Asynchronous generation of detailed second-opinion reports based on holistic document context.

## 3. Data Model (Drizzle ORM & Cloudflare D1)
The schema is highly relational, optimized for SQLite. Key entities include:
- **Users & Auth:** Handled by Better Auth tables with extensions for `preferred_language` and `role`.
- **Patients & Proxy Management:** `patients` table with a `proxy_patient` join table linking caregivers to dependents. Includes `professional_caregiver_membership` tracking.
- **Documents & Recovery:** `documents`, `document_insights_clinical_implications`, `patient_document_upload_links`. Support for unstructured data recovery.
- **LLM Jobs:** Polling tables to track asynchronous worker execution states (`llm_jobs` with `pdf_key` for associated outputs and metric tracking like `inputMetrics`).
- **Guidelines & Trials:** `trial_match_phase_sponsor`, `guideline_ids`, tracking assessments, heuristics, and matching boundaries.

## 4. Frontend Application Design
The `app/` directory houses the React Router application.
- **Routing:** Complex nested routes configured in `app/routes.ts` defining distinct areas: `/dashboard` (Patients), `/dashboard/managed-patients/:id` (Caregivers), `/admin`, and `/auth`.
- **State Management:** React Query (`@tanstack/react-query`) is used for client-side data fetching, caching, and background polling for asynchronous AI jobs (e.g., `poll/trial-jobs`, `poll/document-jobs`).
- **Forms:** `@conform-to/react` paired with Zod for robust, type-safe client and server validation.

## 5. Asynchronous Processing (Message Queues)
Because AI operations exceed the standard 30-second Cloudflare Worker HTTP timeout, the system uses Cloudflare Queues:
1. **Job Submission:** Frontend submits a request to `wrangler.api.jsonc`.
2. **Queue Dispatch:** The API writes a job entry to the `llm_jobs` D1 table and dispatches an event to the appropriate queue (e.g., `trials-queue`).
3. **Background Processing:** Dedicated intelligence workers consume the queue, process the data via the `GeminiPromptConfig` adapters, handle retries/corrections, and update the D1 table.
4. **Client Polling:** The frontend uses React Query to poll `api/poll/*` endpoints, updating the UI dynamically.
5. **Idempotency:** Hardened idempotency built into Stripe webhooks and queue delivery mechanisms (`queue_delivery_idempotency.sql`).

## 6. Security and Compliance Details
- **Environment Variables:** Strictly managed via `wrangler.*.jsonc` and pushed using `scripts/env/push-secrets.mjs`.
- **Anonymization:** Built-in PHI anonymization tools (tested in `anonymization.phi.test.ts`) to scrub data before sending to external LLM providers.
- **Rate Limiting:** D1-backed request rate limits implemented to prevent API abuse and control AI cost overruns.
