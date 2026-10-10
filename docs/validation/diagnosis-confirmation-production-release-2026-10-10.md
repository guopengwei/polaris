# Interrupted diagnosis confirmation — production release

Code commit: `0ef15474`, pushed to `origin/main`.

## Cause and change

Chrome DevTools recorded `net::ERR_CONNECTION_CLOSED` on the review action
request. A user-performed retry reached the Worker, returned HTTP 200 without
Worker exceptions, and persisted one resolution command; a read-only D1 check
confirmed the review was resolved at revision 2. The browser nevertheless
showed the full-page error. The first attempt had not persisted a command.
This distinguishes an interrupted response from an unsaved clinical decision;
the cause of the underlying connection closure is not established.

The form used a router fetcher, whose transport rejection escaped to the route
error boundary. Review submissions now catch request/response failures within
the panel, retain input and the command idempotency key, and show localized
interruption guidance in all sixteen languages. A same-decision retry reuses
the command key. Successful non-draft reviews close the panel with a localized
outcome toast; drafts remain open. The existing authorization and durable
command service remain authoritative, including stale-source and duplicate
command checks.

The router/component regression first reproduced the full-page error when
transport rejected. It now asserts that the diagnosis remains entered, the
error is inline, the retry sends the identical command, and successful recovery
closes the panel. Date-confirmation success/focus tests and API authorization
tests continue to pass. No clinical confirmation was submitted by the agent;
the user performed the captured retry.

## Verification

- Clean managed checkout: frozen install, lint, typechecking, build and deployment graph dry run passed.
- Full suite: **440 files passed, 2 skipped; 2,898 tests passed, 3 skipped**.
- No local `.dev.vars`; the documented exception verified all required secret names across 17 targets without copying secret values.
- No migrations, secrets, clinical decision rules or Wrangler configuration changed.
- Local receipts: `.scratch/diagnosis-review-release-2026-10-10/`.

- All 19 production Workers independently verified at 100% traffic.
- Public/sign-in and document health returned 200; unauthenticated protected routes returned 401.
- Live `resolution-panel-DmKYuj2_.js` matched the tested build byte-for-byte by SHA-256.
- The reported page loaded in Chrome after deployment; closing the panel removed `attention` and restored the guideline page. Network failure recovery is covered locally without submitting another production diagnosis.

| Worker | Version at 100% |
| --- | --- |
| `polaris-ai` | `cc86021b-580f-4e43-a880-150ccf5c3653` |
| `polaris-analytics` | `69deac4c-e150-41ca-bca3-5c9a024d4138` |
| `polaris-app` | `782dc4d0-6333-464e-b90c-cc9794d55d76` |
| `polaris-campaign-exports` | `eb5e0fa0-fa8c-488d-8029-b8c668ee059c` |
| `polaris-case-refresh` | `3349cb04-a182-450d-91bf-42a34e1f7b93` |
| `polaris-cleanup` | `e32478ef-890d-46ee-aba2-8102b1f0582e` |
| `polaris-cohort-matcher` | `8c401517-4c47-4c8a-a080-b0ad66750d53` |
| `polaris-deep-search` | `1d1804a9-6475-4e4c-a3bc-9eff128dd870` |
| `polaris-doc` | `ba16b5ad-880f-4175-b3c0-877441b7a1e1` |
| `polaris-gemini-proxy` | `5e40fdbb-bf1a-4a86-8e8b-3a8fd5c69eb2` |
| `polaris-guideline` | `776efc42-8062-4011-b24d-96b354dd9b3f` |
| `polaris-molecular-tumor-board` | `4d36cbfb-1d90-46eb-b5d2-7725297b1bdc` |
| `polaris-notifications` | `c329111e-474e-4b41-97a8-d61e8a50f962` |
| `polaris-payments` | `83d6b9a6-eb51-424c-baaf-5020edbce70a` |
| `polaris-payouts` | `43c71bcd-845f-4caf-8fb7-bde842754704` |
| `polaris-pdf` | `cb9dc21c-0ff5-47f9-9ccd-d333f310992c` |
| `polaris-pro-reports` | `45c6a094-5570-4429-b2bd-a3bb01c4500c` |
| `polaris-second-opinion` | `bd3ac53a-f1ef-4a95-a8e7-7415913ec896` |
| `polaris-trial-matcher` | `f54203d3-dff7-467f-b22c-496a13f6621f` |
