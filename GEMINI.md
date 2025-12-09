# Polaris Web Platform - Gemini Context

## Project Overview
Polaris is a comprehensive healthcare patient management platform built on the Cloudflare ecosystem. It empowers patients to manage health data, collaborate with support teams ("caregivers"), and leverage AI for clinical insights.

**Key Features:**
- **Patient Dashboard:** Health records, timeline events, biomarker tracking, and task management.
- **Support Team Workspace:** Tools for caregivers to monitor patients, message securely, and coordinate care.
- **AI Intelligence:** Automated document OCR/extraction, clinical guideline matching (NCCN), deep search research, and role-aware AI assistants.
- **Infrastructure:** Scalable edge architecture using Cloudflare Workers, D1 (SQLite), R2 (Storage), and Queues.

## Technical Stack
- **Runtime:** Cloudflare Workers (Edge V8 isolates).
- **Frontend:** React Router 7 (SSR) with Tailwind CSS and Radix UI.
- **Database:** Cloudflare D1 (SQLite) with Drizzle ORM.
- **Storage:** Cloudflare R2 for document binaries.
- **Queues:** Cloudflare Queues for async jobs (document processing, notifications, etc.).
- **Auth:** Better Auth (Google OAuth, Email/Password) with explicit header-based session checks.
- **AI Models:** Google Gemini 2.5 Flash, Kaopu (MedGemma/HunyuanOCR).
- **Tooling:** Biome (linting/formatting), Vitest (testing), Wrangler (deployment).

## Directory Structure
- **`app/`**: Main React Router application (SSR).
  - **`routes.ts`**: Route configuration (config-based routing).
  - **`routes/`**: Route modules (UI and loaders/actions).
  - **`components/`**: React components (UI, layout, features).
  - **`lib/`**: Shared utilities, database schema, and services.
- **`workers/`**: Backend worker services.
  - **`app/`**: Entry point for the main application.
  - **`api/`**, **`doc/`**, **`ai/`**, **`notification/`**, etc.: Specialized microservices.
  - **`shared/`**: Shared bindings and utilities across workers.
- **`drizzle/`**: SQL migration files.
- **`scripts/`**: Helper scripts for deployment, environment management, and database tasks.
- **`tests/`**: Vitest integration and unit tests.
- **`docs/`**: Operational and architectural documentation.

## Development Workflow

### 1. Initial Setup
```bash
pnpm install
pnpm env:generate && cp .dev.vars.example .dev.vars
cp wrangler.jsonc.example wrangler.jsonc
pnpm typegen
pnpm db:push
```

### 2. Running Locally
Start the development server (React Router + Workers):
```bash
pnpm dev
```

### 3. Database Management
- **Apply migrations (local):** `pnpm db:apply` or `pnpm db:push`
- **Generate migrations:** `pnpm db:generate`
- **Seed database:** `pnpm db:seed`

### 4. Testing & Quality
- **Run tests:** `pnpm test`
- **Lint/Format:** `pnpm check` / `pnpm format`
- **Typecheck:** `pnpm typecheck`

## Key Conventions

### Terminology
- **UI:** Uses "Support Team" to refer to people helping the patient.
- **Internal/Code:** Uses "caregiver" (e.g., `caregiver_access` table, `routes/dashboard/caregiver.tsx`). **Do not rename these internal identifiers.**

### Authentication
- **Explicit Checks:** No global middleware for auth.
- **Pattern:** Use `requireUser(request.headers)` in every `loader` and `action` that requires protection.
  ```typescript
  export async function loader({ request }: Route.LoaderArgs) {
    const { user } = await requireUser(request.headers);
    // ...
  }
  ```

### Worker Bindings
- Access all Cloudflare resources (KV, D1, Queues, Services) through the centralized bindings type.
- **Location:** `workers/shared/bindings.ts`.
- **Usage:** Import `Env` from the shared bindings when defining worker handlers.

### Routing
- **Config-based:** Defined in `app/routes.ts`, NOT file-system routing.
- **Structure:**
  - `/dashboard`: Main authenticated user area.
  - `/dashboard/support/$patientId`: Specialized workspace for support team members.
  - `/api`: REST API endpoints (some handled by React Router, others by the API worker).

## Architecture: Worker Services
The application is split into specialized workers defined in `wrangler.jsonc`:
- **`app`**: Frontend SSR and UI logic.
- **`api`**: External REST API.
- **`doc`**: Document ingestion, OCR, and extraction (async queue).
- **`ai`**: Background AI tasks (Deep Search, etc.).
- **`notification`**: Email and alerts.
- **`payments` / `payouts`**: Financial transactions.
- **`guideline` / `second-opinion`**: specialized medical reasoning.

Refer to `README.md` for deep dives into specific worker responsibilities.
