# Polaris Web Platform

Polaris delivers patient- and support team-facing workflows on Cloudflare Workers with a React Router front end. The repo pairs a multi-worker edge stack (notifications, payments, analytics) with a D1-backed API and Drizzle migrations.

> **Terminology note:** The product UI now uses the phrase “support team” wherever patients collaborate with others. Internal modules, database tables, and service names still use the historical `caregiver` label for continuity. When updating code, prefer the existing `caregiver*` identifiers unless there is a strong reason to migrate the underlying model.

## Recent Updates

**Document Intelligence (Nov 2025)**: Automated the entire ingestion path so every uploaded record produces:
- Structured timelines and biomarker rows (see `app/lib/documents/structured-extraction.ts`)
- Clinical implications surfaced directly in the document quick-take tab
- Background NCCN guideline scorecards that refresh as soon as new documents finish processing

**Support Team Model (UI terminology refresh, Nov 2025)**: Transitioned the product copy from “caregiver” to “support team” while retaining existing caregiver-focused data structures:
- Patient ↔ caregiver (support team) relationships with invitation workflow
- Secure messaging between patients and their support team
- Role-aware AI assistant with appropriate personas
- Comprehensive access controls and authorization guards

See [REFACTOR_SUMMARY.md](./REFACTOR_SUMMARY.md) for complete implementation details.

## Repository Layout
- `app/`: Route modules, loaders, UI components, and co-located assets.
- `app/routes/dashboard/`: Patient and caregiver (support team) dashboards, including messaging and patient management.
- `app/components/caregiver/`: Support team-facing UI components (sidebar, layouts). Filenames retain the `caregiver` prefix for internal consistency.
  - `app/components/patient/`: Patient-specific UI components and workspace.
- `app/lib/`: Shared server helpers (auth, database, bindings) plus `database/schema.ts`.
- `app/lib/services/`: Business logic (caregiver-access, messaging, assistant-workspace).
  - `app/lib/guards/`: Authorization guards for role-based access control.
  - `app/lib/assistant/`: AI assistant prompts and role-aware templates.
- `workers/`: Worker entrypoints; cross-worker utilities reside in `workers/shared/` with bindings defined in `workers/shared/bindings.ts`.
- `drizzle/`: SQL migrations generated via `drizzle-kit`; seed data under `app/lib/database/`.
- `tests/`: Vitest specs, including caregiver access (support team), messaging, and assistant role awareness tests.
- `docs/`: Operational guides (`docs/operations/local-development.md`, `cloudflare-deployment.md`, etc.).
- `.github/workflows/`: CI pipelines for lint, typecheck, and tests.

## Document Intelligence Pipeline

Polaris now extracts structured insights for every document as part of the doc-worker queue:

1. **Ingestion (`workers/doc/index.ts`)**
   - Fetches the binary from R2, validates checksums, and stores markdown/summary chunks in `document_insights`.
   - Calls `extractStructuredInsights` to coerce the Gemini response into normalized diagnoses/treatments/biomarkers/timeline events. Results are persisted to `timeline_events`, `biomarker_results`, and `document_entities`.
   - Runs `runGuidelineAnalysis` after each successful ingestion to keep NCCN scorecards current (`app/lib/services/guideline-analysis.server.ts`, data sourced from `config/nccn.json`).

2. **UI Surfaces**
   - **Documents**: The quick-take tab now shows “Clinical notes” using the structured implications, and the full text tab reflects reviewer edits.
   - **Timeline & Biomarkers**: Empty-state copy explains that uploads auto-populate these views, while manual entry remains available.
   - **Guidelines**: Page automatically refreshes once the background analysis completes; CTA now routes to documents if analysis is pending.

3. **Telemetry**
   - Metrics `doc.gemini_extraction` and `doc.guideline_analysis` capture latency/success/failure counts; watch these in the analytics dashboard.

If you extend the pipeline (new entity types, alternative guideline sources, etc.), remember to:
- Update `extractStructuredInsights` prompts + normalization helpers.
- Add schema columns via Drizzle migrations before writing new data.
- Run `pnpm typegen` whenever worker bindings or config files change.

## User Roles

Polaris supports three user roles:
- **Patient**: Manages personal health data, invites support team members, uses AI assistant
- **Support Team Member** (internally `caregiver_*`): Monitors patient health data (with permission), participates in secure messaging, leverages role-aware AI assistant tools
- **Admin**: Platform administration and user management

## Authentication Architecture

Polaris uses **explicit header-based authentication** consistently across all routes. React Router middleware has been intentionally removed due to a framework bug where actions with middleware enabled don't execute their handler code.

### Auth Pattern

All protected routes use explicit authentication checks:

```typescript
export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  // route logic...
}

export async function action({ request }: Route.ActionArgs) {
  const { user } = await requireUser(request.headers);
  // action logic...
}
```

### Available Auth Functions

From `app/middlewares/auth-guard.ts`:
- `getCurrentSession(headers: Headers)`: Returns session or null (no error)
- `getCurrentUser(headers: Headers)`: Returns user or null (no error)
- `requireUser(headers: Headers)`: Returns session or throws error
- `ensureFreshSession(request: Request)`: Validates session freshness, redirects if stale

All auth functions accept `request.headers` to ensure explicit, testable authentication without relying on framework middleware.

## Getting Started
1. Install prerequisites (Node ≥ 18.19, pnpm ≥ 9, Wrangler CLI ≥ 4.42).
2. `pnpm install --frozen-lockfile`
3. Generate env artifacts: `pnpm env:generate && cp .dev.vars.example .dev.vars && pnpm env:check`.
4. Copy worker bindings and regenerate types: `cp wrangler.jsonc.example wrangler.jsonc && pnpm typegen`.
5. Apply database migrations: `pnpm db:push` (includes caregiver/support team and messaging tables).
6. Start local dev with `pnpm dev` (React Router dev server + Workers dev).

## Key Scripts
- `pnpm dev`: React Router dev server with Workers runtime.
- `pnpm build`: Production bundle for Workers deployment.
- `pnpm lint` / `pnpm lint:fix`: Biome + TypeScript checks (fix also formats).
- `pnpm test`, `pnpm test:watch`, `pnpm test:coverage`: Vitest runs with optional coverage.
- `pnpm loadtest`: Stress the ingestion pipeline (see `docs/operations/load-test.md`).
- `pnpm deploy`: Build and deploy the primary worker (bindings must exist).
- `pnpm db:*`: Drizzle migration, apply, and seeding helpers.

## Development Workflow
Follow Biome defaults (2-space indent, double quotes) and kebab-case route files. Always access Cloudflare resources through `@workers/shared/bindings`; add new bindings there and rerun `pnpm typegen`. Install Lefthook with `pnpm prepare` so pre-commit hooks run `pnpm check` and `pnpm typecheck`. Use `~/*` and `@workers/*` aliases for shared imports.

## Testing & Quality
Vitest with jsdom backs component/loader tests; mirror production paths with `*.test.ts(x)`. Run `pnpm vitest run tests/reminders.integration.test.ts` when touching reminders queues. Payments worker expectations live in `tests/payments.worker.test.ts`. Ensure `pnpm lint` and `pnpm test` both succeed before pushing; add coverage output for larger refactors.

## Deployment & Ops
Bindings live in `config/env.manifest.json` and `workers/shared/bindings.ts`; keep `.dev.vars` synced via `pnpm env:generate`. Queue/dataset names (e.g., `polaris-notifications`, `polaris-metrics`) must align across `wrangler.*.jsonc` files. Use `pnpm env:push -- --env <environment>` to rotate secrets, and follow the playbooks in `docs/operations/` (local development, deployment, rollback, SLO dashboards) for environment-specific steps.
