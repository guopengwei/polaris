# Document review UI production release — 2026-10-08

Production app-only release of source commit
`b2be2d1a2ae4a2bb05310137e4f8765dda005969`, following the UI implementation in
`db98da0c96fef63f1ebdfb6096894f0ff07c4e7f`. Both were pushed to `main`.

## Scope

- Document review cards identify the source record and explain the reason.
- Date-blocked documents link directly to “Confirm clinical dates.” The guided
  panel places the date first and explains that saving confirms the whole record.
- Empty affected-analysis sections and misleading review instructions are removed.
- Review links preserve the managed-patient context and filters. Closing the
  panel restores the opening link, including when a collapsed banner contains
  another link for the same document.
- New copy is available in all sixteen locales.

Only `polaris-app` was deployed, using `pnpm run deploy` from an isolated,
clean checkout. Worker interfaces, queues, bindings, schema, secrets, and release
gates did not change. Unrelated uncommitted workspace edits were excluded.

## Validation

Frozen-lockfile installation, full lint, typecheck, build, repository hygiene,
deployment-order discovery, and the built app's Wrangler dry run passed.
The full suite at `db98da0c` passed 432 files and 2,681 tests, with two files
and three tests skipped. The follow-up at `b2be2d1a` passed full lint/typecheck
and all 25 tests across the patient-actions service, API, and UI suites in the
clean checkout. Commit hooks passed for both changes.

The local `.dev.vars` file was absent. The documented release-host exception
was used: the read-only production app secret inventory contained all nine
names required by `WORKER_SECRETS`. No local production secret file was created.

Local browser checks covered 375, 768, 1024, and 1440 pixels, 44-pixel review
controls, keyboard containment and focus return, and Arabic RTL in dark mode.
Axe reported no violations on the tested card and panel views.

The initial production smoke test found that older document tasks stored a
human explanation in `reason_code`. The document list showed the correct date
reason, but task-backed cards used generic fallback copy. A regression test
reproduced this exact shape. The follow-up prefers the owning document's
machine-readable metadata reason over the legacy task explanation.

## Production receipt

Final app version `76020751-cff5-4fb3-8132-b10f38629657` received 100% of
traffic at `2026-10-09T05:25:56.040668Z` (October 8, Pacific time).
The preceding UI version was `53eeb0a9-12c0-465d-a5a0-fe533a4e6731`;
the pre-release app version was `44eb7340-58d8-420e-92c7-89dfc76557ec`.
Read-only deployment inventory confirmed the final version and traffic share.

Authenticated browser verification confirmed all three affected records display
“Confirm clinical dates” and the source-supported-date explanation. Opening a
review showed the date input and explanation, with no empty affected-analysis
heading. Closing it restored keyboard focus to the opening link. No medical
records were edited or reviews submitted during verification.

HTTP smoke checks returned 200 for the home and sign-in pages and the expected
401 for an unauthenticated dashboard request. Production screenshots remain
local and are excluded from Git because they contain patient information.
