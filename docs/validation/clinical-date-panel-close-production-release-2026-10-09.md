# Clinical date panel closure — production release

Code commit: `280623f2`, pushed to `origin/main`.

## Cause and change

The date-only form accepted a successful save but its parent callback only
updated the inline outcome message. It never removed the `attention` query
parameter controlling the sheet, leaving “Saved—analyses resuming” in an open
panel.

Accepted non-draft date-review saves now close the panel and display the
localized success message as a toast. Existing closing behavior retains other
query parameters and restores keyboard focus. Drafts and rejected submissions
retain the editor. Closing does not wait for background clinical analysis.

The focused router/component regression first failed because the dialog
remained open after a real fetcher action returned `resuming`. It now passes
for both `resuming` and `saved_pending`, asserting that the dialog disappears,
the manual-review filter remains selected, and focus returns to the opener.
No patient confirmation was submitted during this verification.

## Release verification

- Clean managed checkout: frozen install, lint, typechecking, build and deployment graph dry run passed.
- Full suite: **438 files passed, 2 skipped; 2,877 tests passed, 3 skipped**.
- No local `.dev.vars`; the documented release exception verified all required secret names across 17 targets without copying values.
- All 19 Workers deployed successfully and were independently verified at 100% traffic.
- Public/sign-in and document health returned 200; unauthenticated protected routes returned 401.
- Live `resolution-panel-Ccvwa1rk.js` matched the tested build byte-for-byte by SHA-256.
- No migrations, secrets, clinical rules or Wrangler configuration changed.
- Local receipts: `.scratch/date-panel-close-release-2026-10-09/`.

| Worker | Version at 100% |
| --- | --- |
| `polaris-ai` | `b3fa9439-ac3b-454b-a4cf-f71145afdf41` |
| `polaris-analytics` | `68977ee0-2f57-404b-8317-28e76e9b3066` |
| `polaris-app` | `9e0916e5-f7a4-406f-b94c-4449581f7258` |
| `polaris-campaign-exports` | `801cf0a4-654f-45de-997b-8e2ad2f85816` |
| `polaris-case-refresh` | `1824d63d-5759-4869-a8ea-713f412dc8bb` |
| `polaris-cleanup` | `2c2aca4d-206e-437b-a805-0fa011fe6d44` |
| `polaris-cohort-matcher` | `3e3b9426-3895-4060-a358-88c6fbc982ef` |
| `polaris-deep-search` | `444c9d76-c52b-4343-90ca-552917736613` |
| `polaris-doc` | `1ecea962-912f-4b87-8984-f974fe740086` |
| `polaris-gemini-proxy` | `cc662d10-0f3a-4dfe-b89e-ec150bd10c26` |
| `polaris-guideline` | `17e8ca5f-3ddc-40b9-a2de-a2e12ba0c8e3` |
| `polaris-molecular-tumor-board` | `c6b3336a-5b06-48f1-87f5-0697976d0246` |
| `polaris-notifications` | `6d754689-a96c-4ee0-bfc0-e2a854cbcd5c` |
| `polaris-payments` | `1a663106-5295-454a-bdf0-eacfe721dc5b` |
| `polaris-payouts` | `3ab397b5-5a79-4a07-b8f5-a7074956fba7` |
| `polaris-pdf` | `8b9f11a2-982a-4302-ab0b-a0c79e4778f3` |
| `polaris-pro-reports` | `52110836-d0ee-47c8-a3b6-b72403960321` |
| `polaris-second-opinion` | `b9cc46ee-b4b2-4876-afc8-78377e66789a` |
| `polaris-trial-matcher` | `03640781-4c71-4886-8668-39406083469a` |
