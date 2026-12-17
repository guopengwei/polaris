# Testing and quality

Verification should exercise the production seam and the failure modes that
matter to users: authorization, payment where applicable, durable job state,
accessibility, localization, and RTL presentation. Deployment checks are
listed in [Deployment](../operations/deployment.md).

The normal pre-merge gate is:

```bash
pnpm lint
pnpm test
pnpm build
```

`pnpm lint` is a composed gate: Biome checks, i18n scanning and locale
coverage, the D1 write-model check, the production module-size growth gate,
React Router type generation, and strict TypeScript checking. New production
TypeScript modules are limited to 1,000 lines; existing exceptions may not
grow beyond `config/module-size-baseline.json`. `pnpm build` additionally
validates the production Vite and Cloudflare bundle.

## Focused verification

Start with the smallest test that covers the changed interface, then run the
broader gate appropriate to the risk.

| Change | Minimum focused verification |
| --- | --- |
| Route loader/action or service | matching `tests/*.test.ts` plus typecheck |
| Patient-workspace behavior | D1-backed actor/capability matrix, confirmation and flag states, billing owner, and denied mutation |
| Reports index | all five families, completed-only history, authorization filtering, Effective Language, snapshot freshness, PDF availability, scoped links, date/family filters, and page boundaries |
| Caregiver Queue | search/filter/sort before pagination, deterministic ties, page-independent metrics, invalid URL fallback, and query/preference retention |
| React UI or hook | matching `*.test.tsx`, keyboard/state checks, and affected viewport review |
| Canonical route or redirect | source and destination persona, query retention, breadcrumb, return URL, and dead-end CTA checks |
| R2-backed loader fan-out | artifact-backed fixtures above the platform connection boundary plus a bounded-concurrency assertion |
| Terminal job retry | original terminal row remains unchanged; replacement identity, payment, canonical job, and queue message are verified |
| Worker queue or scheduled handler | matching Worker test, retry/idempotency cases, and config inspection |
| Scheduled email retry | due retry below cap, exhausted retry terminalization without send, future schedule exclusion, and expired-lease reclaim |
| Durable queue dispatch | persist-before-send interruption, send-before-ack interruption, duplicate delivery, stale generation rejection, payment settlement, scheduled recovery, and Wrangler cron/self-producer inspection |
| Provider structured-output boundary | request-schema assertion, valid/empty/malformed/truncated fixtures, retry classification, terminal payment, and dead-letter behavior |
| D1 schema or write flow | migration apply, focused tests, `pnpm d1:writes:check` |
| Clinical release activation | Exercise both scopes, concurrent submissions, delayed queue messages, preservation of current and stale reports, old job completion and the next request's pinned prompts. See [release integration tests](../../tests/case-refresh-future-activation.test.ts). |
| Translation or visible copy | `pnpm i18n:check` plus affected locale rendering |
| Acute clinical behavior | `pnpm clinical-safety:gate` and feature-specific tests |
| Deployment or Wrangler binding | deployment-script tests, dry run, and built-config inspection |

The clinical pipeline has additional publication boundaries. Test their failure
cases through the production services and Workers:

| Boundary | Required cases | Representative suites |
| --- | --- | --- |
| Document ownership | superseded attempts, human revision before successor-job creation, stale cleanup, R2 write before guarded pointer publication, and failed correction exclusion | `tests/clinical-pipeline/document-attempts.test.ts`, `tests/document-insights.server.test.ts` |
| Patient Snapshot | accepted sources before budgets, all-source/fact manifests, late-field preservation, explicit omissions, final withdrawal, language-stable identity, dirty recovery and competing publication | `tests/clinical-pipeline/document-snapshot.test.ts` |
| Clinical analysis input/output | pinned revisions on retry, exact source bindings and excerpts, unsupported citations, unknown values, incomplete evidence and non-success provider completion | `tests/clinical-audit-sources.test.ts`, `tests/clinical-audit-llm.test.ts`, `tests/clinical-audit-completion.test.ts` |
| Case Refresh planning | interruption after each durable phase, family-set extension, admission only after initialization, stable billing, shared tumor-type review and independent Second Opinion dispatch | `tests/clinical-pipeline/planning-recovery.test.ts` |
| Trial matching | compact screening across 100 candidates, complete registry checklists, evidence references, ready continuations, shared capacity and provider backoff | `tests/trial-matcher.compact-screening.test.ts`, `tests/trial-matcher.parallel.test.ts` |
| Immutable reports and delivery | repeated equal inputs with distinct result IDs, replay of one execution, completed-content protection, historical-route authorization, effective source language and PDF retry identity | `tests/clinical-pipeline/report-publication.test.ts`, `tests/clinical-pipeline/pdf-recovery-history.test.ts` |
| PDF presentation | extracted Unicode, mixed scripts, required notices, link annotations, inline emphasis, table pagination and governed trial detail | `tests/clinical-pipeline/pdf-rendering.test.ts`, `tests/pdf.worker.test.ts` |

Run the grouped clinical regressions with:

```bash
pnpm exec vitest run tests/clinical-pipeline tests/clinical-audit-sources.test.ts tests/clinical-audit-llm.test.ts tests/clinical-audit-completion.test.ts
```

Vitest discovers test files across the repository, including tests beside
operational scripts. The production notifications route and Playwright E2E
suite have separate entry points. All Vitest projects inherit the same Markdown
plugin, path aliases, Cloudflare mocks, fork pool, globals, and per-file
isolation. A single worker runs across projects.

`config/test-projects.json` assigns verified domain/service suites to
`node`, database suites to `d1`, and database suites that use browser APIs
to `d1-jsdom`. The `ui` project picks up every remaining discovered file in
jsdom, including new tests whose dependencies have yet to be checked. Inspect
the test and fixture imports, exercise the real suite in Node, and move its
path into the manifest when the runtime supports it. Keep tests that depend
on DOM behavior in jsdom. Each call to `createTestContext` still owns a fresh
database and its disposal, including when the test installs Worker bindings.

`pnpm exec vitest list --filesOnly --json` shows the assigned project for
each file. The discovery test compares those results with Vitest discovery
using the repository's original exclusions and detects missing or duplicate
files. Run a project with `pnpm exec vitest run --project d1`.

D1 test contexts clone an unseeded sql.js database image after the ordered
migration replay. The image key includes migration filenames and SQL in journal
order, the replay implementation, and the installed sql.js version and SQLite
WebAssembly binary. Changing any input rebuilds the image. Each context owns
its database connection, foreign-key setting, fixture bindings, optional seed
rows and default administrator credential. The migration and schema-contract
tests still run cold against the actual migration history.

The default worker limit comes from `vitest.config.ts`; a release run that
overrides concurrency or timeouts must record those overrides with its results.
Do not treat a focused rerun as evidence that a previously failing full suite
passed. Keep earlier failures and the subsequent complete/focused outcomes
distinguishable, as in the
[clinical pipeline release record](../validation/clinical-pipeline-audit-production-release-2026-10-14.md).

## PDF runtime and visual verification

Font and layout unit tests do not prove that the deployed Worker can initialize.
For font, renderer or dependency changes, verify actual Worker startup and render
synthetic reports through the real renderer, in addition to packaging. The
October 14 rollout caught an eager Node-only dependency during staging startup
even though its dry-run bundle succeeded.

Use the full pinned assets from `config/pdf-fonts.json` for runtime/deployment
checks. The committed `tests/fixtures/pdf-fonts/` files are test subsets and must
not be uploaded as production assets. Validate extracted text for missing or
replacement glyphs, inspect link annotations, and render representative pages
for mixed-script shaping and long-table layout. Include both the queue renderer
and direct Trial Candidate Assessment export where affected. Follow
[Report PDFs](../operations/report-pdf.md) for provisioning and derivative rules.

Software regression tests and synthetic PDF checks establish contract and
presentation behavior. Clinical quality evaluation requires a separately
adjudicated corpus and cannot be inferred from word count, citation count,
successful generation, or a healthy Worker endpoint.

## Additional gates

```bash
pnpm test:coverage
pnpm security:dependencies
pnpm security:repo-hygiene
pnpm loadtest
pnpm perf:route-budgets
pnpm test:e2e
```

The route-budget gate enforces absolute ceilings of 90 initial JavaScript
files, 220 KiB gzip JavaScript, and 32 KiB gzip CSS for Assistant and the
representative patient, caregiver, report-index, and admin routes. The public
route retains a five-percent regression ceiling from its recorded baseline.
The gate reads the built React Router manifest, so run `pnpm build` first.
Accessibility guardrails cover shell ownership, skip targets,
embedded heading levels, reduced motion, logical RTL utilities, link contrast,
and explicit anchor colors. The durable contracts are documented in
[Accessibility and UI contracts](accessibility-and-ui.md).

Playwright plus axe runs representative public, authentication, upload, error,
and authenticated persona states at 375, 768, 1024, and 1440 pixels. Coverage
includes skip navigation, single-landmark/heading checks, keyboard focus,
serious WCAG violations, dark mode, reduced motion, overflow, and public Arabic
RTL.

Set `PLAYWRIGHT_BASE_URL` to an authorized staging deployment. Authenticated
tests are present but skip unless their corresponding pairs are configured:

- `PLAYWRIGHT_PATIENT_EMAIL` and `PLAYWRIGHT_PATIENT_PASSWORD`;
- `PLAYWRIGHT_CAREGIVER_EMAIL` and `PLAYWRIGHT_CAREGIVER_PASSWORD`; and
- `PLAYWRIGHT_ADMIN_EMAIL` and `PLAYWRIGHT_ADMIN_PASSWORD`.

The automatic `verify.yml` workflow runs lint, tests, build, route budgets,
repository hygiene, and the production dependency audit on pull requests and
pushes to main. Configure that job as a required branch check in repository
settings. Pull-request jobs do not receive staging credentials.

On manual verification dispatch, a separate staging-environment job runs
Playwright when the repository variable `PLAYWRIGHT_BASE_URL` is configured. It
requires all three synthetic persona credential pairs from staging environment
secrets and installs pinned Chromium. Missing credentials fail that configured
job instead of silently skipping authenticated tests. Failure traces are retained
for seven days. Use synthetic accounts only. Live staging execution remains a
release-validation step; local implementation does not run against staging.

The security dependency audit requires registry access. Load tests require an
explicit target for anything other than their local default; never aim a load
test at staging or production without authorization.

## Manual release checks

Clinical and asynchronous changes need more than a green unit test. Verify the
durable state transition, queue retry behavior, source/provenance display,
authorization failure, payment failure where applicable, and translated or RTL
presentation. Deployment checks are listed in
[Deployment](../operations/deployment.md).

## CI gate results

The [required summary](../../scripts/quality/check-required-gates.mjs) fails
if any [core job](../../config/quality-gates.json) is missing, skipped,
cancelled or unsuccessful. Browser coverage depends on how the run started.

| Run | Staging browser coverage |
| --- | --- |
| Pull request or push to `main` | The workflow expects the browser job to skip. |
| Manual Verify | Runs against the deployed revision when `PLAYWRIGHT_BASE_URL` is set. Attention fixtures are optional. |
| Prepare release with `target=all` | Checks the staging SHA before and after the full suite. Production preparation waits for success. |
| Prepare release with `target=production` | Requires the [same full suite](../operations/deployment.md#case-refresh-release-preparation-and-cutover) against an already-qualified staging deployment of the exact revision. |

### Release attention fixtures

The [release reporter](../../scripts/quality/staging-browser.ts) requires all
68 checks to pass exactly once. At each of four widths it expects nine
accessibility checks, three authenticated journeys and five attention cases.
For the release job, provision fresh **synthetic** records on the isolated staging
Worker before launch. Set the staging environment secret
`PLAYWRIGHT_ATTENTION_FIXTURE_JSON` to an object with `synthetic: true`, `revision`
(the full 40-character Git SHA) and a `scenarios` map. Never commit this file or use real records.

Use one entry per `{scenario}-{width}` (patient, supported, managed, arabic, expiry;
375, 768, 1024, 1440). Each has `password`, `emails`, `ids`, `conditionIds` and
`docs`. The email key is patient, caregiver for supported/managed, or patient and
viewer for expiry. Use the patient key in ids and conditionIds (proxy for managed).
Give each entry an independent patient with an open condition review. Supply a
manual-review document keyed by the full scenario-width string in docs for
patient/supported/managed, otherwise use an empty object. The gate checks the
staging origin, revision, distinct IDs, HTTP responses and decisions; retries
are disabled because the tests consume state. Reseed and rotate the fixture before
a rerun. The test suite does not provision or delete staging records.

### Operational artifacts

Keep new runtime logs, captures, report PDFs and compressed diagnostic bundles
out of Git. Use an approved private destination with a retention limit for
operational evidence, and use intentionally synthetic reviewed fixtures for
tests. Repository hygiene freezes existing legacy artifact fingerprints so
they can be removed but not replaced or used as precedent for new artifacts.
The fingerprint file is not a finding that the existing artifacts are safe.
