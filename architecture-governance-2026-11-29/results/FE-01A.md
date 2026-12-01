# FE-01A implementation result

Author: metadata  
Independent reviewer: /root (approved)  
Start: adde03ad22faba31f97ea90f2dc22223adf486f9  
Commits: 78fee10a95fbcf04e67d44e6f5ea9a16a802f10c, 0bd9873ae1f4d915cd759c8687c14c31737cb7f6  
Integration SHA: tracked in execution-state.json

## Implementation and caller closure

The new useForegroundTask hook owns one timer, a visibility listener and suppression of overlapping asynchronous ticks per scope. It calls the latest callback and removes subscriptions on scope changes, disable or unmount. Both previously independent timer implementations were deleted.

| Consumer | Preserved behavior |
| --- | --- |
| useTargetedPolling | Immediate initial read and visible resume. The unchanged public data/state/load API retains same-origin fetch, manual alternate href, abort and request generation checks. Automatic ticks wait for active manual requests. Direct consumers are caregiver guidelines, messaging, report PDF, Deep Search, document detail, Explore, Guidelines, Second Opinion and Trials. |
| WorkspaceAttention | Delayed 15-second read, URL with encoded returnTo, same-origin sign-in redirect restriction, changed-signature revalidation and transient transport-error recovery. Aborted responses cannot redirect or revalidate after scope changes. |

The second commit fixes one independently reproduced behavior. A stable queue formerly kept its initial 2-second cadence beyond both age thresholds. The scheduler evaluates its next delay at each tick. Known queue times now transition from 2 to 4 to 8 seconds at the documented thresholds. An empty list retains 8 seconds and pending items without a known timestamp retain 4 seconds. Each adapter owns its own transport and no global state was introduced.

## Verification

| Command or check | Exit | Evidence |
| --- | --- | --- |
| corepack pnpm install --frozen-lockfile | 0 | Local isolated worktree at the start SHA. |
| Five existing Vitest suites from ticket | 0 | 31 baseline tests. |
| Stable-queue clock fixture on first commit | 1 | The test observed extra fetches beyond 30 and 90 seconds. |
| pnpm exec vitest run tests/use-targeted-polling.test.tsx tests/patient-attention-polling.test.tsx tests/use-report-pdf-polling.test.tsx tests/api.poll-jobs.test.ts tests/routes.api-polling-routes.test.ts tests/foreground-task-lifecycle.test.tsx | 0 | 37 tests passed. Coverage includes manual/timer concurrency, delayed responses, cleanup, visibility, clock thresholds, attention transport recovery and PDF polling. |
| pnpm lint and pnpm build | 0, 0 | Typecheck included in lint. Client and Worker SSR builds passed. |
| Both commits' pre-commit and commit-msg hooks | 0 | Commit-time hygiene, Biome, TypeScript and commit lint. |

Independent review approved the scope, callback ownership and scheduling contracts. No changes to database records, protocol payloads, clinical policy or authorization. To revert, undo the cadence change before the scheduler refactor.
