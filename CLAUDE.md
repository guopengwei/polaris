# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Polaris is a healthcare patient management platform built on Cloudflare's edge infrastructure. It combines a React Router 7 frontend with a distributed microservices architecture deployed as Cloudflare Workers. The platform enables patients to manage health records, collaborate with support teams, and leverage AI-powered medical document analysis.

**Key Technologies:**
- **Runtime**: Cloudflare Workers with V8 isolates
- **Frontend**: React Router 7 with SSR
- **Database**: Cloudflare D1 (SQLite) with Drizzle ORM
- **Storage**: R2 for document binaries, KV for encrypted LLM caching
- **AI**: Google Gemini 2.5 Pro for document extraction and clinical insights
- **Auth**: Better Auth with Google OAuth and email/password
- **Language**: TypeScript strict mode throughout

## Essential Commands

### Development
```bash
pnpm dev                    # Start React Router dev server with Workers runtime
pnpm build                  # Production bundle for Workers deployment
pnpm typegen                # Regenerate worker bindings and route types (run after wrangler.jsonc or env changes)
```

### Code Quality
```bash
pnpm lint                   # Run Biome checks + TypeScript typecheck
pnpm lint:fix               # Auto-fix Biome issues and format code
pnpm typecheck              # TypeScript only (no Biome)
pnpm test                   # Run all Vitest tests
pnpm test:watch             # Watch mode for development
pnpm vitest run <path>      # Run specific test file
```

### Database Operations
```bash
pnpm db:generate            # Generate new Drizzle migration from schema changes
pnpm db:apply               # Apply migrations to local D1
pnpm db:apply-prod          # Apply migrations to remote D1
pnpm db:seed                # Seed baseline data locally
pnpm db:create-admin        # Create admin user (defaults: admin@example.com / admin@8899)
```

### Environment & Deployment
```bash
pnpm env:generate           # Regenerate .dev.vars.example from manifest
pnpm env:check              # Validate .dev.vars against manifest
pnpm env:push:staging       # Push secrets to staging environment
pnpm env:push:production    # Push secrets to production environment
pnpm deploy                 # Deploy main app worker
pnpm deploy:all             # Deploy all workers (app, api, doc, ai, notifications, payments, guideline, deep-search)
```

## Architecture

### Worker Services

Polaris uses a microservices architecture with **8 specialized workers**:

1. **App Worker** (`workers/app/index.ts`) - Main React Router SSR application
2. **API Worker** (`workers/api/index.ts`) - RESTful API for external integrations, token auth
3. **Document Worker** (`workers/doc/index.ts`) - Async document processing, Gemini extraction, R2 retrieval
4. **AI Worker** (`workers/ai/index.ts`) - Background AI tasks, patient context aggregation, deep search
5. **Notification Worker** (`workers/notifications/index.ts`) - Email delivery, reminder scheduling
6. **Payment Worker** (`workers/payments/index.ts`) - Reward batch processing, Amazon gift cards
7. **Guideline Worker** (`workers/guideline/index.ts`) - NCCN clinical guideline analysis and matching
8. **Deep Search Worker** (`workers/deep-search/index.ts`) - Research workflow orchestration

### Cross-Worker Communication

- **Service Bindings**: Workers communicate via Cloudflare service bindings (e.g., `API_SERVICE`, `DOC_SERVICE`)
- **Queue-Based Processing**: Document, AI, notification, and payment tasks use Cloudflare Queues for async processing
- **Shared Bindings**: All workers access D1, R2, KV, and Analytics Engine via `workers/shared/bindings.ts`
- **After Binding Changes**: Always run `pnpm typegen` to regenerate TypeScript types

### Database Architecture

**Schema location**: `app/lib/database/schema.ts`

**Major table groups**:
- **Users & Auth**: `user`, `session`, `account` (Better Auth tables)
- **Patient Profiles**: `patient_profile`, `timeline_events`, `biomarker_results`, `patient_tasks`
- **Care Team**: `caregiver_relationship`, `caregiver_invitation` (internally named "caregiver", UI shows "support team")
- **Messaging**: `message`, `message_thread`, `message_read_receipt`, `message_attachment`
- **Documents**: `document`, `document_job`, `document_insight`, `document_entity`, `document_annotation`
- **AI Assistant**: `assistant_conversation`, `assistant_message`, `assistant_usage`
- **Guidelines**: `guideline_assessment`, `nccn_guideline_match`
- **Payments**: `reward_batch`, `reward_ledger_entry`
- **Notifications**: `notification_queue`, `notification_delivery`

**Critical indexes**: Document lookups by patient+status, message threads by creation time, todos by patient+completion

### Authentication Pattern

**IMPORTANT**: React Router middleware was intentionally removed due to a framework bug. All protected routes use **explicit header-based authentication**.

**Pattern for loaders and actions**:
```typescript
import { requireUser } from "~/middlewares/auth-guard";

export async function loader({ request }: Route.LoaderArgs) {
  const { user } = await requireUser(request.headers);
  // route logic...
}

export async function action({ request }: Route.ActionArgs) {
  const { user } = await requireUser(request.headers);
  // action logic...
}
```

**Available auth functions** (from `app/middlewares/auth-guard.ts`):
- `getCurrentSession(headers)` - Returns session or null (no error)
- `getCurrentUser(headers)` - Returns user or null (no error)
- `requireUser(headers)` - Returns session or throws redirect/error
- `ensureFreshSession(request)` - Validates session freshness

**Never** use `request` directly for auth - always pass `request.headers` to these functions.

### Import Paths

- `~/*` - App modules (e.g., `~/lib/auth/auth.server`, `~/components/ui/button`)
- `@workers/*` - Worker utilities (e.g., `@workers/shared/bindings`, `@workers/doc/extraction`)

### Code Style

**Biome configuration** (enforced via `biome.json`):
- 2-space indentation
- Double quotes for strings
- Semicolons required
- Line width: 80 characters
- kebab-case for route files
- PascalCase for React components

**Lefthook pre-commit hooks**: Automatically runs `pnpm check` and `pnpm typecheck` before commits.

## Document Intelligence Pipeline

Every uploaded document goes through automated extraction:

1. **Ingestion** (`workers/doc/index.ts`):
   - Fetches binary from R2 with checksum validation (MD5/SHA-256)
   - Gemini extracts text, creates markdown, and generates summary
   - `extractStructuredInsights` normalizes diagnoses, treatments, biomarkers, timeline events
   - Results persist to `timeline_events`, `biomarker_results`, `document_entities`
   - `runGuidelineAnalysis` updates NCCN scorecards in background

2. **UI Surfaces**:
   - **Documents quick-take tab**: Shows "Clinical notes" from structured implications
   - **Timeline & Biomarkers**: Auto-populated from extraction; manual entry still available
   - **Guidelines page**: Refreshes when background analysis completes

3. **Metrics**: Track `doc.gemini_extraction` and `doc.guideline_analysis` in Analytics Engine

**When extending the pipeline**:
- Update `extractStructuredInsights` prompts in `app/lib/documents/structured-extraction.ts`
- Add schema columns via Drizzle migrations before writing new data
- Run `pnpm typegen` after schema changes

## Key Development Patterns

### Adding New Worker Bindings

1. Add binding to `wrangler.jsonc` (or `wrangler.*.jsonc` for specific environments)
2. Update `workers/shared/bindings.ts` type definitions
3. Run `pnpm typegen` to regenerate types
4. Access via `import { useBindings } from '@workers/shared/bindings'`

### Creating Database Migrations

1. Update `app/lib/database/schema.ts`
2. Run `pnpm db:generate` to create migration SQL
3. Review generated migration in `drizzle/` directory
4. Apply locally: `pnpm db:apply`
5. Test thoroughly before deploying to production
6. Deploy to production: `pnpm db:apply-prod`

### Working with Routes

- All routes defined in `app/routes.ts` using React Router 7 syntax
- Loaders fetch server-side data, actions handle mutations
- Always use `requireUser(request.headers)` in protected routes
- Route files live in `app/routes/` with nested structure matching URL paths

### Testing Strategy

- **Unit tests**: Individual functions, use Vitest with jsdom
- **Integration tests**: Worker queue processing, database operations
- **Test file location**: `tests/` directory (not co-located with routes per vitest.config.ts)
- **Run single test**: `pnpm vitest run tests/your-test.test.ts`
- **Test coverage**: `pnpm test:coverage`

### Error Handling & Observability

- Use `reportError` utility from `app/lib/utils/error-reporting.server.ts` for production monitoring
- Never log PII or sensitive information (redact emails, tokens, health data)
- Add structured logging with trace IDs for cross-worker request correlation
- Analytics Engine metrics: Use `METRICS` binding for custom datapoints

## User Roles & Terminology

**Roles** (in `app/lib/constants/roles.ts`):
- `patient` - Manages personal health data, invites support team
- `caregiver` - Monitors patient data (with permission), internal code name for "support team"
- `admin` - Platform administration

**Terminology note**: The UI says "support team" but internal code uses `caregiver_*` table/function names for historical continuity. Do not rename database tables/columns unless necessary.

## Security & Compliance

- **Input validation**: All user inputs validated with Zod schemas
- **SQL injection**: Drizzle ORM uses parameterized queries throughout
- **XSS prevention**: React auto-escaping + CSP nonces
- **CSRF protection**: SameSite cookies + origin validation
- **Rate limiting**: Configured on auth and API endpoints
- **Encryption**: AES-GCM for cached LLM responses (24-hour TTL, versioned keys)
- **Timing attacks**: Constant-time token comparison in API worker
- **Audit logging**: Document access tracked in database

**Before production**:
- Integrate `reportError` with Sentry or Datadog
- Configure `ADMIN_USER_IDS` environment variable
- Enable external monitoring for failed email delivery
- Complete HIPAA compliance assessment

## Environment Setup (First Time)

```bash
# 1. Install dependencies
pnpm install --frozen-lockfile

# 2. Setup environment files
pnpm env:generate
cp .dev.vars.example .dev.vars
# Edit .dev.vars with your API keys (GEMINI_API_KEY, GOOGLE_CLIENT_ID, etc.)
pnpm env:check

# 3. Setup worker bindings
cp wrangler.jsonc.example wrangler.jsonc
pnpm typegen

# 4. Initialize database
pnpm db:apply
pnpm db:seed

# 5. Start development server
pnpm dev
```

## Common Tasks

### Adding a New Feature Route

1. Define route in `app/routes.ts`
2. Create route file in `app/routes/` (e.g., `app/routes/dashboard/new-feature.tsx`)
3. Add loader/action with `requireUser(request.headers)` for auth
4. Import shared components from `~/components/`
5. Add tests in `tests/` directory

### Processing Documents in Background

1. Enqueue job: `queues.document?.send({ documentId, patientId })`
2. Worker handler in `workers/doc/index.ts` processes queue
3. Updates document status in database
4. Stores results in `document_insights`, `document_entities`, `timeline_events`, `biomarker_results`

### Adding Environment Variables

1. Update `config/env.manifest.json` with new variable definition
2. Run `pnpm env:generate` to update `.dev.vars.example`
3. Add value to local `.dev.vars`
4. Add to `wrangler.jsonc` (non-secrets) or use `wrangler secret put` (secrets)
5. Update `workers/shared/bindings.ts` types if needed
6. Run `pnpm typegen`

### Deploying Changes

**Development/Staging**:
```bash
pnpm lint                    # Ensure code quality
pnpm test                    # Run all tests
pnpm build                   # Build production bundle
pnpm deploy:all:staging      # Deploy all workers to staging
```

**Production**:
```bash
pnpm lint && pnpm test
pnpm db:apply-prod           # Apply DB migrations first (if any)
pnpm deploy:all:production   # Deploy all workers
```

## Troubleshooting

### TypeScript Errors After Env Changes

Run `pnpm typegen` to regenerate types from `wrangler.jsonc` and routes.

### Authentication Not Working Locally

1. Check `BETTER_AUTH_URL` in `.dev.vars` matches dev server URL (usually `http://localhost:5173`)
2. Verify Google OAuth credentials if using Google sign-in
3. Ensure session cookies are being set (check browser DevTools)

### Queue Jobs Not Processing

1. Check queue bindings in `wrangler.jsonc`
2. Verify queue names match across worker configs (e.g., `DOCUMENT_QUEUE` → `polaris-document`)
3. Run `pnpm typegen` after queue binding changes

### Database Migration Issues

1. Ensure local D1 is running: `pnpm dev` starts local D1
2. Check migration SQL in `drizzle/` directory for syntax errors
3. Drop and recreate if needed: `pnpm db:drop`, then `pnpm db:generate` and `pnpm db:apply`

## Resources

- **Local Development Guide**: `docs/operations/local-development.md`
- **Deployment Guide**: `docs/operations/cloudflare-deployment.md`
- **Security Review**: `docs/operations/security-review.md`
- **Database Schema**: `app/lib/database/schema.ts`
- **Worker Bindings**: `workers/shared/bindings.ts`
- **Routes**: `app/routes.ts`
