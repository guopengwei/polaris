# Polaris Deployment Runbook

Polaris deploys multiple independent Cloudflare Workers. Cloudflare does not
provide an atomic transaction across those Workers, so every release must use
the preflight and recovery sequence below.

## Prerequisites

1. Authenticate Wrangler with the intended Cloudflare account:
   `pnpm exec wrangler login`.
2. Use a reviewed release commit. Do not deploy a dirty or unreviewed branch to
   production.
3. Create separate secret files from `.dev.vars.example`:

   ```bash
   cp .dev.vars.example .dev.vars.staging
   cp .dev.vars.example .dev.vars.production
   ```

   Staging must use test/sandbox credentials, including a Stripe test key.
   Never copy the production secret file into the staging profile.
4. For staging, copy
   `config/deployment-resources.example.json` to the git-ignored
   `config/deployment-resources.json`. Replace every placeholder with a
   provisioned staging-only D1 database, KV namespace, R2 bucket, Analytics
   Engine dataset, queue, dead-letter queue, verified email sender, URL, admin
   identifier, and Stripe test resource.
5. Confirm all generated service targets correspond to the staging Worker names
   in the manifest. The validator rejects missing mappings, duplicate queue or
   service targets, production resource reuse, and service names that do not
   match generated Workers.

Wrangler `deploy --dry-run` validates configuration and bundles locally. It
does **not** prove that remote KV, R2, Analytics, Queue, email, or service
resources exist, and it does not prove secrets are present. Before the first
staging deployment, verify those resources in the Cloudflare dashboard or with
read-only Wrangler/API inventory commands. Verify the required secret names for
every Worker against `WORKER_SECRETS` in
`scripts/env/push-secrets.mjs`.

## 1. Validate and push secrets

The package scripts must point at target-specific files:

```bash
pnpm env:check:staging
pnpm env:push:staging

pnpm env:check:production
pnpm env:push:production
```

Production is the top-level Wrangler environment; there is intentionally no
`--env production`. The secret script requires the explicit `--production`
marker for production and rejects an empty or ambiguous target.

## 2. Verify migrations

The Drizzle journal is authoritative. Do not maintain a handwritten list of
"current" migrations.

```bash
pnpm db:migrations:latest
pnpm db:migrations:status:staging
pnpm db:migrations:status:production
```

If migrations are pending, review every SQL file reported by Wrangler, confirm
the target recovery point, then apply and verify:

```bash
pnpm db:migrations:apply:staging
pnpm db:apply-prod
```

D1 migrations are not a transactional rollback boundary. Prefer additive,
backward-compatible migrations and use a forward corrective migration when
recovery is necessary.

## 3. Run the non-mutating preflight

Staging is mandatory for clinical or AI-path changes.

```bash
pnpm deploy:preflight:staging
pnpm deploy:preflight:production
```

The preflight:

- validates the complete target manifest before building;
- generates standalone named-environment configs instead of relying on
  Wrangler's non-inherited bindings;
- runs `wrangler deploy --dry-run` for every Worker before changing one;
- uses a source-root D1 config and blocks when migrations remain pending; and
- removes generated configs on success or failure.

Do not combine `--preflight-only` with the script's simulation
`--dry-run`; that combination is rejected because it would skip real
validation.

## 4. Record rollback data

Immediately before deployment, record the active deployment/version identifiers
for every target Worker in the release ticket. For example:

```bash
pnpm exec wrangler deployments list --config wrangler.ai.jsonc --json
pnpm exec wrangler versions list --config wrangler.ai.jsonc --json
```

Use the generated staging Worker names/configs for staging. This is an external
operator step until the orchestrator captures baselines automatically.

## 5. Deploy

```bash
pnpm deploy:all:staging
# Complete target smoke tests and clinical release checks.
pnpm deploy:all:production
```

The orchestrator deploys service Workers, the main application, operational
Workers, and analytics Workers in a reviewed order. It stops at the first
failure; it never skips a failed Worker and continues into later phases.

## 6. Post-deployment verification

1. Verify the target release identifier, health endpoints, and static assets.
2. Sign in with a target-environment test account. Never use a production
   patient account for staging validation.
3. Confirm every Worker version matches the release and no Worker is
   crash-looping.
4. Confirm all required secrets are present and no staging Worker references a
   production D1, KV, R2, queue, service, email sender, URL, or Stripe key.
5. Run document ingestion, AI summary, deep-search, second-opinion, and trial
   matching smoke cases appropriate to the change.
6. Confirm `llm.usage` Analytics Engine events contain only fixed
   provider/feature/model/status dimensions and numeric usage values.
7. Check queue depth, dead-letter queues, D1 errors, cost-monitor output, and
   alert delivery for one complete cron interval.
8. Record results, deployed versions, migration tip, and operator in the release
   ticket before enabling clinical AI release flags.

## Partial-release recovery

If one or more Workers deployed before a later failure:

1. Stop. Do not manually skip the failed Worker.
2. Record the successful Worker names printed before the failure.
3. Compare each active version with the pre-release identifiers in the release
   ticket.
4. If deployed versions are backward-compatible with the current database and
   remaining Workers, fix the cause, rerun the complete preflight, and restart
   the ordered deployment.
5. Otherwise roll changed Workers back to the recorded versions in reverse
   deployment order.
6. Do not attempt to roll back an applied D1 migration. Restore from the
   approved recovery point or deploy a forward corrective migration.
7. Repeat the full smoke checklist.

## Analytics monitor cutover

`wrangler.analytics.jsonc` is the canonical merged analytics Worker. Keep the
legacy analytics configs only during the overlap window. Observe one full cron
cycle before deleting legacy Workers in that target environment.
