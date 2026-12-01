# FE-01B implementation result

Author: metadata  
Independent reviewer: /root (approved)  
Start: 2efb1ab6fb4ec29ac111e6089b385d99792806ad  
Commit: b975b4912d068c5913cfca9c639aff2c6130b3fc  
Integration SHA: execution-state.json

The shared scheduler now supports online-only polling, intervals measured from completion, immediate foreground resumption and explicitly continuing selected commands in background tabs. The document-specific timer, adaptive polling hook, assessment loop and two support-route intervals were removed. No new polling endpoint or transport was added.

| Consumer | Existing behavior retained |
| --- | --- |
| Two document hooks | Refetch the current query when online and visible. Wait five seconds after the previous refetch finishes, including after reconnect. |
| Assessment status in patient and support trial routes | Read immediately and on visible resume. Retry after 1.5, 3, 5 and 10 seconds from completion. Scope is the patient/assessment URL. Abort and ignore stale completions, deliver the terminal callback once. |
| Molecular Tumor Board | Submit the existing auto refresh POST with the active task ID. The server refresh action and job/payment handlers are unchanged. |
| Support Second Opinion | Revalidate the same authorized loader, including its candid-assessment observation set. Both former adaptive users pause when no queued time is known. |
| Support Trials and Summary | Continue revalidating at five and two seconds respectively, including hidden tabs. Summary's existing loader still owns snapshot checks and queued-work dispatch. FE-01C/01D track its command semantics. |

## Verification

| Check | Exit | Evidence |
| --- | --- | --- |
| corepack pnpm install --frozen-lockfile | 0 | Isolated worktree. |
| Six baseline ticket suites | 0 | 51 tests passed. |
| Ticket suites plus polling-adapter-contracts, trial-assessment-polling-client, foreground-task-lifecycle, managed-second-opinion-loader, patient-attention-polling, use-report-pdf-polling | 0 | 71 tests passed across twelve files. |
| Final polling-adapter-contracts suite | 0 | 4 tests passed, including a delayed Summary router promise and a simulated pending document refetch. MTB exercised the actual route callback. |
| pnpm lint, pnpm build, git diff --check and commit hooks | 0 | Includes typecheck, module-size and repository hygiene. |
| Production reference scan | 0 matches | useAdaptivePolling and useForegroundPolling are gone. |

Independent review approved caller closure and retention of command behavior. Rollback is a revert of the commit. No persisted data, wire format, release flag, access policy or payment change.
