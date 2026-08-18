# Polaris Deployment Runbook

This runbook covers the procedures for deploying the Polaris application to staging and production environments. Polaris uses a microservices architecture on Cloudflare Workers, meaning multiple workers must be deployed in a specific order.

## Prerequisites

1. Access to the Cloudflare dashboard and an authenticated local `wrangler` CLI (`npx wrangler login`).
2. All required environment variables and secrets must be configured in `.dev.vars` (or available via Cloudflare dashboard).
3. Ensure you are on the `main` branch and have pulled the latest changes.

## 1. Environment Verification

Before deploying, ensure your environment variables match the expected manifest.

```bash
# Validate your local .dev.vars file
pnpm env:check
```

For a release intended to expose all approved user-facing capabilities, verify
the target configuration resolves these values to the exact string `"true"`:

- `PATIENT_ASSISTANT_AI_RELEASE_APPROVED`
- `RESEARCH_EXPORT_RELEASE_APPROVED`
- `MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED`
- `PHI_AI_PROCESSING_APPROVED` in the document-worker configuration

The checked-in production configuration enables all four. Do not substitute
other truthy values; the runtime release checks are deliberately exact.

If you have added new secrets, push them to the target environment first:
```bash
# For staging
pnpm env:push:staging

# For production
pnpm env:push:production
```

If the release includes document-pipeline schema changes, apply the relevant D1
migrations before deploying workers that read or write the new columns. The
current document-pipeline migration set is:

- `0029_document_pipeline_foundation_indexes.sql`
- `0030_document_status_upload_reliability.sql`
- `0031_document_artifact_storage_metadata.sql`
- `0032_analysis_lineage.sql`

These migrations support guarded document status transitions, upload
idempotency/recovery, R2 artifact references, snapshot schema versions, and
analysis lineage. They do not rely on D1 transaction wrappers.

## 2. Deploying to Staging

It is highly recommended to deploy to staging before production to catch integration issues.

Polaris staging is a remote-only Cloudflare stack. It does not require or use a
local D1 database. The checked-in `env.staging` blocks bind every Worker to the
isolated staging D1, KV, R2, Queue, Analytics Engine, and service resources.

For a new Cloudflare account or a replacement stack, create the remote durable
resources once. These commands are not rerunnable after the named resource
exists:

```bash
pnpm exec wrangler d1 create polaris-staging-db
pnpm exec wrangler kv namespace create polaris-staging-app-kv
pnpm exec wrangler r2 bucket create polaris-staging-storage

for queue in \
  polaris-ai-tasks-staging \
  polaris-campaign-exports-staging \
  polaris-deep-search-tasks-staging \
  polaris-documents-staging \
  polaris-guideline-staging \
  polaris-molecular-tumor-board-staging \
  polaris-notifications-staging \
  polaris-payments-staging \
  polaris-pro-reports-queue-staging \
  polaris-report-pdf-staging \
  polaris-second-opinion-staging \
  polaris-second-opinion-dead-letter-staging \
  polaris-trial-matching-staging; do
  pnpm exec wrangler queues create "$queue"
done
```

Copy the D1 `database_id` and KV namespace `id` returned by Wrangler into every
matching `env.staging` binding before deployment. R2 and Queue bindings use the
names above. The `polaris-staging-metrics` Analytics Engine dataset and the
staging Worker services are created by the first deployment that binds them.
Do not reuse production identifiers.

Then initialize and deploy the stack in this order:

```bash
# Generate and upload staging-only authentication and internal-service secrets.
# Live Google, Gemini, OpenAI, email, and payment credentials are not copied.
pnpm staging:bootstrap-secrets

# Apply the full migration history and canonical synthetic seed remotely.
pnpm db:apply:staging
pnpm db:seed:staging

# Create the synthetic patient, caregiver/support, admin, and managed-patient
# identities used by the authenticated manual gate.
pnpm staging:seed-qa-users

# Build and deploy the complete Worker graph.
pnpm deploy:all:staging

# Enable Gemini only after the staging Workers exist.
pnpm staging:enable-gemini
```

The bootstrap state and shared QA password are written with owner-only
permissions to `.wrangler/staging-bootstrap.json`, which is gitignored. Never
copy that file into documentation, tickets, CI logs, or commits. The QA account
emails printed by `pnpm staging:seed-qa-users` are safe to share; the password
is not.

The staging boundary is intentionally fail-closed:

- no `send_email` binding is configured, so staging cannot send outbound mail;
- payment-provider and Stripe secrets are absent;
- Google OAuth uses a disabled sentinel that is normalized before use and hidden
  from sign-in;
- Gemini is explicitly enabled only on Workers mapped to `GEMINI_API_KEY`, while
  OpenAI fallback secrets are removed from every staging Worker;
- the Gemini proxy has no inherited production custom-domain route; and
- all durable Cloudflare resources use staging-specific names and identifiers.

The Clinical Trial Results Experience is also presentation-gated. The checked-in
staging value of `CLINICAL_TRIAL_RESULTS_EXPERIENCE` is `"true"`; the production
and manifest defaults remain `"false"`. After deploying, inspect the immutable
main-app version with `wrangler versions view <version-id> --env staging` and
verify that exact value. See `docs/clinical-trial-results-experience.md` for the
browser acceptance matrix and presentation-only rollback.

Gemini-enabled staging processes may send uploaded clinical content to the
configured Gemini provider. Use synthetic or otherwise authorized staging data.

Analytics monitor cron triggers are disabled in staging until an explicitly
staging-scoped `ANALYTICS_API_TOKEN` is approved. This prevents incomplete
scheduled monitors from repeatedly failing or reaching the Cloudflare analytics
API. Production monitor schedules are unchanged.

If the QA password is rotated, rerun `pnpm staging:seed-qa-users`. This replaces
the three credential accounts and invalidates their existing sessions without
touching production.

```bash
# Deploy all workers to staging
pnpm deploy:all:staging
```

This script will automatically sequence the deployments:
1. **Service Workers**: Guideline, Deep Search, AI, Doc, API, and Second Opinion.
2. **Main Application**: React Router frontend (builds first, then deploys).
3. **Operational Workers**: Payments, Notifications, PDF, Pro Reports, Gemini Proxy, Trials, Payouts, Cohorts, Exports, Molecular Tumor Board, and Cleanup.
4. **Analytics Workers**: The merged `wrangler.analytics.jsonc` dispatcher first, then the five legacy analytics configs while the cutover overlap is still active.

## 3. Deploying to Production

When staging is verified, you can proceed with the production deployment.

### Dry Run (Optional but recommended)
```bash
pnpm deploy:all:dry-run
```

### Production Deploy
```bash
pnpm deploy:all:production
```

## 4. Post-Deployment Verification

1. **Check the frontend:** Visit the main Polaris application URL to ensure it loads.
2. **Verify Auth:** Attempt to log in with an existing account.
3. **Check Cloudflare Dash:** Ensure no workers are showing crash loops in the Cloudflare dashboard.
4. **Document pipeline checks:** For releases touching document ingestion, verify `polaris-doc` queue and cron health, especially the `*/5 * * * *` scheduled sweep in `wrangler.doc.jsonc`, and confirm no unexpected growth in jobs with `queue_enqueued_at` null.
5. **Artifact checks:** Open a processed document detail page, activate the full-text tab, and verify markdown loads from the lazy endpoint. For migrated rows, verify R2 artifact access; for legacy rows, verify D1 fallback still works.
6. **Polling checks:** Start or observe a document job and confirm the page updates current stage/status during processing without repeated full revalidation, then revalidates after a terminal status.
7. **Analysis lineage checks:** For releases touching lineage-writing workers such as guideline, second-opinion, trial-matching, deep-search, or molecular tumor board, confirm completed runs write `analysis_lineage` rows scoped to the expected `context_hash`. For releases touching document manual-review edits, confirm the markdown PATCH response returns `impactedAnalyses` for the exact edited insight when downstream lineage exists.
8. **Smoke Tests:** Check `polaris-analytics` logs after the deployment, including document-ingestion monitor output. In non-production environments, the smoke monitor is enabled through `wrangler.analytics.jsonc`; legacy smoke-worker logs only matter while the overlap configs are still deployed.
9. **Approved feature checks:** Upload a clinical document and confirm automated extraction completes without the `phi_ai_processing_not_approved` manual-review reason. Send a non-acute Patient Assistant request, schedule an MTB report from explicitly selected compatible sources, schedule a consented research export, and generate both patient-education and HIS/EMR draft reports as a professional caregiver. Confirm the HIS/EMR narrative begins with `UNVERIFIED AI DRAFT — CLINICIAN REVIEW REQUIRED.`

For the staging mobile manual gate, use the remote QA identities rather than
Miniflare or a local D1 database. Verify patient, managed-patient/support, and
admin routes at the target phone sizes, phone landscape, and desktop. Include
dark mode, large text, a long-label locale, and Arabic RTL. At 320px with large
text, `document.documentElement.scrollWidth` must not exceed
`document.documentElement.clientWidth`; the same rule applies at the other
sampled sizes except within deliberately scrollable clinical tables, code, or
tab lists. Confirm the Assistant safety warning, composer clearance, bottom
navigation targets, focus order, and account navigation before closing the
gate.

## 5. Analytics Monitor Cutover

`wrangler.analytics.jsonc` is the canonical analytics worker. It combines the cost, queue reliability, smoke, streaming, and document-ingestion monitors under the `polaris-analytics` Worker. The five `wrangler.analytics-*` configs remain in the repository for the overlap window only.

Use this sequence when cutting over a target environment:

1. Push `ANALYTICS_API_TOKEN` to `polaris-analytics` with the normal secret push flow.
2. Deploy `wrangler.analytics.jsonc`.
3. Observe one full cron cycle for the target environment. Duplicate alerts are acceptable while old and new monitors overlap.
4. Delete the legacy analytics Workers in that same environment. For production, use the commands as shown; for named Wrangler environments, append `--env staging` or `--env development`.

   ```bash
   pnpm exec wrangler delete polaris-analytics-cost
   pnpm exec wrangler delete polaris-analytics-streaming
   pnpm exec wrangler delete polaris-analytics-doc-ingestion
   pnpm exec wrangler delete polaris-analytics-queue-reliability
   pnpm exec wrangler delete polaris-analytics-smoke
   ```

5. After all target environments are cut over, remove the legacy `wrangler.analytics-*` configs and per-monitor `export default` blocks in a cleanup commit.

## Troubleshooting Deployments

- **Authentication Errors:** If you see `wrangler` auth errors, run `npx wrangler login`.
- **Missing Secrets:** If a worker crashes immediately, it might be missing a newly added secret. Rerun `pnpm env:push:production`.
- **Build Failures:** Ensure `pnpm run build` succeeds locally before attempting to deploy.
