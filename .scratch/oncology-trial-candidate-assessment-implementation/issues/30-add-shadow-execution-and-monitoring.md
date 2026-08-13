# 30 — Add no-influence prospective shadow execution and monitoring

**What to build:** Run the replacement assessment prospectively in shadow mode with a technical guard preventing its outputs from influencing user-visible results or clinical actions, while collecting approved quality, safety, source, and operational signals.

**Blocked by:** [Enforce reassessment, staleness, and Legacy Assessment rules](25-enforce-lifecycle-and-legacy-rules.md); [Build the locked job-to-assessment benchmark harness](28-build-assessment-benchmark-harness.md); [Build cross-surface assessment-to-presentation conformance](29-build-presentation-conformance.md); Wayfinder decision — [Define shadow evaluation, release, monitoring, and rollback gates](../../oncology-trial-candidate-assessment/issues/19-define-shadow-release-and-monitoring-gates.md)

**Status:** ready-for-agent

- [ ] Enforce no-influence shadow routing at the assessment and presentation boundaries.
- [ ] Record approved aggregate stage metrics, abstentions, unknowns, source failures, drift, latency, and incidents without retaining unnecessary patient data.
- [ ] Provide authorized operational views that clearly distinguish shadow evidence from released clinical behavior.
- [ ] Detect and alert on attempted shadow-output consumption, schema drift, source degradation, and evaluation gaps.
- [ ] Add tests for non-influence, PHI-safe telemetry, failure isolation, alert thresholds, retries, and shadow shutdown.

