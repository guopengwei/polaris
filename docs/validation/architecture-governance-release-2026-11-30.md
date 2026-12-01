# Architecture governance release verification, November 30, 2026

The integrated implementation at `70fa8d90` covers 60 completed tickets. SEC-01 remains open. The local verification recorded 3,500 passing tests, three skipped tests, and passing lint, build, schema checks and six route budgets. [Ticket ledger](../../architecture-governance-2026-11-29/PROGRESS.md)

## Release preflight

The production dependency audit against the registry reported one critical, one high, two moderate and two low findings. The required high-severity gate fails on the pinned dependency set. The patched Better Auth adapter needs the account identity migration. [Dependency triage](../operations/dependency-security-triage.md) · [Migration rehearsal and rollback](../operations/auth-account-identity-migration.md)

Read-only D1 queries counted 7 staging accounts and 31 production accounts. Each environment had zero duplicate provider/subject groups, orphaned owners, unexpected provider/issuer or credential-owner mappings, and blank subjects. These aggregate counts establish the data shape at inspection time. Schema compatibility, write coordination and rollback still require qualification before a live migration.

## Public browser checks before release

Chrome loaded the home page and sign-in form on both hosts. A signed-out visit to the dashboard ended on the sign-in page with a password field. The checks used fresh browser contexts and submitted no forms.

| Host | Home | Sign-in | Dashboard final route | Revision asset |
| --- | --- | --- | --- | --- |
| polaris-app-staging.dpathsg.workers.dev | 200 | 200 | /auth/sign-in (200) | 404 |
| polaris.dpath.ai | 200 | 200 | /auth/sign-in (200) | 404 |

Neither host exposed a commit through `/polaris-revision.json` during these checks. Authenticated workflows and candidate-specific behavior need the release workflow’s revision check and synthetic browser suite.

Wrangler deployment history identified the app versions serving the public checks.

| Environment | App Worker version | Traffic | Deployment time (UTC) |
| --- | --- | --- | --- |
| staging | `fedeb682-65cb-459f-980c-d2a526bf99d0` | 100% | 2026-10-19T05:46:22.499092Z |
| production | `6da2e7c2-802e-4564-9817-aadce958434d` | 100% | 2026-11-19T14:25:47.881423Z |

### Accessibility on the serving versions

The public Playwright suite ran 36 checks per host across widths of 375, 768, 1024 and 1440 pixels. Staging passed 28 and failed eight. Axe reported serious color contrast findings on Features and Pricing at every width. Production passed 34 and failed two, both on Pricing at 375 and 1024 pixels. All four Arabic right-to-left checks passed on each host.

A second Chrome pass focused and activated the skip link, waited three seconds, then repeated the WCAG A/AA scan on Features and Pricing. It reported zero serious or critical findings in all 16 combinations of host, page and width. The original failures remain recorded because the result depends on when the page is sampled.

## Hosted release attempt

The release workflow targeted staging and production from `d89c10daa0687517fb9c9a1e57544433ec39a463` on `main`. The hosted `quality / dependencies` job failed at `pnpm security:dependencies`, before staging deployment. The staging and production databases both exposed the legacy issuer/subject index during read-only inspection. [Release run](https://github.com/guopengwei/polaris/actions/runs/46560298380) · [Push verification](https://github.com/guopengwei/polaris/actions/runs/46560291809)

The repository environment listing contained only `production`. The repository-level staging browser URL and synthetic Playwright secrets were absent from their respective listings. Before an authenticated staging qualification, configure the authorized staging URL and supply the dedicated synthetic patient, caregiver and admin credentials through the staging environment. [Browser workflow](../../.github/workflows/staging-browser.yml)
