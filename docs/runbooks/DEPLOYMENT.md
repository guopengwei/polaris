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
