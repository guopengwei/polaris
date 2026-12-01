# Architecture governance release verification, November 30, 2026

The initial integrated implementation at `70fa8d90` covers 60 completed tickets. At that revision SEC-01 remained open. The local verification recorded 3,500 passing tests, three skipped tests, and passing lint, build, schema checks and six route budgets. [Ticket ledger](../../architecture-governance-2026-11-29/PROGRESS.md)

## Final deployment

The staging and production revision assets both served `83fa2f814f056903e652821b466ad716932dabc7`. The release completed on November 30 Pacific time. Wrangler’s active deployments matched every version in the signed release artifacts, with 19 of 19 Workers at 100% traffic in each environment. The staging app version was `b77cd7ce-118c-4533-a262-f8cd023d8b00` and production was `fe26fc1f-c6d1-427f-b145-f6b8276e7832`. [Completed release, gates and manifests](https://github.com/guopengwei/polaris/actions/runs/46566377652)

| Check on the release | Result |
| --- | --- |
| Required quality checks | All passed. The production registry audit returned zero findings. |
| Hosted staging browser | 48 passed, including all three personas at four viewport sizes. The 20 optional patient-attention scenarios require a separate clinical fixture and were skipped. |
| Production public browser | 36 of 36 passed, including Features, Pricing, RTL layout and keyboard skip targets. A signed-out dashboard visit reached sign-in. |
| Production credentials | A temporary synthetic patient signed in. The session belonged to that account and sign-out invalidated the original cookie. Cleanup left zero temporary users. |
| Google auth | Production started authorization with state and the expected callback origin. A full Google consent and token exchange was outside this test. The real local adapter tested creation and owner lookup for a synthetic Google identity under both keys. |
| D1 and billing | 7 staging and 31 production accounts after cleanup. Both unique identity keys exist in both databases. Account foreign-key checks returned zero violations. Both active app versions have 100 cents per credit and 200 free credits. The staging purchase dialog quoted $37 for 37 credits without submitting a charge. |

The initial attempt and the pre-release findings below document how the release gates and accessibility failures were resolved.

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

## Initial hosted release attempt

The release workflow targeted staging and production from `d89c10daa0687517fb9c9a1e57544433ec39a463` on `main`. The hosted `quality / dependencies` job failed at `pnpm security:dependencies`, before staging deployment. The staging and production databases both exposed the legacy issuer/subject index during read-only inspection. [Release run](https://github.com/guopengwei/polaris/actions/runs/46560298380) · [Push verification](https://github.com/guopengwei/polaris/actions/runs/46560291809)

At the initial attempt the repository environment listing contained only `production`. The repository-level staging browser URL and synthetic Playwright secrets were absent from their respective listings. Before an authenticated staging qualification, configure the authorized staging URL and supply the dedicated synthetic patient, caregiver and admin credentials through the staging environment. [Browser workflow](../../.github/workflows/staging-browser.yml)

## Approved migration and release qualification

The owner approved the live migration and a temporary account-write pause. Migration 0095 adds the provider/subject unique index during a serialized D1 transaction. The server writes an issuer on every new account, keeping new credentials and Google accounts readable by the rollback Worker. No account table rebuild or extended application outage was necessary. Before staging, seven credential accounts existed there. Production had 26 credential and five Google accounts. Read-only deployment inventories captured all 19 Worker traffic allocations per environment.

Better Auth 1.7.7 and gaxios 7.3.1 cleared all production dependency findings. Hosted tests passed (3,502 passed, three existing skips), as did lint, hygiene, build and route budgets. After staging applied 0095, all seven accounts remained and both unique indexes were present. The staged deployment at `ba69bbb6` passed role-specific route, main landmark, heading, horizontal overflow, and WCAG A/AA serious/critical checks across four widths for patient, caregiver and administrator. Sign-out invalidated each test session. The staging pricing page displayed one credit for $1 and nine for $9.

The staging environment now holds separate credentials for the three designated synthetic accounts. They previously shared the QA fixture mechanism. Their role assignments and patient data were preserved. Authenticated tests disable traces and the public workflow artifact accepts only traces from public accessibility tests. On the initial staged revision the reusable workflow did not receive its credential inputs. The follow-up revision explicitly forwards only those six secrets. [First staged release](https://github.com/guopengwei/polaris/actions/runs/46564575834) · [Follow-up release](https://github.com/guopengwei/polaris/actions/runs/46566377652)

### Worker rollback inventory

These versions served traffic immediately before the governance rollout. Restoration follows the consumer/producer order in the [Summary rollout procedure](../architecture/adrs/foreground-command-observation.md). D1 migration 0095 supports both the previous and patched account reader. Production clinical-release activation remains a separate operation.

| Wrangler config | Previous staging version | Previous production version |
| --- | --- | --- |
| wrangler.ai.jsonc | `2abc382e-a92e-4277-b1c4-12b9109dfc72` (100%) | `539e6b3a-9603-4ff9-981e-af0740dfc976` (100%) |
| wrangler.analytics.jsonc | `edbe2385-b812-4d27-9ed3-116840ff2375` (100%) | `3dd36416-39d1-4e47-89f1-fd86fe3f60a0` (100%) |
| wrangler.case-refresh.jsonc | `f53c600f-17c4-4499-9031-06e39e149917` (100%) | `5e279e75-1c69-4cdc-81fa-981d614b8f35` (100%) |
| wrangler.cleanup.jsonc | `ea3bed92-4969-457b-a747-bdcbedd5273f` (100%) | `8071becc-792d-4e24-b7d1-98654b0c6509` (100%) |
| wrangler.cohorts.jsonc | `6a4ffadb-0c72-4a52-8c0e-f2f024a266a9` (100%) | `522656b9-33af-472c-8b49-6b069bf39307` (100%) |
| wrangler.deep-search.jsonc | `d0546811-a724-4da0-a4c8-b71738123b8e` (100%) | `1a3d99ea-d412-490f-9a2d-18d21504ad63` (100%) |
| wrangler.doc.jsonc | `bfe538fc-15a1-4c5a-85b6-396e5eb3651a` (100%) | `c85b7755-e634-4c92-8ed0-4d076b4e65bb` (100%) |
| wrangler.exports.jsonc | `41c7e4fc-edef-4b28-a7bb-ede180027453` (100%) | `e0ecad5e-7c60-41fa-b357-8f42cd84c945` (100%) |
| wrangler.gemini-proxy.jsonc | `f9c18b9d-9ef2-4a1b-a9b6-3dc3a3716e05` (100%) | `0f70692f-9aad-49eb-b90e-9e784b14319c` (100%) |
| wrangler.guideline.jsonc | `eb4ad16e-e39c-43f7-b51c-63b67369fff3` (100%) | `b073c157-17a9-460f-a872-73e668b7aec0` (100%) |
| wrangler.jsonc | `fedeb682-65cb-459f-980c-d2a526bf99d0` (100%) | `6da2e7c2-802e-4564-9817-aadce958434d` (100%) |
| wrangler.molecular-tumor-board.jsonc | `883cac3a-e6bc-427f-b49f-50fc66512384` (100%) | `2dc3f8ba-7d12-417f-8281-aa29429feebf` (100%) |
| wrangler.notifications.jsonc | `53d7a7d1-f94a-4f12-8553-c436d5230e65` (100%) | `22db5359-3975-4ffe-be7f-b405022c21ef` (100%) |
| wrangler.payments.jsonc | `a7889a45-a011-4be1-b203-f5293b270046` (100%) | `5dd2f4f8-20d0-402d-9316-abc839b0d12d` (100%) |
| wrangler.payouts.jsonc | `670c3208-ad9b-4026-9744-14c16d31de10` (100%) | `b78c7705-fbc0-443c-bb8d-36cc91f43721` (100%) |
| wrangler.pdf.jsonc | `6caf5dfe-89ba-401d-8102-93904f39fa97` (100%) | `b5d8928f-cfea-4cda-8cbe-88a24b85eba6` (100%) |
| wrangler.pro-reports.jsonc | `568f14be-c5af-4cd1-80c0-247012f4b6cb` (100%) | `cb65b22a-e108-46e5-a407-de3f3713d4f5` (100%) |
| wrangler.second-opinion.jsonc | `f9a053e6-cd39-48e9-a1b5-ead89a28f6bb` (100%) | `d3d497cf-554d-4b6e-a6fe-e63edf8c93fe` (100%) |
| wrangler.trials.jsonc | `1e05df2f-7fdb-4a47-816a-44ecf81495e4` (100%) | `861d168c-061f-4093-a8c7-d3ead0b1be74` (100%) |
