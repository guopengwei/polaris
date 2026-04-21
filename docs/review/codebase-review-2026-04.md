# Codebase Review - 2026-04

This review is a broad architecture and implementation audit of the current
repository surface as of 2026-04-21. It is based on:

- repo-wide file inventory
- key route, worker, schema, and script entrypoints
- configuration review across `wrangler*.jsonc`
- test and service surface inspection

It is not a formal proof that every line is correct. It is intended to surface
the highest-value technical risks and structural observations.

## High-Level Assessment

Polaris is a strong, ambitious monorepo with:

- clear separation between interactive app code and worker-owned async jobs
- unusually thorough test coverage for a product of this shape
- durable state models for AI/report workflows instead of transient request-only
  logic
- good attention to multilingual, billing, audit, and operational concerns

The main weaknesses are not lack of architecture. They are boundary drift and
operational inconsistency in a system that has grown quickly.

## Findings

### 1. Caregiver queue "realtime" behavior is not implemented end to end

Severity: high

Evidence:

- `app/routes/dashboard/caregiver.tsx` expects `queue:update` events from
  `EventSource("/api/caregiver/queue/stream")`
- `app/routes/api.caregiver.queue.stream.ts` currently emits only connection and
  heartbeat events and contains an explicit TODO for proper pub/sub

Impact:

- caregivers can believe they are on a live queue when they are not
- queue views may remain stale until manual refresh/reload
- operational workflows depending on quick attention updates are weaker than the
  UX implies

Recommendation:

- either implement actual queue update broadcasting or demote the UX to an
  explicit polling model
- add an integration test that proves a queue update reaches the client

### 2. Error reporting still stops at console logging

Severity: medium-high

Evidence:

- `app/lib/utils/error-reporting.server.ts` has explicit TODOs for external
  monitoring integration

Impact:

- production investigation depends heavily on logs and metrics
- there is no centralized exception pipeline for app-layer critical errors
- response speed will degrade during intermittent or low-frequency failures

Recommendation:

- wire `reportError` and `reportWarning` into a real monitoring backend
- ensure worker and app incidents can be correlated by route/worker/user/job id

### 3. Caregiver permissions remain dual-sourced between legacy and new fields

Severity: medium-high

Evidence:

- `app/lib/database/schema.ts` marks `accessLevel` as deprecated and says
  `role` is authoritative
- many route and service paths still read and write `accessLevel`, including
  caregiver, support, and admin flows

Impact:

- permission logic can drift if only one field is updated or interpreted
- future migrations become riskier
- docs, copy, validations, and access checks are split across two mental models

Recommendation:

- define a single source of truth for permission checks
- centralize compatibility mapping in one layer
- remove direct legacy-field use from UI/routes once migration is complete

### 4. Staging and environment support are only partially normalized

Severity: medium

Evidence:

- package scripts advertise fleet-level staging commands
- `scripts/deploy-all-workers.mjs` forwards `--env` to every worker config
- only a subset of `wrangler*.jsonc` files define `env.staging` or
  `env.development`

Impact:

- staging rollouts can behave inconsistently across workers
- config drift is easy to miss
- operators may assume parity that does not exist

Recommendation:

- explicitly decide whether staging is first-class or partial
- normalize env blocks across the fleet or narrow the scripts/docs to the
  supported subset

## Strengths Worth Preserving

- worker fleet decomposition is coherent and maps well to product domains
- tests cover routes, workers, scripts, and UI behaviors rather than only unit
  helpers
- report/PDF generation is treated as a first-class artifact system
- multilingual support is integrated deeply enough to matter
- billing and audit concerns are present in core flows rather than bolted on

## Architectural Risks To Watch

- route sprawl across patient, caregiver, proxy, and admin variants
- feature-flag complexity around runtime-v2 AI paths
- binding/config drift between `wrangler*.jsonc`, generated env types, and
  shared binding helpers
- continued schema growth without parallel simplification of mental models

## Suggested Next Actions

1. Fix or redesign the caregiver queue realtime contract.
2. Integrate external monitoring into app-level error reporting.
3. Finish the caregiver permission migration and collapse onto one field/model.
4. Normalize staging support and deployment documentation.
5. Add architecture tests or config assertions for worker binding parity.

## Review Notes For Future Maintainers

If you repeat this review later, recheck:

- queue consumers and sweepers
- `wrangler*.jsonc` parity
- permission-field usage
- report and PDF follow-on chains
- app-to-worker binding coverage
