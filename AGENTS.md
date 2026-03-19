# Repository Guidelines

## Project Structure & Modules
- `app/`: React Router SSR app with routes, loaders/actions, shared UI components, hooks, styles, and domain helpers in `lib/`.
- `workers/`: Cloudflare workers (app, api, doc, ai, guideline, payments, exports, deep-search, payouts, cohorts, notification, analytics, molecular-tumor-board, trial-matcher, second-opinion, pdf, pro-reports) with configs in `wrangler*.jsonc`.
- `drizzle/`: SQL migrations; database schema and seeds live in `app/lib/database/`.
- `scripts/`: automation for env management, deploys, queues, and maintenance; `config/` holds env manifests and shared configs.
- `tests/`: Vitest suites plus `tests/mocks` helpers; `public/` static assets; `build/` contains generated bundles.

## Build, Test, Development Commands
- Install deps with `pnpm install` (hooks expect pnpm).
- `pnpm dev` starts the React Router dev server; `pnpm start` runs Wrangler locally with scheduled tests enabled.
- `pnpm build` creates production bundles; `pnpm preview` serves the built app; `pnpm deploy` or `pnpm deploy:all` publishes workers.
- `pnpm check` (Biome lint/format check) and `pnpm format` to write fixes; `pnpm typecheck` for TS; `pnpm typegen` regenerates worker types and route definitions.
- `pnpm i18n:scan` to find hardcoded strings; must pass before merge.
- `pnpm test`, `pnpm test:watch`, `pnpm test:coverage` for Vitest; `pnpm queue:process` and `pnpm queue:process-stuck` smoke-test queue pipelines.

## Coding Style & Naming
- Biome enforces 2-space indent, LF endings, 80-char lines, double quotes, semicolons, organized imports, and sorted `className` entries.
- Use `import type` for types, prefer `as const`, and avoid unused imports/variables; keep TypeScript strict-friendly.
- **Code-Splitting**: Shared constants and Zod schemas used by both client-side components and server-side logic must be placed in dedicated files (e.g., `app/lib/constants/proxy.ts`, `app/lib/validations/proxy.ts`) to avoid importing server-only modules (`.server.ts`) into the client bundle.
- Components are PascalCase; helpers/utilities camelCase; route files mirror paths (e.g., `routes/patients.$id.tsx`).
- **Localization**: Use dynamic imports in `dictionaries.ts` for on-demand locale loading. All UI strings must be localized via `useTranslations()` or `formatTranslation()`. For server-side synchronous access (tests/loaders), use `dictionaries.sync.server.ts`. The `user.preferredLanguage` field is the source of truth for both UI and AI output language; resolution is centralized in `user-language.server.ts`. Historical reports generated in a different language are hidden with a prompt to regenerate (Mismatch Protection). Caregivers can translate AI reports on-the-fly to their own preferred language. **Professional PDF Generation**: AI reports feature a standardized "Download / Email / Print" split action menu. PDFs are generated asynchronously by the `pdf-worker` (triggered via `PDF_QUEUE`) using `@react-pdf/pdfkit` for edge compatibility and CJK character support (dynamic font loading from R2). The pipeline utilizes specialized markdown composition for clinical data (Guidelines, Second Opinion). PDFs are cached in R2 for authenticated access and secure email delivery. **Second Opinion 2.0**: The Second Opinion feature has been decoupled from the Guideline Analysis pipeline. It can now be triggered independently based on the latest patient context snapshot, significantly reducing the time-to-value for patients. Support for custom focus questions is included. Note: Use "Summary" instead of "Quick Take" for patient-facing AI summaries. The legacy "Quick Take" branding and secondary metadata (Highlights, Entities) have been removed from the primary document detail view. The **Clinical Implications** field surfaces key medical takeaways directly in the document summary. Jurisdiction-specific legal documents are centralized in `legal-documents.ts`. Date-only values (self-reports, biomarkers, report dates) must be parsed as local dates (YYYY-MM-DD prefix) to prevent timezone-related shifts. Document dates automatically cascade to all associated findings to maintain chronological accuracy.
- **Proxy Patients**: Caregivers can create and fully manage health records for patients who do not use the platform directly. These accounts have `isProxy: true` and a `proxyOwnerId`. Dashboard routes are namespaced under `/dashboard/proxy/:id/*`. Credit billing is redirected to the caregiver's account via `resolveBillingUserId`. Proxy users are blocked from authentication. **One-Click Proxy Analysis**: Caregivers can trigger a full suite of AI reports (Guidelines, Second Opinion, Trials, MTB) in a single action from the Explore Tools page for proxy patients. The system automatically persists the recommended guideline selection before parallelizing subsequent tasks. **Professional Membership**: Caregivers can be granted "Professional" status by admins, unlocking exclusive AI tools on the Explore page: **HIS/EMR Clinical Input Generator** (structured JSON + narrative notes for medical systems) and **Patient Education Report** (plain-language take-home reports with PDF support).
- **Targeted Polling**: AI-heavy pages (Documents, Guidelines, Second Opinion, Trials, Explore) use `useTargetedPolling` with dedicated `/api/poll/*` endpoints. This mechanism uses "signatures" to trigger revalidation only when the underlying job state changes, reducing server load compared to adaptive polling.
- **Canonical LLM Job Runtime**: Background AI tasks (Guidelines, Second Opinion, Trials, MTB, Research, Pro Reports) are managed via a standardized `llm_jobs` table and shared runtime. This provides unified state tracking, stale-write guards, and explicit idempotency.
- **Stale-Job Sweepers**: Automated sweepers detect and re-queue tasks that have become stuck in 'queued' or 'processing' states (e.g., due to worker crashes or lease expirations), ensuring high reliability for long-running AI tasks.
- **Biomarker Unit Standardization**: Automated conversion of lab values to SI units (mmol/L, µmol/L, g/L) occurs during ingestion and manual entry via `standardizeBiomarker`.
- **Enhanced Patient Context**: The system-wide patient context snapshot now includes aggregated clinical entities (diagnoses, treatments, medications) and demographics (diagnosis, stage, DOB) with smart truncation (24k char budget) and up to 3 historical readings per biomarker to provide richer context for downstream AI features.
- **Authentication**: Use explicit header-based auth checks in all protected routes. Social sign-in redirects use `redirectDocument` with manual cookie preservation. Auth errors are routed to `/api/auth/error`.
- **Mobile UI**: Ensure all interactive elements meet 44px minimum touch targets. Use `ResponsiveDataTable` for mobile-optimized data views. **Sidebar Mobile Microinteractions**: The mobile sidebar auto-closes when navigation begins, and all sidebar nav items feature a tactile scale-press + ripple touch interaction for immediate feedback.
- **Messaging**: Logic follows a modular split-pane pattern in `app/components/messaging/redesign/` with specialized components for bubbles, composers, and conversation views.
- **Caregiver Workspace**: The `SupportQueueRoute` features real-time updates via `EventSource`, severity-based grouping, and integrated analytics.
- **Admin Tools**: Includes comprehensive caregiver management (`/admin/caregivers`) and manual user credit adjustments with audit logging.
- **Pricing & Credits**: The `/pricing` route provides transparency on credit costs for AI features. Users receive 200 free credits upon signup. Credit balance changes (deductions and updates) are animated in the UI with toast notifications for better user awareness.

## Testing Guidelines
- Vitest + jsdom for unit/integration tests; add new cases in `tests/` or alongside features as `*.test.ts(x)`.
- Reuse `tests/mocks` instead of hitting live services; keep PHI out of fixtures and logs.
- Aim for happy-path and failure coverage on loaders/actions; use `pnpm test:coverage` before PRs touching critical flows.
- For AI workers (e.g., Molecular Tumor Board, Trial Matcher), verify extraction, assessment, and multi-phase continuation logic via integration tests. The Trial Matcher uses a multi-phase asynchronous pipeline (`search`, `assess`, `finalize`) with KV checkpointing and provides granular progress tracking (percent/phase).
- Commit & PR Guidelines
- Conventional commits enforced by commitlint (`feat`, `fix`, `chore`, `docs`, etc.); install git hooks via `pnpm prepare`.
- Pre-commit hooks (Lefthook) run Biome and `pnpm typecheck`; fix locally before pushing.
- PRs should include intent, linked issues, screenshots for UI changes, and call out migrations/env/feature-flag impacts; ensure `pnpm check && pnpm typecheck && pnpm test` pass.

## Security & Configuration
- Generate `.dev.vars.example` from the manifest with `pnpm env:generate`, copy to `.dev.vars`, and validate with `pnpm env:check`; never commit real credentials.
- Treat all patient/support-team data as PHI: AI models are instructed to redact PHI during document extraction; avoid logging identifiers, prefer existing redaction helpers, and scrub outputs before sharing.
- **Observability & Analytics**: Operational metrics are written to Cloudflare Analytics Engine. D1 and R2 bindings are automatically instrumented via `workers/shared/bindings.ts`. PHI is redacted from metrics before write.
