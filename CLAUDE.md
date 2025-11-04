# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

### Essential Commands
- `pnpm install --frozen-lockfile` - Install dependencies (use frozen lockfile for consistency)
- `pnpm dev` - Start React Router dev server with Workers runtime
- `pnpm build` - Production bundle for Workers deployment
- `pnpm deploy` - Build and deploy the primary worker (requires valid bindings)
- `pnpm lint` - Run Biome + TypeScript checks (2-space indent, double quotes, kebab-case routes)
- `pnpm lint:fix` - Fix linting issues and format code
- `pnpm typecheck` - Run TypeScript type checking
- `pnpm typegen` - Generate Wrangler and React Router types (run after adding/renaming routes)

### Testing
- `pnpm test` - Run all Vitest tests
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:coverage` - Run tests with coverage report
- `vitest run tests/specific-file.test.ts` - Run a single test file

### Database Commands
- `pnpm db:generate` - Generate Drizzle migrations
- `pnpm db:apply` - Apply migrations locally
- `pnpm db:apply-prod` - Apply migrations to production
- `pnpm db:seed` - Seed local database
- `pnpm db:create-admin` - Create admin account

### Environment Management
- `pnpm env:generate` - Generate environment artifacts
- `pnpm env:check` - Validate environment configuration
- `pnpm env:push -- --env <environment>` - Push secrets to Cloudflare

## Architecture Overview

### Multi-Worker Edge Stack
Polaris uses a **distributed worker architecture** on Cloudflare Workers:
- **Main App Worker** (`workers/app.ts`): Serves React Router frontend, handles authentication
- **API Worker** (`polaris-api`): Core API services
- **Doc Worker** (`polaris-doc`): Document processing and ingestion
- **AI Worker** (`polaris-ai`): AI assistant and LLM operations
- **Notifications Worker**: Handles reminders and notifications
- **Payments Worker**: Manages reward processing

Workers communicate via service bindings defined in `workers/shared/bindings.ts`. Always access Cloudflare resources (D1, KV, R2, queues) through the binding registry functions:
- `getDatabaseBinding(env)` - D1 database
- `getKvBinding(env)` - KV namespace
- `getR2Binding(env)` - R2 bucket
- `getQueueBinding(env, 'document')` - Queue bindings
- `getServiceBinding(env, 'api')` - Service bindings

### User Roles & Access Control
Polaris implements a **caregiver-first model** with three core roles:
- **Patient**: Owns health data, invites caregivers, uses AI assistant
- **Caregiver**: Family/friends with granted access to patient data, secure messaging, role-aware AI
- **Admin**: Platform administration

**Authorization Guards** (`app/lib/guards/caregiver-guards.server.ts`):
- `assertPatient(user)` - Verify user is a patient
- `assertCaregiver(user)` - Verify user is a caregiver
- `assertAdmin(user)` - Verify user is an admin
- `assertCaregiverWithAccess({ caregiverId, patientId })` - Verify caregiver has accepted access
- `assertPatientDataAccess({ userId, userRole, patientId })` - Verify any role can access patient data
- `canAccessPatientData({ userId, userRole, patientId })` - Non-throwing access check

**Key Access Control Rules**:
- Caregivers only access data from patients who explicitly invited them with `status: "accepted"`
- Patient-caregiver relationships tracked in `patient_caregivers` table
- Messaging requires active relationship (`message_threads` references `patient_caregivers`)
- Always check relationship status before granting caregiver access to patient data

### Database Schema (Drizzle + D1)
Schema defined in `app/lib/database/schema.ts`. Key table groups:

**Authentication** (Better Auth):
- `user` - Core user table with role field ("patient" | "caregiver" | "admin")
- `session` - Session management
- `account` - OAuth accounts

**Patient & Caregiver**:
- `patient_profiles` - Patient health details
- `patient_caregivers` - Patient-caregiver relationships with invitation workflow
- `care_team_members` - Legacy care team (being deprecated)

**Messaging**:
- `message_threads` - Conversation threads between patient and caregiver
- `messages` - Individual messages with dual read tracking (readByPatient, readByCaregiver)
- `message_attachments` - File attachments in messages

**Documents & Ingestion**:
- `documents` - Medical document uploads
- `document_processing_jobs` - Async processing pipeline
- `document_insights` - AI-extracted insights
- `document_entities` - Extracted medical entities

**AI Assistant**:
- `assistant_sessions` - Chat sessions with role-aware context
- `assistant_messages` - Chat history
- `assistant_usage_daily` - Usage tracking
- `patient_context_snapshots` - Cached patient context summaries

**Patient Experience**:
- `timeline_events` - Health journey timeline
- `biomarker_results` - Lab results tracking
- `patient_self_reports` - Patient-reported symptoms

**Clinical Intelligence**:
- `clinical_trial_matches` - Matched trials
- `guideline_assessments` - Clinical guideline compliance
- `deep_research_requests` - Research deep dives

**Data Marketplace**:
- `data_campaigns` - Research campaigns
- `patient_consents` - Consent management
- `reward_ledger_entries` - Payment tracking
- `payment_batches` - Batch payment processing

### React Router v7 Architecture

**CRITICAL**: This codebase uses React Router v7 (NOT React Router v6 or Remix patterns).

**Route Configuration**:
- Routes defined explicitly in `app/routes.ts` (NOT file-based routing)
- Use kebab-case file names (e.g., `product-details.tsx`)
- Route files are NOT constrained by naming conventions

**Type Generation**:
- Types are **auto-generated** in `./+types/[routeName]` relative to each route file
- **ALWAYS** import as `import type { Route } from "./+types/[routeName]"`
- **NEVER** use relative paths like `../+types/[routeName]`
- Run `pnpm typecheck` or `pnpm typegen` after adding/renaming routes
- Dev server auto-generates types

**Route Module Pattern**:
```tsx
import type { Route } from "./+types/product";

export async function loader({ params }: Route.LoaderArgs) {
  return { data: await getData(params.id) };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  return redirect("/success");
}

export default function Product({ loaderData }: Route.ComponentProps) {
  return <div>{loaderData.data}</div>;
}
```

**Type-Safe URLs**:
```tsx
import { Link, href } from "react-router";

<Link to={href("/products/:id", { id: product.id })}>View</Link>
```

**Layout Routes**:
- Use `<Outlet />` from "react-router" to render child routes
- **NEVER** use `children` prop in layout components

### Service Layer Pattern
Business logic lives in `app/lib/services/*.server.ts`:
- `caregiver-access.server.ts` - Relationship verification
- `messaging.server.ts` - Message threading and delivery
- `assistant-workspace.server.ts` - AI assistant with role-aware prompts
- `document-actions.server.ts` - Document operations
- `clinical-trials.server.ts` - Trial matching
- `guideline-assessments.server.ts` - Guideline compliance
- `data-marketplace.server.ts` - Campaign and consent management
- `share-rooms.server.ts` - Secure data sharing

Services accept `env: Env` parameter and use binding registry functions to access Cloudflare resources.

### AI Assistant Implementation
The AI assistant (`app/lib/assistant/`) uses **role-aware personas**:
- **Patient Persona**: Empathetic, supportive, health education focused
- **Caregiver Persona**: Professional, data-driven, care coordination focused

Context assembly:
- Patient profiles
- Recent documents and insights
- Timeline events and biomarkers
- Guidelines and trial matches

Session management tracks `sessionType: "patient" | "careteam" | "admin"` to apply appropriate persona.

## Important Development Patterns

### Working with Bindings
**ALWAYS** access Cloudflare resources through `workers/shared/bindings.ts`:
```typescript
import { getDatabaseBinding, getKvBinding } from '@workers/shared/bindings';

const db = getDatabaseBinding(env);
const kv = getKvBinding(env);
```

After adding new bindings to `wrangler.jsonc`, run `pnpm typegen` to regenerate types.

### Authorization in Loaders/Actions
**ALWAYS** check access before returning patient data:
```typescript
import { assertPatientDataAccess } from '~/lib/guards/caregiver-guards.server';

export async function loader({ context, params }: Route.LoaderArgs) {
  const session = await auth.api.getSession({ headers: context.request.headers });
  if (!session?.user) throw redirect('/auth/sign-in');

  await assertPatientDataAccess({
    userId: session.user.id,
    userRole: session.user.role,
    patientId: params.patientId,
  });

  // Now safe to return patient data
}
```

### Caregiver-Patient Relationship Checks
When caregivers access patient data:
```typescript
import { hasCaregiverAccess } from '~/lib/services/caregiver-access.server';

const hasAccess = await hasCaregiverAccess({
  patientId,
  caregiverId: session.user.id
});

if (!hasAccess) {
  throw new Error('Access denied');
}
```

### Messaging Between Patients & Caregivers
Messages require an active relationship:
```typescript
import { getOrCreateThread, sendMessage } from '~/lib/services/messaging.server';

const thread = await getOrCreateThread({ patientId, caregiverId });
await sendMessage({
  threadId: thread.id,
  senderId: session.user.id,
  senderRole: session.user.role,
  content: messageText,
});
```

Unread counts are dual-tracked: `unreadCountPatient` and `unreadCountCaregiver`.

### Testing Strategy
Tests use Vitest with jsdom environment:
- Component tests: `*.test.tsx`
- Service tests: `*.server.test.ts`
- Integration tests: `*.integration.test.ts`

Mock Cloudflare Workers runtime via `tests/mocks/cloudflare-workers.ts`.

Run single test: `vitest run tests/messaging.server.test.ts`

### Import Aliases
- `~/*` - Maps to `app/*`
- `@workers/*` - Maps to `workers/*`

## Common Workflows

### Adding a New Route
1. Add route to `app/routes.ts`
2. Create route file in `app/routes/` (use kebab-case)
3. Run `pnpm typegen` to generate types
4. Import types as `import type { Route } from "./+types/[routeName]"`
5. Implement loader/action/component using `Route.*` types

### Adding a New Database Table
1. Add table definition to `app/lib/database/schema.ts`
2. Run `pnpm db:generate` to create migration
3. Review migration in `drizzle/` directory
4. Run `pnpm db:apply` to apply locally
5. Update seed data in `app/lib/database/seed.sql` if needed

### Adding a New Service
1. Create `*.server.ts` file in `app/lib/services/`
2. Export functions that accept `env: Env` parameter
3. Use binding registry functions to access D1/KV/R2
4. Implement authorization checks with guards
5. Create corresponding test file in `tests/`

### Working with Document Processing
Documents follow an async pipeline:
1. Upload → `documents` table (status: "pending")
2. Queue job → `document_processing_jobs` table
3. Worker processes → extracts text, entities, insights
4. Update status → "ready" or "failed"
5. Results stored in `document_insights` and `document_entities`

### Deploying Changes
1. Run `pnpm lint` and `pnpm test` locally
2. Commit changes (Lefthook runs pre-commit checks)
3. Push to repository (CI runs lint, typecheck, tests)
4. Deploy: `pnpm deploy` (or use Wrangler versioned deployments)
5. Apply migrations: `pnpm db:apply-prod`
6. Monitor deployment via `docs/operations/slo-dashboard.md`

## Security Considerations

- **Never** bypass authorization guards
- **Always** validate caregiver access before returning patient data
- **Always** check relationship status is "accepted" before granting access
- Soft delete sensitive records (use `deletedAt` fields)
- Use TypeScript assertion functions to enforce access patterns
- Review `docs/operations/security-review.md` before major changes

## References

- Operational guides: `docs/operations/`
- React Router v7 rules: `.cursor/rules/react-router-v7.mdc`
- Database schema: `app/lib/database/schema.ts`
- Binding registry: `workers/shared/bindings.ts`
- Authorization guards: `app/lib/guards/caregiver-guards.server.ts`
