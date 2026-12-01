# WF-08-MTB implementation result

Implementer: logging agent  
Reviewer: integration agent  
Start: `4087dbcb`  
Commit: `04bad496e907041df6e277298577cdfe764e5ea2`  
Conclusion: done

## Lifecycle and callers

| Production seam | Disposition |
| --- | --- |
| MTB canonical queue | The shared delivery operation claims, renews leases, fences execution, reschedules or settles, and acknowledges. The family still hydrates stored work and owns release checks, revision-pinned document inputs, provider classification, partial output and report writes. |
| Family retry projection | Both delivery paths use the same owner update guarded by attempt and trace. A canonical retry projects queued state after a successful canonical reschedule. Existing family broker-attempt retry policy remains intact. |
| Terminal owner and payment | Canonical execution delegates settlement and recovery to the shared terminalizer, including the owner rows and payment. A narrow owner adapter passes the four existing public MTB report codes from a durable intent into the family projection. Other terminal states use the sanitized core diagnostic. Legacy settlement remains in its existing path. |
| Compatibility | The runtime flag, real legacy start and POST refresh/poll command, canonical and legacy cron, release gates and source revision pinning remain. No dispatch or application API changes. |

Removed the canonical fallback into the legacy parser after a failed claim, duplicate claim/fence/stale/settlement branches, duplicated retry projection SQL, and canonical payment finalization during provider execution. No shared core changes.

## Verification

| Gate | Local result |
| --- | --- |
| Six ticket suites before editing | 53 passed, /tmp/wf08mtb-before.log |
| Same six plus mtb-canonical-delivery-contract | 7 suites, 59 passed, /tmp/wf08mtb-final.log |
| Biome, typecheck, repository hygiene, commitlint | Passed, /tmp/wf08mtb-commit.log |

Real Worker tests exercise denied release before storage/model access and refund in both modes, retry after 429, and stale completion and failure during takeover in both modes. Tests also cover early dispatch, stale dispatch generation, interruption before owner projection, scheduled repair and terminal redelivery. Source pinning, combined-document deduplication, partial output and application refresh remain covered by the existing suites.

## Review and rollback

Integrator approved the family migration. Revert the family commit as one unit. No data, payment, report content, queue or schema migration and no deployment.
