# Deployment And Environment Runbook

Use this runbook for secret management, deployment, rollout validation, and
rollback planning.

## Scope

This repo deploys multiple workers, not a single service. Always think in terms
of a worker fleet:

- main app worker
- service workers
- queue consumers
- analytics monitors

## Secret Management

Secrets are defined by `config/env.manifest.json` and managed by:

- `pnpm env:generate`
- `pnpm env:check`
- `pnpm env:push`
- `pnpm env:push:staging`
- `pnpm env:push:production`

## Standard Pre-Deploy Checks

1. Validate secrets.

   ```bash
   pnpm env:check
   ```

2. Refresh types if bindings changed.

   ```bash
   pnpm typegen
   ```

3. Run static validation.

   ```bash
   pnpm lint
   ```

4. Run the most relevant tests for the changed area.

   ```bash
   pnpm test -- tests/<target>.test.ts
   ```

## Deployment Paths

### Main production rollout

Use the scripted worker fleet deployment:

```bash
pnpm deploy:all:production
```

or, if you intentionally rely on default production behavior:

```bash
pnpm deploy:all
```

### Dry run

```bash
pnpm deploy:all:dry-run
```

### Single-worker deploy

Use Wrangler directly when you need to limit blast radius:

```bash
pnpm build
pnpm exec wrangler deploy --config build/server/wrangler.json # main app
pnpm exec wrangler deploy --config wrangler.<target>.jsonc    # other workers
```

## Environment Notes

The repo advertises staging commands, but environment support is not uniform
across all `wrangler*.jsonc` files. Before using `--env staging` or
`--env development`:

1. verify the target `wrangler*.jsonc` actually defines that environment
2. confirm the runtime code accepts the corresponding `ENVIRONMENT` value
3. avoid assuming fleet-wide staging parity

Treat partial environment support as an operational risk until the configs are
normalized.

## Recommended Rollout Order

The deployment script already orders workers by dependency:

1. service workers
2. main app worker
3. queue consumers
4. analytics workers

Do not reverse that order manually unless you are intentionally isolating a
single service worker change.

## Post-Deploy Verification

After deployment:

1. open the app and verify auth works
2. test at least one patient route and one caregiver route
3. hit a lightweight API endpoint
4. confirm metrics are still writing
5. if AI/report code changed, trigger one job and confirm the full lifecycle
6. verify scheduled workers are enabled as expected for the target environment

## Rollback Guidance

Rollback approach depends on the change type.

### App-only regression

- redeploy the previous app worker version
- avoid touching queue workers unless they also changed

### Service/worker regression

- redeploy the previous worker version for the affected worker
- inspect whether in-flight queue messages need replay or cleanup

### Binding/config regression

- restore the previous `wrangler*.jsonc`
- rerun deployment
- regenerate types locally before the next change

### Secret regression

- correct `.dev.vars`
- rerun the appropriate `env:push*` command
- redeploy if startup-time env validation is involved

## High-Risk Change Types

- auth configuration changes
- queue binding changes
- worker name changes
- D1 schema changes
- billing and Stripe webhook changes
- AI runtime/provider changes
