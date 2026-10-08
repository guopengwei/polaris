# Patient Needs attention production release — 2026-10-08

This release changes patient-scoped review and recovery authority. Existing
account grants, consent and wallet ownership keep their policies. Infrastructure
administration remains operational work.

## Storage and compatibility

Additive migrations 0072–0075 applied successfully to remote staging on
2026-10-08. Existing clinical review tasks and document states are projected
through the new read model; no historical patient job or report was reset. The
run-all compatibility interface retains its legacy states and adds explicit
review/dependency information for new clients. Nullable authority fields keep
legacy evidence digests compatible. Immutable command and phase triggers protect
decision history.

Case Refresh adds producers for the existing document, Deep Search and
report-PDF queues so scheduled reconciliation can finish interrupted recovery.
No secret is added or rotated. The missing local `.dev.vars` exception in
[deployment prerequisites](../operations/deployment.md#release-prerequisites)
applies: read-only staging secret-name inventories were checked for the app,
document, trial, genomics, guideline, second-opinion and Case Refresh targets.
Required authentication, Gemini, API authentication and cache-key names are
present where needed. OpenAI fallback, outbound email and payments remain
disabled in staging.

## Checks

The full Vitest run passed 2,663 tests across 431 files, with three expected
skips. The old text-only review route now saves a draft and opens the guided
form; its regression test checks that it does not close the review. Focused
checks after subsequent changes cover interruption repair, correction lineage,
queued execution supersession, already-claimed work, exclusions, patient-shared
retry limits, all five analysis recovery families, provider-free document
review, PDF recovery, permissions and safe diagnostics. Lint, locale coverage,
D1 write-model checks, module-size checks, TypeScript, application build and
route performance budgets pass. The twenty-case staging browser matrix passed
seventeen cases and found low contrast in the existing free-credit badge in
three patient cases. After correcting it, all four patient viewport journeys
passed. Together with the unchanged sixteen other cases, every journey is
verified at all four widths. Screenshots were inspected at mobile and desktop
widths; no horizontal overflow or serious/critical accessibility violations
remain in the tested journeys.

`e2e/patient-attention.spec.ts` exercises the patient, supported-patient and
managed-patient guided journeys at 375, 768, 1024 and 1440 pixels. It includes
saved drafts, unavailable optional AI, manual document review, condition
confirmation, navigation return, keyboard focus, accessibility, Arabic RTL,
dark/reduced-motion presentation, View denial and session expiry. It uses
private, isolated synthetic staging actors and source records; credentials and
screenshots remain outside committed artifacts.

## Provider investigation and skipped recovery

Historical telemetry access with the authenticated Wrangler OAuth connection
returned HTTP 403 (`Authentication error`, code 10000). The signed-in Cloudflare
dashboard subsequently confirmed the original trial failures in the recorded
06:50–07:05 PDT window, but their upstream error values were `[REDACTED]` and
contained no HTTP diagnostics. Expiring, token-protected Worker version previews
used the deployed credentials for fixed nonclinical synthetic probes. Trial and
genomics requests both returned HTTP 200 with a candidate on `gemini-3.8-flash`.
The trial probe took 2,621 ms; genomics took 2,107 ms. Additional probes through
the deployed Google GenAI SDK also returned valid trial JSON and genomics text,
in 2,181 ms and 1,607 ms respectively. No active production deployment was
changed by these previews.

These probes establish current provider availability. They do not identify the
original upstream failure, whose persisted codes lack HTTP diagnostics. The user
explicitly instructed us to skip recovery of the reported failures because no
additional historical logs exist. Those failed executions remain untouched; no
historical cause is asserted. No real clinical selection or production
replacement execution was submitted.

## Monitoring

The shared read model emits unresolved counts, oldest unresolved age and
processing-without-executable-work counts. Resolution emits acceptance,
completion and resume latency; recovery emits throttling. Provider errors retain
only HTTP status, error code, timeout stage, model, request ID and retry hint.
Inspect canonical failure rates and payment invariants through existing
operations dashboards alongside these metrics. Phase reconciliation cycles
through bounded batches so persistent failures do not starve later commands.

Staging browser validation found a D1 compound-SELECT limit that the local
SQLite test database does not enforce. The command guard now uses a source CTE
and separate ownership lookups. Its exact statement compiles successfully on
remote staging D1 with no mutations. Unexpected pre-acceptance failures return a
recoverable form error; safe structural database diagnostics exclude SQL
parameters and clinical decisions.

Migration 0075 adds an atomic document resolution command marker and nullable
lab reviewer authority. The marker repairs a crash between evidence writing and
document readiness without accepting a newer or archived source. Unchanged
manual confirmations retain the snapshot and create no successor execution.
Historical-only retention does not cancel independently authorized current work.
Trial reassessment keys now include evidence and criterion decisions so a
confirmed correction cannot reuse an assessment of the earlier facts.

The initial full staging graph deployed from commit `9134a22c`. Its web app
version is `ea083893-d75f-488f-b056-c9fe8cd94170`; Case Refresh is
`c5451783-1b6b-49ad-8ff9-0de61c89e174`. Production migrations 0072–0075 also
applied successfully on 2026-10-08. Read-only production secret-name inventories
for the same seven affected targets found every name required by
`WORKER_SECRETS`. No secret value was retrieved or rotated.

Browser acceptance also found the managed Documents page lacked a localized page
title, and normalized JSON submissions produced a 401 on session expiry. Both
were corrected and their browser journeys pass at every tested width. The app's
no-referrer policy means return destinations must be sent explicitly; the API
accepts only same-origin dashboard paths. Nine focused regression cases cover
redirects, typed 401 responses and rejected external destinations.

A read-only production check before release confirmed the reported parent was
`running`, while its children are review-required, blocked or failed. The two
failed canonical executions were at attempt three and retry generation one. No
replacement execution or clinical decision was submitted.

Final trial-review validation found that the first correction incorrectly
required a prior review identifier. It now keeps the original assessment and
null prior lineage when no review exists. Existing reviews still require the
matching prior identifier, rejecting stale corrections. Individual criterion
actions select only their targeted finding; they do not confirm unselected
siblings. Fourteen focused trial tests passed after this final correction,
including a patient-authority integration test covering both invariants. The
full-suite count above is the earlier complete run, not a claim of a second
complete run after this correction.

## Production completion

All nineteen production Workers deployed successfully from commit `12e0e9d7` on
2026-10-08. The application is `716c8c55-e30e-44db-ac40-9f9d9617ccc6`; Case
Refresh is `80e5e820-a053-4d8d-9db2-059e46bf1e97`. The final staging app version
is `10de340e-e363-4c43-bee4-0b594f55a378`. Production sign-in returns 200,
authenticated workspace routes redirect anonymous requests to sign-in, and
expired action requests preserve their explicit, validated return path.

The reported case is now `waiting_for_review`, revision four, through the
existing Case Refresh consumer. A targeted `refresh_requested` event woke its
projection after the bounded scheduled scan. Wrangler's remote proxy did not
establish a connection and was stopped before submission. An expiring,
token-protected version preview published the event to the existing queue; its
version was never promoted. Active Case Refresh deployment remained
`80e5e820-a053-4d8d-9db2-059e46bf1e97`. Successful live queue and scheduled
invocations were observed with no exceptions.

A before/after comparison confirms all five child execution states, revisions,
retry generations and attempts remain unchanged. The two failed executions
remain at attempt three, generation one. The patient has zero resolution or
recovery commands, and no clinical selection was entered. Recovery of those
failures was skipped at the user's explicit instruction. Clinical decisions
remain for the patient or authorized managing caregiver in Needs attention.
