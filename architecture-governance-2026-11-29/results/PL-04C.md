# PL-04C implementation result

Author: deps. Independent reviewer: root. Baseline: 2003c248. Product commit: 45a01b04.

All 27 Worker console fingerprints now use the scoped logging authority. The previously uncatalogued ticket path, `workers/shared/llm-jobs/mirror.ts`, held a registered `options.logger ?? console` fallback. The integration owner approved that scope amendment. The shared runtime still invokes the original failure callback, honors throw mode, and supports the caller's injected sink. That sink receives a validated correlation ID and a safe failure class.

| Consumer | Published diagnostics and retained behavior |
| --- | --- |
| Application fetch and scheduled recovery | Correlated, redacted fetch failure and one HTTP metric. Scheduled failures keep their original independently scheduled effects. |
| AI, MTB and canonical sweepers | Same parser, expiry, guarded requeue and retry branches. Invalid payloads and failure messages stay outside the log envelope. |
| Orchestration events and terminalization | Known worker family, job correlation, state and classified cause. Terminal decisions, payment and delivery order remain intact. |
| Analytics, notification and payment parsing, Second Opinion language normalization | Static warning, same schedule/metadata and language fallbacks. |
| MTB provider and diagnostic persistence | Bounded numeric status/delay and known timeout stage. Persistence stays guarded and its failure still resolves. |
| Cleanup | Structured completion counts and a classified failure. The failure still propagates. |

Removed the three-branch raw thrown-object serialization, ad hoc stringified cleanup logs, mirror error stringification, Worker exception group, and all Worker console fallbacks. The catalog now permits one shared sink and nine development-only UI diagnostics. No catalog rule threshold changed.

The pre-change nine suites passed 46 tests. The migrated eleven focused suites passed 57. A separate final run of catalog, mirror/runtime and Worker error boundary passed 16 tests. The Worker boundary invokes the real fetch handler with a failing router and inspects its 500 response, exact single metric and single redacted log. The mirror case exercises injected and default sinks and confirms callback/throw identity. The architecture scan and production module-size gate passed. Commit hooks checked the whole repository and ran typecheck. The isolated full lint gate and production build both passed.

Rollback reverts the product commit and its catalog ratchet together. There are no schema, queue format, API or deployment changes.
