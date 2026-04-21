# System Overview

Polaris is a Cloudflare-native healthcare platform that combines:

- a React Router web application
- a main application worker
- a set of specialized Cloudflare Workers for async and service workloads
- D1, R2, KV, Email, Queues, and Analytics Engine integrations
- role-aware patient and caregiver workspaces
- AI-assisted clinical workflows with polling, retries, and PDF generation

## Core Runtime Zones

### Public and authenticated web app

The primary user-facing application lives under `app/` and is served by
`workers/app.ts`.

Main route families:

- public marketing/legal/help pages: `app/routes/index.tsx`,
  `app/routes/about.tsx`, `app/routes/pricing.tsx`, `app/routes/privacy.tsx`,
  `app/routes/terms.tsx`, `app/routes/help.tsx`
- auth: `app/routes/auth/**`
- patient and caregiver workspace: `app/routes/dashboard/**`
- admin console: `app/routes/admin/**`
- app-owned APIs and polling endpoints: `app/routes/api/**`
- user settings: `app/routes/settings/**`

### Shared app services

Server-side business logic is concentrated in `app/lib/services/**` and
`app/lib/queries/**`. These modules own:

- role-aware access checks
- document upload and storage orchestration
- AI feature trigger logic
- messaging, tasks, reminders, and audit logging
- billing, credits, payouts, and marketplace/export workflows
- admin data views and mutations

### Specialized workers

The `workers/` tree contains narrow workers that process queues, generate AI
artifacts, emit metrics, and run scheduled sweepers. These workers are not an
implementation detail. They are the platform's async backbone.

## Platform Actors

The application's role model is defined in `app/lib/constants/roles.ts`.

Primary product roles:

- `patient`
- `caregiver_support`
- `caregiver_family_doctor`
- `caregiver_oncologist`
- `admin`

Operationally, Polaris also implies internal operator roles even if they are
not first-class app roles:

- platform engineer
- support/care operations
- admin operations
- billing/export operator

## Major Business Domains

### Identity and access

- Better Auth-backed users, sessions, accounts, and verification records
- patient/caregiver relationships with invitation and permission state
- proxy patients for caregiver-owned delegated workspaces
- admin-only management surfaces

### Patient record system

- uploaded documents and attachments
- extracted insights, annotations, entities, and audits
- biomarkers, self reports, reminders, and timeline events
- patient context snapshots used by AI workflows

### Collaboration

- caregiver queue / attention model
- secure messaging threads and attachments
- todo/task system with activity logs
- audit trails for support actions

### AI and reports

- assistant chat and session tracking
- guideline analysis
- second opinion
- deep search
- trial matching
- molecular tumor board
- pro reports
- report PDF generation and delivery

### Commerce and research operations

- credits and Stripe checkout
- job-level payment records
- data marketplace consent flows
- reward ledger and payment batches
- export jobs and encrypted data delivery

## Request And Job Flow

The runtime splits between interactive requests and asynchronous processing.

### Interactive request path

1. A browser request reaches `workers/app.ts`.
2. React Router loaders and actions run against `app/routes/**`.
3. Route handlers call shared services in `app/lib/services/**`.
4. Services read/write D1, R2, KV, or enqueue background work.
5. The app returns HTML, JSON, polling state, or a redirect.

### Async processing path

1. An action or service writes initial state to D1.
2. The app enqueues a queue message or calls a service worker.
3. A specialized worker consumes the job and updates status rows.
4. Optional follow-on work enqueues PDF, notifications, payments, or retries.
5. The UI observes progress through polling endpoints in `app/routes/api/**`.

## Cross-Cutting Concerns

### Authentication and authorization

- Better Auth configuration: `app/lib/auth/auth.server.ts`
- request/session enforcement: `app/middlewares/auth-guard.ts`
- caregiver access rules: `app/lib/services/caregiver-access.server.ts`
- support workspace access: `app/lib/services/support-workspace-access.server.ts`

### Internationalization

Polaris is multilingual and includes support for fourteen languages in
`app/lib/i18n/config.ts`. Language is applied to:

- UI copy
- emails
- AI prompting and normalization
- report translation/adaptation for support workflows

### Billing and access gating

AI jobs are not treated as free UI actions. Credits, reservations, job payment
records, and refunds are part of the request lifecycle for premium workflows.

### Auditability and compliance posture

The codebase consistently stores action history for sensitive flows:

- document audits
- support audit entries
- patient/caregiver activity tracking
- notifications, consent events, payment records, and exports

### Metrics and observability

The main app worker and most background workers emit metrics to Analytics
Engine, and dedicated analytics workers check for cost, queue, smoke, doc
ingestion, and streaming issues.

## Architectural Shape

Polaris is best understood as a workspace product built on top of a healthcare
record system, not as a pure chat or report generator. Documents and patient
context form the substrate. Collaboration and AI features sit on top of that
substrate. Billing, notifications, exports, and audit logging support the
operating model around it.

That design choice shows up consistently in the repo:

- the schema is patient-centric
- workspaces are role-specific rather than feature-specific
- async jobs persist rich state instead of transient responses
- most AI features generate durable artifacts, not only chat output
