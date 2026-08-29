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
