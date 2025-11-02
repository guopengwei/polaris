# React Router v7 with Better auth.

This template features React Router v7, Better auth, Drizzle ORM, and D1, designed for deployment on Cloudflare Workers.

## 🔐 Authentication Features

This template implements a complete authentication system using Better Auth with the following features:

- 📧 **Email and Password Authentication** - Secure login with email and password
- 🔑 **Password Recovery** - Forgot password and reset password functionality
- 🔄 **Social Login** - Sign in with Google accounts
- 👤 **Session Management** - Secure session handling with Cloudflare KV storage
- 🗑️ **Account Management** - Including account deletion functionality
- 👑 **Admin Panel** - Complete admin dashboard with user management, role-based access control

## ⭐ Core Features

- 🚀 Server-side rendering
- ⚡️ Hot Module Replacement (HMR)
- 📦 Asset bundling and optimization
- 🔄 Data loading and mutations
- 🔒 TypeScript by default
- 🎉 [TailwindCSS](https://tailwindcss.com/) and [Shadcn](https://ui.shadcn.com/) for UI styling
- 🔑 [Better Auth](https://better-auth.com/) for authentication
- 🌧️ [Drizzle ORM](https://orm.drizzle.team/) for database
- 🛢️ Cloudflare D1 for database
- 📁 Cloudflare KV for caching
- 📖 [React Router docs](https://reactrouter.com/)

## System Architecture

The Polaris deployment runs entirely on Cloudflare Workers. Traffic enters through the edge, and each worker shares bindings for stateful services (D1, R2, KV, queues, analytics). The diagrams below capture the main components and their critical flows.

### Worker Responsibilities

- **App / API** – React Router UI and mutation endpoints share transactional access to D1. The API worker wraps document + job inserts in a single transaction and fails fast if queue bindings are missing so uploads never stall.
- **Document ingestion** – Validates checksums, extracts content when possible, and records placeholder summaries for binary payloads while still dispatching downstream AI work.
- **AI pipeline** – Queues AI summaries with idempotent keys, honours Gemini model parameters, and only retries on known transient failures.
- **Notifications** – Scheduled runs drain overdue reminder schedules in capped batches, logging throughput for observability.
- **Payments** – Pushes batch metadata + provider outcomes into D1, tracks retry attempts, and escalates non-retryable errors via alerts.

### Overview
```
                               +-----------+
                               |  Browser  |
                               +-----------+
                                      |
                                      v
        +-----------------------------------------------------------------+
        |                    Cloudflare Workers Edge                      |
        |                                                                 |
        |  +----------------------+            +----------------------+   |
        |  | App Worker           |<---------->| KV Namespace (APP_KV)|   |
        |  | (React Router UI)    |            +----------------------+   |
        |  +----------+-----------+                       ^              |
        |             |  loader/mutation HTTP             | sessions     |
        |             v                                   |              |
        |  +----------------------+        queue events   |              |
        |  | API Worker           |-----------------------+              |
        |  | (mutations, auth)    |                       |              |
        |  +----+--------+---+----+                       |              |
        |       |        |   |                            |              |
        |       |        |   |              +-------------------------+  |
        |       |        |   +------------->| Document Worker         |  |
        |       |        |                  | (ingestion, chunking)   |  |
        |       |        |                  +-----------+-------------+  |
        |       |        |                              |                |
        |       |        +------------------------------+                |
        |       |                          +-------------------------+   |
        |       +------------------------->| AI Worker (Gemini)      |   |
        |                                  +-------------------------+   |
        |       +------------------------->| Notifications Worker    |   |
        |                                  +-------------------------+   |
        |       +------------------------->| Payments Worker         |   |
        |                                  +-------------------------+   |
        |                                                                 |
        |  +--------------+        +---------------+      +-------------+ |
        |  | D1 Database  |<-------| R2 Bucket     |<-----| Document UIs| |
        |  +--------------+        +---------------+      +-------------+ |
       |          ^                       ^                     ^        |
       |          | SQL + metadata        | binary storage      | metrics |
       |          |                       |                     |         |
       |  +-----------------------------------------------+               |
       |  | Analytics Engine Dataset (polaris-metrics)    |               |
       |  +-----------------------------------------------+               |
       +-----------------------------------------------------------------+

## 🧪 Testing

Run the full quality gates before shipping:

```bash
pnpm lint                 # biome + tsc
pnpm vitest run           # uses the Vitest threads pool for stability
```

Individual specs can still be targeted (e.g. `pnpm vitest run tests/documents.binary-ingest.test.ts`) when iterating on a specific worker or queue flow.
```

### Critical Path: User Requests & Sessions
```
+-----------+      1. HTTPS request       +--------------------+
|  Browser  | --------------------------> |  App Worker (UI)   |
+-----------+                             +----------+---------+
            2. mutation fetch                        |
            -----------------------------------------+
                                                    v
                                        +-----------------------+
                                        | API Worker (auth/API) |
                                        +----+------------------+
                                             | 3. session lookup
                                             v
                                       +-------------+
                                       | APP_KV KV  |
                                       +-------------+
                                             |
                                             | 4. SQL read/write
                                             v
                                       +-------------+
                                       |   D1 DB     |
                                       +-------------+
```

### Critical Path: Document Ingestion & AI Summaries
```
1. Upload metadata via API Worker
2. API enqueues ingestion job on the document queue

+-----------+        ingest payload         +----------------------+
|  API      | ----------------------------> |  Document Worker     |
|  Worker   |                                | (stream from R2)     |
+-----+-----+                                +----------+----------+
      | 3. R2 fetch via binding                         |
      v                                                 v
+-------------+                                +-----------------+
|  R2 Bucket  |<------------------------------- | Chunk & Manifest|
+-------------+                                +-----------------+
      |                                                 |
      | 4. Persist insights + manifest                  |
      v                                                 v
+-------------+                                +-----------------+
|   D1 DB     |<--------------------------------| AI Worker (LLM)|
+-------------+    5. summaries + status        +-----------------+
```

### Critical Path: Reminders & Payments
```
1. API Worker schedules work on queues
2. Background workers consume events and call downstream integrations

        +-------------+      enqueue reminder       +----------------------+
        | API Worker  | --------------------------> | Notifications Worker |
        +------+------+                              +----------+----------+
               |  enqueue payout                               |
               v                                                v
        +-------------+                               +-------------------+
        | Payments Q  | --> +-------------------+ --> | Payments Worker   |
        +-------------+     | External Provider |     +-------------------+
               |            +-------------------+             |
               | metrics & status updates                     |
               v                                              v
        +-------------+                               +-------------------+
        | Analytics   |<------------------------------| D1 DB (statuses)  |
        +-------------+                               +-------------------+
```

## Demo

Here's a preview of the app:

<div style="display: flex;">
  <img src="./.assets/login.jpeg" width="45%" />
  <img src="./.assets/settings.jpeg" width="45%" />
</div>

For more demo images, check the **.assets** directory.

## Links

React Router v7 Authentication Demo Series:
- [React Router v7 Cloudflare workers template](https://github.com/foxlau/react-router-v7-cloudflare-workers) - React Router v7 Cloudflare workers template.
- [React Router v7 with Remix Auth](https://github.com/foxlau/react-router-v7-remix-auth) - Multi-strategy authentication demo using Remix Auth

## Getting Started

### Installation

Install the dependencies:

```bash
git clone https://github.com/foxlau/react-router-v7-better-auth.git
pnpm install
```

### Development

Run an initial database migration:

```bash
pnpm env:generate
cp .dev.vars.example .dev.vars
pnpm env:check
cp wrangler.jsonc.example wrangler.jsonc
pnpm db:apply
pnpm db:seed
```

Refer to [`docs/secrets.md`](./docs/secrets.md) for the full secrets and environment workflow.

If you modify the Drizzle ORM schema, please run `pnpm db:generate` first. If you need to delete the generated SQL migrations, execute `pnpm db:drop` and select the SQL migration you wish to remove.

### Testing

Run the Vitest suite, which now includes in-memory D1 integration checks for the Better Auth flows and Drizzle migrations:

```bash
pnpm test
```

Start the development server with HMR:

```bash
pnpm dev
```

Your application will be available at `http://localhost:5173`.

### Database Commands

- `pnpm db:generate` - Generate new database migration files
- `pnpm db:apply` - Apply migrations to local database
- `pnpm db:apply-prod` - Apply migrations to production database
- `pnpm db:drop` - Remove generated SQL migrations (interactive)
- `pnpm db:seed` - Seed local database with initial data from `app/lib/database/seed.sql`
- `pnpm db:create-admin` - Create or reset the default admin account in the local D1 database
- `pnpm db:seed-prod` - Seed production database with initial data from `app/lib/database/seed.sql`

#### Default Users
- **Regular User**: `john@example.com` / `user@9900` (seeded via `seed.sql`)
- **Admin User**: run `pnpm db:create-admin` to provision `admin@example.com` / `admin@8899`

## Building for Production

Create a production build:

```bash
pnpm build
```

## Deployment

Deployment is done using the Wrangler CLI.

### Provision Cloudflare resources

1. Copy the example Wrangler config and update it with your account IDs:
   ```bash
   cp wrangler.jsonc.example wrangler.jsonc
   ```
2. Create a D1 database for each environment (Cloudflare generates unique IDs – capture both the primary and preview UUIDs):
   ```bash
   npx wrangler d1 create rr7-better-auth
   # Optional: create a staging database
   npx wrangler d1 create rr7-better-auth-staging
   ```
   - Paste the returned `database_uuid` (and `uuid` for the preview binding) into the `d1_databases` blocks inside `wrangler*.jsonc`.
   - If you need to look up the IDs again, run `npx wrangler d1 list` or `npx wrangler d1 info <NAME>`.
3. Apply migrations to the new database before the first deploy:
   ```bash
   pnpm db:apply-prod                             # remote migrations against production
   npx wrangler d1 migrations apply DB --remote --env staging
   ```
4. Create the R2 bucket that backs document storage (use distinct buckets per environment when possible):
   ```bash
   npx wrangler r2 bucket create rr7-better-auth
   npx wrangler r2 bucket create rr7-better-auth-staging
   ```
   - Update the `r2_buckets` section in each `wrangler*.jsonc` with the bucket names you created.
   - Validate access by running `npx wrangler r2 object list rr7-better-auth`.
5. Create the KV namespace that Better Auth sessions use:
   ```bash
   npx wrangler kv namespace create APP_KV
   npx wrangler kv namespace create --preview APP_KV_PREVIEW
   ```
   - Store the namespace IDs in the `kv_namespaces` block.
6. Regenerate typing information for the updated bindings:
   ```bash
   pnpm typegen
   ```
7. Commit the `wrangler*.jsonc` updates **without** real IDs; keep production values in a secure store and apply them via deployment pipelines.

To deploy directly to production:

```sh
pnpm db:apply-prod
pnpm deploy
```

To deploy a preview URL:

```sh
pnpm deploy:version
```

You can then promote a version to production after verification or roll it out progressively.

```sh
pnpm deploy:promote
```

## Questions

If you have any questions, please open an issue.

## Contributing

Read [AGENTS.md](./AGENTS.md) for project structure, tooling, and contribution guidelines.
