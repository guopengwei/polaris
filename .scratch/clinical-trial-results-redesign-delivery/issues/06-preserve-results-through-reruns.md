# 06 — Preserve valid results through reruns and failures

**What to build:** Keep the last completed Trial Candidate result available
while a new snapshot-bound run waits, runs, or retries, then replace it
atomically only after a valid completion; retain it when the new run needs
attention.

**Blocked by:** 03 — Make the canonical assessment primary with safe legacy fallback; 04 — Deliver evidence-first Trial Candidate cards and focused details

**Status:** resolved

- [x] The page exposes only Waiting, Running, Retrying, Complete, and Needs
      attention as caregiver-facing execution states.
- [x] Attempt count appears only while retrying and no synthetic progress
      percentage is displayed.
- [x] Starting a rerun leaves the last completed result visible.
- [x] A visible earlier-Patient-Snapshot notice includes the snapshot date and
      explains that newer records are being assessed.
- [x] Candidates and findings from different Patient Snapshots are never
      combined in one result.
- [x] A newly completed result replaces the previous result atomically only
      after its presentation passes compatibility and validity checks.
- [x] Retry exhaustion or terminal failure leaves the prior valid result
      available with one concise explanation and one permitted next action.
- [x] When no prior result exists, terminal failure shows a compact
      condition-specific failure state without raw errors, job identifiers, or
      provider details.
- [x] One rerun action serves matching and current reassessment semantics for
      the active audience.
- [x] Polling or event-driven refresh never resets a retrying presentation to a
      zero-progress state or hides a valid completed result.
- [x] Behavioral tests cover waiting, running, retrying, successful atomic
      replacement, terminal failure with and without prior results, and stale
      snapshot labeling.
