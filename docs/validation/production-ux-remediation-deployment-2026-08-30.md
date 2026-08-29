# Production UX remediation deployment — 2026-08-30

## Release

- Feature commit: `d973f2e7`
- SSR hotfix commit: `36de2b12`
- Environment: Cloudflare production (top-level Wrangler environments)
- D1 database: `polaris-prod-db`
- Migration: `0056_caregiver_manage_confirmation.sql` applied successfully;
  the post-deploy migration check reports no pending migrations.
- Caregiver Manage reconfirmation inventory: report-only mode, 0 affected
  relationships, no writes.
- `CAREGIVER_MANAGE_CAPABILITIES_V1`: disabled
- `PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS`: disabled

All 18 workers in `pnpm deploy:all:production` deployed successfully. The
final main application version is
`9d9ac1ce-ff93-46e2-b7a6-50fda452ad58`; it supersedes the initial application
version after the production smoke test exposed a root SSR streaming failure.
The client-only Toaster had been loaded through `React.lazy` inside the server
shell. It now loads only after browser mount, preserving deferred JavaScript
without participating in SSR.

## Deployed Worker versions

| Target | Version |
| --- | --- |
| Guideline | `138cf811-95d8-46fb-8a8d-af3f7ec7ab6d` |
| Deep Search | `800bc41d-c3e3-4513-a96c-20c2f9022163` |
| AI | `6d3afbbf-f140-492d-8e23-3343dd7f27e6` |
| Document | `ec867ba5-1128-4e3d-9426-a12b3c3fe435` |
| Second Opinion | `9b8f287f-921c-4cc9-8dd9-15820e12ba5c` |
| Main application | `9d9ac1ce-ff93-46e2-b7a6-50fda452ad58` |
| Payments | `ac24f5b9-d8b9-42ce-b8e4-06620436fdbb` |
| Notifications | `47cad4f5-5604-4c90-b3e0-1de74eed6d31` |
| PDF | `85588dc7-445f-458f-97ef-423487cb1b3b` |
| Professional reports | `e4477f20-0208-4cbc-b2bb-aedca8f742a1` |
| Gemini proxy | `163428c0-8641-4909-977e-e28d0097a11e` |
| Trial matcher | `2dd63ffa-17a5-447c-8a7a-82bf5dc2de66` |
| Payouts | `57de8c36-7f35-4416-9acb-767049e8dd8d` |
| Cohort matcher | `97b8ae1f-941f-4915-98ef-3896504d1336` |
| Campaign exports | `85f1725c-3bfd-402c-98a9-5ddfe3eb4981` |
| Molecular Tumor Board | `2320d6a7-fe54-42b8-866c-d29fffb59f81` |
| Cleanup | `b5e60667-bb90-4df3-acbd-daeca704c06a` |
| Analytics | `c0943ee6-3b87-4054-916d-787615c162b0` |

## Production verification

- Three consecutive requests to `/`, `/features`, and `/auth/sign-in` returned
  HTTP 200 after the hotfix.
- Three consecutive requests to `/settings` returned the canonical HTTP 302
  redirect to `/settings/account`.
- The focused SSR regression test, TypeScript checks, Biome checks, production
  build, repository hygiene, and commit hooks passed.
- The source worktree was clean after recording the release.

No notification backfill was written and neither capability flag was enabled.
Those activations remain governed by the staged persona and accessibility
acceptance sequence in
[the caregiver Manage rollout runbook](../operations/caregiver-manage-rollout.md).
