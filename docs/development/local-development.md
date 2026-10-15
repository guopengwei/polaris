# Local development

## Repair incompatible Wrangler state

If Wrangler reports that local persisted state is incompatible, preview the
repair target first and then opt into the move:

```sh
pnpm wrangler:state-repair
pnpm wrangler:state-repair -- --write
```

Write mode renames `.wrangler/state` to a timestamped
`.wrangler/state-backup-*` directory and creates a fresh empty state directory;
it never deletes the backup. To restore it, stop local Wrangler, move the new
`.wrangler/state` aside, and rename the reported backup path back to
`.wrangler/state`.

Polaris uses pnpm, React Router, Vite, and Wrangler. Local commands run against
local Cloudflare emulation unless the command explicitly includes `--remote`
or a named remote environment.

## Prerequisites

- Node.js compatible with the versions resolved by `pnpm-lock.yaml`
- the pnpm version declared by `packageManager` in `package.json`
- a Cloudflare account and Wrangler login for remote operations only

Use the checked-in pnpm lockfile. Do not introduce `package-lock.json`.
Use Corepack when a globally installed pnpm selects a different major version:
`corepack pnpm --version` should resolve the repository's declared version.
For reproducible verification, use `corepack pnpm install --frozen-lockfile`.

## First run

```bash
pnpm install
pnpm env:generate
cp .dev.vars.example .dev.vars
# Replace placeholders in .dev.vars.
pnpm env:check
pnpm typegen
pnpm db:apply
pnpm db:seed
pnpm dev
```

`pnpm env:generate` derives the example file from
`config/env.manifest.json`; it does not create real secrets. `.dev.vars` is
gitignored and is the local source for secrets used by the development
runtime.

`pnpm dev` starts React Router's Vite development server. Use `pnpm start` when
you need Wrangler's local Worker runtime and scheduled handlers via
`--test-scheduled`. Queue consumers are not a complete multi-Worker local stack;
the repository provides targeted tests and queue harnesses for those paths.

## Common workflows

| Task | Command |
| --- | --- |
| Build the Workers application | `pnpm build` |
| Generate Wrangler and route types | `pnpm typegen` |
| Run the full static-quality gate | `pnpm lint` |
| Run all tests once | `pnpm test` |
| Run one test file | `pnpm exec vitest run tests/<file>.test.ts` |
| Run tests in watch mode | `pnpm test:watch` |
| Apply local D1 migrations | `pnpm db:apply` |
| Load the canonical local seed | `pnpm db:seed` |
| Create/reset a local admin | `pnpm db:create-admin` |
| Exercise local queue processing | `pnpm queue:process` |
| Exercise stuck-document recovery | `pnpm queue:process-stuck` |
| Check representative route budgets after a build | `pnpm perf:route-budgets` |
| Run configured Playwright/axe staging checks | `pnpm test:e2e` |

Run `pnpm <script> -- --help` for a script that implements argument help. The
complete command inventory lives in `package.json`.

`pnpm perf:route-budgets` reads `build/client`, so run `pnpm build` first.
Browser checks require `PLAYWRIGHT_BASE_URL`. Authenticated persona checks also
require the patient, caregiver, or admin email/password pairs documented in
[Testing and quality](testing-and-quality.md); missing persona credentials skip
only those authenticated cases.

PDF rendering also needs the full pinned font assets in the local R2 bucket;
the browser's static fonts and committed test subsets are not substitutes.
Follow [Report PDFs](../operations/report-pdf.md) for local provisioning. A
successful app build or Worker dry run does not verify runtime initialization
or multilingual PDF rendering; see
[Testing and quality](testing-and-quality.md#pdf-runtime-and-visual-verification).

## Repository map

```text
app/                 React Router UI, routes, and server-side application logic
workers/             deployed Worker entrypoints and shared Worker modules
tests/               Vitest suites and test doubles
drizzle/             ordered D1 SQL migrations
scripts/             deployment, environment, maintenance, and audit tools
config/              environment manifest and bundled guideline content
public/               static assets and fonts
wrangler*.jsonc       per-target Cloudflare configuration
docs/                 current docs, evidence, and historical delivery records
```

Within `app/`, route modules live in `routes/`, reusable UI in `components/`,
browser hooks in `hooks/`, and domain/runtime modules in `lib/`. Import app code
through `~/*` and Worker code through `@workers/*` where those aliases improve
clarity.

## Adding configuration

For a plain runtime variable, add the default and description to
`config/env.manifest.json`, then add the value to every applicable Wrangler
environment. For a secret, also add its Worker mapping to
`scripts/env/push-secrets.mjs`. Regenerate and validate the local template:

```bash
pnpm env:generate
pnpm env:check
pnpm typegen
```

See [Configuration](../reference/configuration.md) before changing a binding,
secret, release gate, model, or external-provider setting.

## Database changes

Change `app/lib/database/schema.ts`, generate a migration, review the SQL, and
apply it locally. A generated migration is not correct merely because it
applies to an empty database; test it against representative existing state and
keep cross-product workflows resumable. See
[Database operations](../operations/database.md).
