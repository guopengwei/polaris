# Deployment Guide

## Prerequisites

*   Node.js >= 18.19
*   pnpm >= 9
*   Wrangler CLI

## Environments

*   **Preview**: Created automatically on Pull Requests.
*   **Staging**: Deployed via `pnpm deploy:all:staging`.
*   **Production**: Deployed via `pnpm deploy:all:production`.

## Commands

```bash
# Deploy all workers to production
pnpm deploy:all:production

# Deploy specific worker
cd workers/app
pnpm deploy
```

## Secrets

- Push updated secrets before deploying: `pnpm env:push -- --env <staging|production>`
- Ensure `GEMINI_API_KEY` is set; it is required by the `wrangler.molecular-tumor-board` worker for Deep Research tasks.

## Admin provisioning checklist

- Add your operator IDs to `ADMIN_USER_IDS` in the target `wrangler*.jsonc`.
- Create or reset an admin account in the target D1 database (local: `pnpm db:create-admin`; remote: run the same SQL via `wrangler d1 execute DB --env <env> --command "<sql>"` with strong credentials).
- Sign in at `/auth/sign-in` and confirm `/admin` loads with full access. See `docs/operations/admin-manual.md` for detailed steps.
