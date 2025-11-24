# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Polaris is a HIPAA-ready healthcare patient management platform built on Cloudflare's edge infrastructure. It combines a React Router 7 frontend with a distributed microservices architecture deployed as Workers. The platform enables patients to manage health records, collaborate with support teams, and leverage AI-powered clinical insights using Google Gemini.

**Key terminology:** The UI uses "support team" for patient collaboration, but internal code, database tables, and services retain the historical `caregiver*` naming for continuity. Prefer existing `caregiver*` identifiers unless there's a strong reason to migrate.

## Technology Stack

- **Runtime:** Cloudflare Workers (V8 isolates)
- **Frontend:** React Router 7 with SSR
- **Database:** Cloudflare D1 (SQLite) via Drizzle ORM
- **Storage:** Cloudflare R2 for documents
- **Queues:** Cloudflare Queues for async processing
- **Cache:** Cloudflare KV with AES-GCM encryption
- **AI:** Google Gemini 3 Pro for document extraction and clinical insights
- **Auth:** Better Auth with Google OAuth and email/password
- **Language:** TypeScript (strict mode)
- **Validation:** Zod schemas at all boundaries
- **Linting:** Biome (2-space indent, double quotes)
- **Testing:** Vitest with jsdom (373 test files)

## Essential Commands

### Development
```bash
# Initial setup
pnpm install --frozen-lockfile
pnpm env:generate && cp .dev.vars.example .dev.vars
cp wrangler.jsonc.example wrangler.jsonc
pnpm typegen
pnpm db:apply      # Apply migrations to local D1
pnpm db:seed       # Optional: seed baseline data

# Daily development
pnpm dev           # Start React Router + Workers dev server
pnpm lint          # Run Biome + TypeScript checks
pnpm lint:fix      # Auto-fix and format code
pnpm typecheck     # TypeScript type checking only
pnpm typegen       # Regenerate worker bindings and route types
```

### Testing
```bash
pnpm test                    # Run all tests
pnpm test:watch              # Watch mode for development
pnpm test:coverage           # Generate coverage report
pnpm vitest run path/to/test # Run specific test file
```

### Database Management
```bash
pnpm db:generate             # Generate new migration from schema changes
pnpm db:apply                # Apply migrations to local D1
pnpm db:apply-prod           # Apply migrations to production D1
pnpm db:seed                 # Seed local database
pnpm db:create-admin         # Create admin user locally
pnpm db:drop                 # Interactive migration cleanup
```

### Environment & Deployment
```bash
pnpm env:generate            # Regenerate .dev.vars.example from manifest
pnpm env:check               # Validate .dev.vars against manifest
pnpm env:push                # Push secrets to Wrangler (dev)
pnpm env:push:staging        # Push secrets to staging
pnpm env:push:production     # Push secrets to production

pnpm build                   # Build for production
pnpm deploy                  # Deploy app worker
pnpm deploy:all              # Deploy all workers
pnpm deploy:all:production   # Deploy all workers to production
```

## Architecture

### Worker Services

Polaris uses a microservices architecture with specialized workers that communicate via Cloudflare Queues and service bindings:

1. **App Worker** (`workers/app/index.ts` via `workers/app.ts`)
   - Main React Router SSR application
   - All user-facing routes and UI components
   - Session management and authentication
   - Produces jobs to all queues

2. **API Worker** (`workers/api/index.ts`)
   - RESTful API for external integrations
   - Token-based authentication
   - Document upload coordination
   - CORS-enabled for cross-origin requests

3. **Document Worker** (`workers/doc/index.ts`)
   - Consumes `DOCUMENT_QUEUE`
   - R2 binary retrieval with checksum validation
   - Gemini-powered text extraction from PDFs/images
   - Structured data extraction via `app/lib/documents/structured-extraction.ts`
   - Populates `timeline_events`, `biomarker_results`, `document_entities`
   - Updates patient context snapshots (guideline analysis is triggered manually)

4. **AI Worker** (`workers/ai/index.ts`)
   - Consumes `AI_QUEUE`
   - Patient context aggregation across documents
   - Deep search and research workflows
   - Encrypted LLM response caching

5. **Guideline Worker** (`workers/guideline/index.ts`)
   - Consumes `GUIDELINE_QUEUE`
   - NCCN clinical guideline analysis
   - Patient profile matching to treatment protocols

6. **Payment Worker** (`workers/payments/index.ts`)
   - Consumes `PAYMENT_QUEUE`
   - Amazon gift card distribution via external provider
   - Ledger entry management

7. **Notification Worker** (`workers/notification/index.ts`)
   - Email delivery via Resend
   - Queue-based retry with exponential backoff

8. **Deep Search Worker** (`workers/deep-search/index.ts`)
   - Multi-step research workflows
   - Question refinement and exploration

9. **Second Opinion Worker** (`workers/second-opinion/index.ts`)
   - Second opinion request processing

10. **Trial Matcher Worker** (`workers/trial-matcher/index.ts`)
    - Clinical trial matching for patients

### Cross-Worker Patterns

- **Bindings:** All Cloudflare resources (D1, R2, KV, Queues) are accessed via `workers/shared/bindings.ts`. Import `getBindings()` in any worker to get typed access to all resources.
- **Queue Communication:** Workers produce jobs using `queues.document.send()`, `queues.ai.send()`, etc. Consumer workers receive batches in their `queue()` handler.
- **Service Bindings:** Inter-worker calls use service bindings (e.g., `services.doc.fetch()`).
- **Always run `pnpm typegen`** after modifying `wrangler*.jsonc` files or adding environment variables.

## Database Schema

**Schema location:** `app/lib/database/schema.ts`

Key table groups:
- **Auth:** `user`, `session`, `account`, `verification`
- **Patient Data:** `patient_profile`, `timeline_events`, `biomarker_results`
- **Care Team:** `caregiver_relationship`, `caregiver_invitation`
- **Documents:** `document`, `document_job`, `document_insight`, `document_entities`
- **Messaging:** `message_thread`, `message`, `message_read_receipt`
- **Tasks:** `patient_todo`
- **AI Assistant:** `assistant_session`, `assistant_message`
- **Payments:** `payment_batch`, `ledger_entry`
- **Notifications:** `notification_queue`, `notification_delivery`

**Migration workflow:**
1. Edit `app/lib/database/schema.ts`
2. Run `pnpm db:generate` to create SQL migration
3. Run `pnpm db:apply` to apply locally
4. Test thoroughly before running `pnpm db:apply-prod`

## Authentication Architecture

Polaris uses **explicit header-based authentication** in all routes. React Router middleware has been disabled due to a framework bug.

### Auth Pattern

All protected routes must explicitly call auth functions:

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

### Auth Functions

From `app/middlewares/auth-guard.ts`:
- `getCurrentSession(headers)` - Returns session or null (no error)
- `getCurrentUser(headers)` - Returns user or null (no error)
- `requireUser(headers)` - Returns session or throws error
- `ensureFreshSession(request)` - Validates session freshness, redirects if stale

**CRITICAL:** Always pass `request.headers` to auth functions. Never rely on middleware for authentication.

## User Roles & Permissions

Defined in `app/lib/constants/roles.ts`:

**User Roles:**
- `patient` - Manages personal health data
- `caregiver_support` - Support team member (default caregiver role)
- `caregiver_family_doctor` - Family doctor
- `caregiver_oncologist` - Oncologist
- `admin` - Platform administrator

**Role Personas:**
- `patient` - Patient or family member
- `caregiver` - Support team (maps to all `caregiver_*` roles)
- `admin` - Administrator

**Caregiver Permissions:**
- `view` - Read-only access to documents, messages, tasks
- `manage` - Full access to send messages, update tasks, upload documents

**Key functions:**
- `isCaregiverRole(role)` - Check if role is caregiver variant
- `isPatientRole(role)` - Check if role is patient
- `getRolePersona(role)` - Get persona for role
- `canManageDocuments(role)`, `canManageMessages(role)`, `canManageTasks(role)` - Permission checks

**Authorization guards:** `app/lib/guards/caregiver-guards.server.ts` provides reusable guards for verifying patient-caregiver relationships and permissions.

## Code Style & Conventions

### Formatting (Biome)
- **Indentation:** 2 spaces
- **Quotes:** Double quotes
- **Semicolons:** Always
- **Line width:** 80 characters
- **Line ending:** LF
- **Auto-format:** `pnpm lint:fix`

### File Naming
- **Routes:** kebab-case (e.g., `dashboard/support-team.tsx`)
- **Components:** PascalCase files, PascalCase exports
- **Services:** kebab-case with `.server.ts` suffix
- **Tests:** `*.test.ts` or `*.spec.ts`

### Import Paths
- **App modules:** `~/lib/...`, `~/components/...`, `~/routes/...`
- **Worker utilities:** `@workers/shared/...`
- Use path aliases consistently (configured in `tsconfig.json`)

### TypeScript
- **Strict mode enabled** - all code must pass strict type checks
- **No implicit any** - always specify types
- **Zod validation** - all API boundaries, user inputs, environment variables
- **Type inference preferred** - avoid redundant type annotations

## Security Best Practices

### Input Validation
- **Always use Zod schemas** at API boundaries and form inputs
- Validate file uploads (type, size, content)
- Never trust user input - sanitize and validate everything

### Authentication & Authorization
- Use explicit header-based auth in all protected routes
- Check user roles before granting access to resources
- Use authorization guards from `app/lib/guards/`
- Verify patient-caregiver relationships before data access

### Data Protection
- **Never log PII** - Use `reportError` utility for structured error reporting
- **Encrypt sensitive caches** - LLM responses use AES-GCM encryption
- **Parameterized queries** - Drizzle ORM prevents SQL injection
- **XSS prevention** - React auto-escaping, CSP nonces
- **CSRF protection** - SameSite cookies

### Common Vulnerabilities to Avoid
- SQL injection (use Drizzle ORM exclusively)
- XSS (never use `dangerouslySetInnerHTML`)
- Command injection (validate all shell inputs)
- Path traversal (validate file paths)
- SSRF (validate external URLs)

## Document Intelligence Pipeline

Every uploaded document automatically goes through structured extraction:

1. **Upload** → App Worker creates `document` record and sends to `DOCUMENT_QUEUE`
2. **Processing** → Doc Worker retrieves from R2, extracts text via Gemini
3. **Structured Extraction** → `extractStructuredInsights()` normalizes data into:
   - Timeline events (`timeline_events` table)
   - Biomarkers (`biomarker_results` table)
   - Clinical entities (`document_entities` table)
4. **Context Update** → Patient context snapshot is updated for guideline analysis
5. **Manual Guideline Trigger** → User initiates guideline analysis from Guidelines page

**Key file:** `app/lib/documents/structured-extraction.ts`

**Metrics:** `doc.gemini_extraction`, `doc.guideline_analysis` track performance

## Testing Strategy

### Test Organization
- **Unit tests:** Individual functions and utilities
- **Integration tests:** Database operations, queue workflows
- **Component tests:** UI components with jsdom
- **Worker tests:** Queue handlers and service endpoints

### Test Location
- Co-locate tests with code when possible
- Route tests excluded from main test run (see `vitest.config.ts`)
- Mock Cloudflare APIs in `tests/mocks/`

### Running Tests
```bash
pnpm test                           # All tests
pnpm test:watch                     # Watch mode
pnpm vitest run tests/specific.test.ts  # Single test
```

### Test Environment
- Uses in-memory SQLite via `sql.js`
- Mock bindings in `tests/utils/test-env.ts`
- Cloudflare Workers runtime mocked in `tests/mocks/cloudflare-workers.ts`

## Environment Variables

**Source of truth:** `config/env.manifest.json`

**Workflow:**
1. Add new variable to `env.manifest.json`
2. Run `pnpm env:generate` to update `.dev.vars.example`
3. Add value to `.dev.vars` locally
4. Update `workers/shared/bindings.ts` if needed
5. Run `pnpm typegen` to regenerate types
6. Push to production: `pnpm env:push:production`

**Validation:** `app/lib/env.server.ts` uses Zod to validate all environment variables at startup

## Common Development Tasks

### Adding a New Worker
1. Create `workers/your-worker/index.ts`
2. Create `wrangler.your-worker.jsonc` with bindings
3. Add queue consumer if needed
4. Update `workers/shared/bindings.ts` with new queue/service bindings
5. Run `pnpm typegen`
6. Add deployment to `scripts/deploy-all-workers.mjs`

### Adding a New Route
1. Create file in `app/routes/` using React Router conventions
2. Use explicit authentication: `const { user } = await requireUser(request.headers)`
3. Validate inputs with Zod schemas
4. Use Conform for forms when appropriate
5. Run `pnpm typegen` to regenerate route types

### Adding Database Columns
1. Edit `app/lib/database/schema.ts`
2. Run `pnpm db:generate` to create migration
3. Review generated SQL in `drizzle/`
4. Run `pnpm db:apply` to apply locally
5. Test thoroughly
6. Deploy: `pnpm db:apply-prod`

### Debugging Queue Jobs
```bash
# Process stuck document jobs locally
pnpm queue:process-stuck

# Process local queue
pnpm queue:process

# Tail worker logs
wrangler tail --worker polaris-doc --format=json
```

## Pre-commit Hooks

Lefthook runs automatically before commits:
- `pnpm check` - Biome linting
- `pnpm typecheck` - TypeScript validation

Install with: `pnpm prepare`

## Production Deployment

### Pre-deployment Checklist
1. All tests pass: `pnpm test`
2. Linting clean: `pnpm lint`
3. Type checking clean: `pnpm typecheck`
4. Database migrations tested locally
5. Environment variables updated in Wrangler secrets

### Deployment Commands
```bash
# Deploy all workers to production
pnpm deploy:all:production

# Deploy single worker
pnpm build && wrangler deploy --config wrangler.jsonc

# Apply database migrations
pnpm db:apply-prod
```

### Rollback
See `docs/operations/rollback-playbook.md` for procedures

## Key Documentation

- `README.md` - Comprehensive overview and features
- `docs/operations/local-development.md` - Development workflow
- `docs/operations/cloudflare-deployment.md` - Deployment guide
- `docs/operations/security-review.md` - Security guidelines
- `docs/operations/rollback-playbook.md` - Rollback procedures
- `docs/support-workspace-architecture.md` - Support team architecture
- `REFACTOR_SUMMARY.md` - Support team model refactor details

## Repository Structure

```
app/
├── routes/                 # React Router routes (co-located loaders/actions)
│   └── dashboard/          # Patient and caregiver dashboards
├── components/             # React components
│   ├── patient/            # Patient-specific UI
│   └── caregiver/          # Support team UI (retains caregiver naming)
├── lib/                    # Shared server utilities
│   ├── database/           # Schema, migrations, seeds
│   ├── services/           # Business logic (caregiver-access, messaging, etc.)
│   ├── guards/             # Authorization guards
│   ├── assistant/          # AI assistant prompts and templates
│   └── documents/          # Document processing utilities
└── middlewares/            # Authentication guards

workers/
├── app.ts                  # App worker entrypoint
├── api/                    # API worker
├── doc/                    # Document processing worker
├── ai/                     # AI task worker
├── guideline/              # Clinical guideline worker
├── payments/               # Payment processing worker
├── notifications/          # Email notification worker
├── deep-search/            # Research workflow worker
├── second-opinion/         # Second opinion worker
├── trial-matcher/          # Trial matching worker
└── shared/                 # Cross-worker utilities
    └── bindings.ts         # Typed Cloudflare bindings

drizzle/                    # SQL migrations
tests/                      # Vitest specs
docs/                       # Operational guides
.github/workflows/          # CI pipelines
```

## Common Pitfalls

### Authentication
- ❌ Never rely on React Router middleware for auth
- ✅ Always use explicit header-based auth in loaders/actions

### Database
- ❌ Don't manually write SQL migrations
- ✅ Use Drizzle schema + `pnpm db:generate`

### Worker Bindings
- ❌ Don't access bindings directly from `env`
- ✅ Use `getBindings(env)` from `@workers/shared/bindings`

### Type Generation
- ❌ Don't manually update worker types
- ✅ Run `pnpm typegen` after wrangler.jsonc changes

### Testing
- ❌ Don't test with production credentials
- ✅ Use mock bindings from `tests/utils/test-env.ts`

### Code Style
- ❌ Don't mix formatting styles
- ✅ Run `pnpm lint:fix` before committing
