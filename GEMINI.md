# Polaris Web Platform Context

## 1. Project Overview
Polaris is a comprehensive healthcare patient management platform deployed on Cloudflare Workers. It empowers patients to manage health data, collaborate with support teams, and leverage AI-powered insights using Google Gemini.

## 2. Technology Stack
- **Runtime**: Cloudflare Workers (V8 isolates).
- **Framework**: React Router v7 (SSR).
- **Language**: TypeScript (Strict mode).
- **Database**: Cloudflare D1 (SQLite) with Drizzle ORM.
- **Storage**: Cloudflare R2 (Documents).
- **Queues**: Cloudflare Queues (Async processing).
- **Auth**: Better Auth (OAuth, Email/Pass) & explicit header-based auth.
- **AI**: Google Gemini 3 Pro.
- **Styling**: Tailwind CSS + Radix UI + Shadcn/UI patterns.
- **Linting/Formatting**: Biome.
- **Testing**: Vitest.

## 3. Key Directories & Files
- **`app/`**: Main application code.
    - **`routes.ts`**: Route definitions (React Router v7 config).
    - **`routes/`**: Route modules (UI + Loaders/Actions).
    - **`components/`**: UI components (`ui/` for primitives, `patient/` & `caregiver/` for specific domains).
    - **`lib/`**: Shared utilities, database schema (`database/schema.ts`), and service logic.
- **`workers/`**: Microservice worker entry points (`app`, `api`, `doc`, `ai`, etc.).
- **`drizzle/`**: SQL migrations.
- **`tests/`**: Vitest test suites (Unit, Integration, E2E).
- **`wrangler.jsonc`**: Main worker configuration.
- **`scripts/`**: Operational scripts (deployment, db management, env generation).

## 4. Development Conventions

### Coding Style
- **Format/Lint**: Use `pnpm lint` (Biome). Double quotes, 2-space indent.
- **Imports**: Use `~/*` for app code and `@workers/*` for worker shared code.
- **Naming**: PascalCase for components, kebab-case for files.

### Authentication & Authorization
- **Mechanism**: Explicit header-based authentication. **DO NOT** use middleware.
- **Pattern**:
  ```typescript
  export async function loader({ request }: Route.LoaderArgs) {
    const { user } = await requireUser(request.headers);
    // ...
  }
  ```
- **Helpers**: `requireUser`, `getCurrentUser`, `getCurrentSession` from `~/middlewares/auth-guard`.

### Database
- **ORM**: Drizzle ORM.
- **Schema**: `app/lib/database/schema.ts`.
- **Migrations**:
  1. Modify schema in `schema.ts`.
  2. Run `pnpm db:generate`.
  3. Run `pnpm db:push` (local) or `pnpm db:apply-prod` (remote).

### Worker Architecture
- **Service Binding**: Workers communicate via Service Bindings defined in `wrangler.jsonc`.
- **Queues**: Heavy lifting (doc processing, AI) is offloaded to queues.

## 5. Common Tasks & Commands

| Task | Command |
| :--- | :--- |
| **Start Dev Server** | `pnpm dev` |
| **Run Tests** | `pnpm test` (All) or `pnpm vitest run <path>` |
| **Lint & Fix** | `pnpm lint:fix` |
| **Type Check** | `pnpm typecheck` |
| **DB Migration (Gen)** | `pnpm db:generate` |
| **DB Push (Local)** | `pnpm db:push` |
| **Deploy** | `pnpm deploy` (App worker) or `pnpm deploy:all` (All workers) |

## 6. Important Notes for AI Agent
- **Terminology**: User facing "Support Team" = Internal Code "Caregiver" (e.g., `caregiver_access` table, `routes/dashboard/caregiver.tsx`).
- **Environment**: Validation is strict (`config/env.manifest.json`).
- **Routing**: Check `app/routes.ts` for the source of truth on URL structures.
- **Safety**: Always validate inputs with Zod. Use `reportError` for observability.
