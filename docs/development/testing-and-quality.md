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
| React UI or hook | matching `*.test.tsx`, keyboard/state checks, and affected viewport review |
| Canonical route or redirect | source and destination persona, query retention, breadcrumb, return URL, and dead-end CTA checks |
| R2-backed loader fan-out | artifact-backed fixtures above the platform connection boundary plus a bounded-concurrency assertion |
| Terminal job retry | original terminal row remains unchanged; replacement identity, payment, canonical job, and queue message are verified |
| Worker queue or scheduled handler | matching Worker test, retry/idempotency cases, and config inspection |
| Provider structured-output boundary | request-schema assertion, valid/empty/malformed/truncated fixtures, retry classification, terminal payment, and dead-letter behavior |
| D1 schema or write flow | migration apply, focused tests, `pnpm d1:writes:check` |
| Translation or visible copy | `pnpm i18n:check` plus affected locale rendering |
| Acute clinical behavior | `pnpm clinical-safety:gate` and feature-specific tests |
| Deployment or Wrangler binding | deployment-script tests, dry run, and built-config inspection |

Vitest runs with globals and a jsdom default environment. It uses a serialized
fork pool so sql.js-backed D1 fixtures remain isolated from one
another and do not share WebAssembly/JIT state. Test files normally
live under `tests/` and use `*.test.ts` or `*.test.tsx`. Test behavior through
the same module interface used by production callers. Use mocks under
`tests/mocks/` for actual runtime seams such as D1, R2, queues, time, and
providers.

## Additional gates

```bash
pnpm test:coverage
pnpm security:dependencies
pnpm security:repo-hygiene
pnpm loadtest
pnpm perf:route-budgets
pnpm test:e2e
```

The route-budget gate enforces the strict Assistant ceiling and five-percent
regression ceilings for representative public, patient, caregiver, report, and
admin routes. Accessibility guardrails cover shell ownership, skip targets,
embedded heading levels, reduced motion, logical RTL utilities, link contrast,
and explicit anchor colors. The durable contracts are documented in
[Accessibility and UI contracts](accessibility-and-ui.md).

Playwright plus axe runs representative public, authentication, upload, and
error states at 375, 768, 1024, and 1440 pixels, including skip navigation,
single-landmark/heading checks, serious WCAG violations, overflow, and Arabic
RTL. Set `PLAYWRIGHT_BASE_URL` to an authorized staging deployment. CI runs
this gate when the repository variable of the same name is configured and
installs its pinned Chromium build first.

The security dependency audit requires registry access. Load tests require an
explicit target for anything other than their local default; never aim a load
test at staging or production without authorization.

## Manual release checks

Clinical and asynchronous changes need more than a green unit test. Verify the
durable state transition, queue retry behavior, source/provenance display,
authorization failure, payment failure where applicable, and translated or RTL
presentation. Deployment checks are listed in
[Deployment](../operations/deployment.md).
