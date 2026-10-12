# Trial provider timeout recovery — production, October 11, 2026

## Failure and boundary

The reported trial job exhausted three attempts in the assessment phase with
persisted HTTP 524 diagnostics for `gemini-3.8-flash`. A free recovery reproduced
the failure after two batches and 24 saved assessments. A token-protected,
three-minute Worker version preview using the deployed credentials returned
valid synthetic JSON in 1,774 ms. This established availability for small
requests, not reliability for the full assessment workload.

The original request policy allowed up to 20 trials per request and retried the
same timed-out work. The fix limits new batches to four trials and splits
HTTP 408/504/524 or aborted/timed-out enhanced requests into sequential halves.
Single-trial failure still propagates. Every response retains complete trial
coverage, identifier and evidence validation before caching or publication.
Authentication, quota and other provider errors retain the queue retry policy.
Error wrapping preserves timeout causes, including DOM exceptions.

The initial 45-second deadline caused HTTP 504 failures on real structured
assessments. The final deadline is 90 seconds. The smaller requests and splitting
are retained; the clinical model, evidence, and eligibility rules are unchanged.
No historical job status or clinical selection was edited directly.

## Release

Production target: `polaris-trial-matcher` in the existing Cloudflare account.
This is a focused consumer deployment; no binding, schema, queue payload,
release gate, model or producer contract changed.

- Code: `49d0000b`, followed by deadline adjustment `67c24618`; pushed to `main`.
- Initial Worker version: `3c3479e2-8d69-4f52-ab60-0218602e8a23`.
- Final Worker version: `99630a75-5bfa-4dcc-bbc5-8b5aae8bb6fe`.
- Deployed with Wrangler from the clean managed checkout, preserving the
  production queue consumer and cron configuration.
- No local `.dev.vars` was created. Read-only secret inventory verified the
  required `GEMINI_API_KEY`, `OPENAI_API_KEY`, and `LLM_CACHE_ENCRYPTION_KEYS`.

The optional synthetic streaming probe returned valid JSON in 1,497 ms. It used
an expiring, token-protected version preview and did not receive production
traffic. Streaming is not part of this release.

## Verification

- Regression was red before the fix: HTTP 524 escaped rather than recovering.
- Final focused run: 102 tests passed across the engine, worker, timeout recovery,
  and analysis lineage files.
- Full suite: 443 files passed, two skipped; 2,932 tests passed, three skipped.
- The 90-second adjustment additionally passed all 12 timeout regression tests.
- Lint, TypeScript, build, full graph deployment plan, and trial Worker packaging
  dry run passed. Commit hooks passed for both code commits.
- Tests cover all three timeout HTTP codes, actual deadline cancellation,
  preserved DOM-exception causes, bounded new batches, single-trial failure,
  non-timeout errors and rejection of incomplete results after splitting.

## Production recovery

The replacement was submitted through Needs attention → Retry free. Its
payment record is `free_upgrade`, with zero credits charged. Prior failed jobs
and their diagnostic history remain intact.

The canonical job and owner job completed with 100 trial candidates processed.
The browser showed Clinical trials **Complete**, 100 results, and
**Needs attention (0)**. The final payment record remained `free_upgrade` with
zero credits charged. The replacement completed through normal queue
finalization; no direct status repair was used.

Provider latency remains significant. This 100-candidate recovery took about
51 minutes across its attempts, including the initial 45-second policy. Some
batches needed splitting while others completed directly. The release improves
timeout recovery without lowering clinical validation requirements.

The private screenshot and safe operational logs are retained locally under
`.scratch/trial-provider-recovery-2026-10-11/`; clinical content and credentials
are not included in this committed receipt.
