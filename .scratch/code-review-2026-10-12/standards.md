# Whole-codebase review: Standards and shared UI findings

Reviewed snapshot: `c35382d92e77fffc61125c3afe25f086067aaa9b` (current code, not a diff).
Review date: 2026-10-12, America/Los_Angeles.

The user explicitly requested the whole codebase, so the code-review skill's normal diff boundary was replaced with the current tree. This pass concentrated on shared UI, hooks, messaging, documents, reports, tasks, settings, and accessibility contracts. Findings below distinguish documented-standard breaches from correctness defects found while following those interfaces. There are no subjective smell-only findings.

## Standards and evidence

Sources: `AGENTS.md`, `docs/README.md`, `docs/development/testing-and-quality.md`, `docs/development/accessibility-and-ui.md`, plus current product journeys and patient-workspace access documentation. Formatting, strict typing, module-size, localization scanner, and other enforced gates are left to the root review's automated checks.

The four review probes are saved at `.scratch/code-review-2026-10-12/probes/standards.test.tsx.txt`. They deliberately assert the observed defect, not the desired fixed behavior, and must not be adopted as permanent regression tests without reversing the relevant expectations.

Executed:

```text
node node_modules/vitest/vitest.mjs run \
  <temporarily-materialized-standards-probe> \
  tests/markdown-renderer.test.tsx \
  tests/use-targeted-polling.test.tsx \
  tests/message-composer.test.tsx \
  tests/dashboard-messages.route.test.tsx

5 files passed; 17 checks passed (4 defect probes, 13 existing checks).
```

Also executed the actual Markdown renderer with `tsx` and `renderToStaticMarkup`; its HTML contains only checkbox inputs for task-list examples. The normal `pnpm exec` command attempted automatic dependency maintenance and stopped at its non-TTY purge confirmation; no dependency installation was performed. Direct installed binaries avoided that issue.

## Correctness findings

### S1 — P1: Preserve the text after Markdown task-list checkboxes

- Location: `app/components/ui/markdown-renderer.tsx:280-288`, particularly the unconditional `return` at line 288.
- Trigger: render `- [ ] Take medication\n- [x] Call clinician` through the actual shared `MarkdownRenderer`.
- Observed: the installed Marked version produces a `checkbox` token followed by the list item's text token. `renderListItemTokens` returns at the first checkbox, discarding every remaining token. Both instructions disappear; the page contains two empty, disabled checkboxes. Nested details after task items disappear too.
- Impact: the shared renderer is used for messages and clinical/report/Assistant text. Checklist instructions supplied by a clinician or generated in an analysis are silently omitted from the visible content.
- Evidence: direct server rendering and the first scratch probe reproduce the missing text. `tests/markdown-renderer.test.tsx` covers GFM tables, links, HTML suppression and URL safety, but no checked/unchecked task list.
- Solution: append the inline token result to `nodes` and continue the loop (`nodes.push(...renderInlineToken(...)); break`) instead of returning. Keep subsequent text and nested block tokens.
- Validation: assert checked and unchecked state AND complete text for tight/loose/nested lists, including links, emphasis, nested lists and continuation paragraphs. Confirm the normal `Markdown` entry point recognizes the sample.
- Classification: functional correctness; no separate code-smell assertion.

### S2 — P1: Page messages from the newest end before prepending older history

- Location: `app/lib/services/messaging.server.ts:404-409`; counterpart `app/components/messaging/redesign/conversation-view.tsx:110-144`.
- Trigger: open a patient/caregiver thread with 151 messages, or send a new message once a thread contains 100 messages.
- Observed: `getThreadMessages` orders ascending and applies `limit:100`, so the loader returns messages 1–100 instead of the latest 100. The view treats `offset:100` as older history and prepends messages 101–150, producing the sequence 101–150,1–100. Revalidation continues returning 1–100 after new messages arrive. The loader still calls `markMessagesAsRead` for the whole thread (`app/routes/dashboard/messages.tsx:134-144`, and the corresponding threadId path), clearing unread state for replies that were never displayed.
- Impact: active conversations hide their newest content and show history out of order. New replies can vanish after the optimistic send state ends while being reported read.
- Evidence: end-to-end source trace from route loader to shared service and API pagination to `setOlderMessages`. `tests/messaging.server.test.ts:325-358` checks only two chronological messages; route tests mock service/ordering and test only thread changes and stale pagination responses.
- Solution: query newest first with a stable `(createdAt,id)` ordering, reverse each returned page for display, and use a before-message cursor for older history. Merge/deduplicate history with the refreshed latest page and preserve scroll position. Limit read marking to messages actually delivered/displayed, or explicitly define a latest-visible boundary.
- Validation: D1-backed 151-message fixture; initial page ends with 151; older page precedes it chronologically; append 152 while viewing and after loading history; no missing/duplicate records; timestamps tied; deleted records; unread count must not clear unseen newer replies.
- Classification: functional correctness. Current product journeys require coordination through Messages; this is not merely a naming/style issue.

### S3 — P2: Invalidate in-flight polling when the resource URL changes

- Location: `app/lib/hooks/use-targeted-polling.ts:129-138,158-164,201-205`.
- Trigger: start a delayed poll for document A, navigate within the reused document route to document B before it resolves, then release A's response.
- Observed: cleanup for URL/enabled changes stops only the interval. Abort and request-generation invalidation happen only on unmount. The new poll is skipped while `stateRef` is loading, and A's old request invokes the latest `onDataRef` callback for B. The scratch probe reproduced that exact callback switch.
- Impact: `app/routes/dashboard/documents.$documentId.tsx:438-440` blindly applies the stale `documentStatus`, so B can show A's processing/manual-review state and an irrelevant revalidation. Other shared polling consumers can likewise handle data after being disabled or switched to another report/patient.
- Solution: scope the request generation and abort controller to the current URL/enabled resource identity. Invalidate/abort old work and reset loading when that identity changes; ensure a request for the new identity can start immediately. Gate callbacks on the identity captured when the request began, including callers using `load(href)`.
- Validation: deferred-response tests for A→B, enabled→disabled, unmount, rapid A→B→A, and a fetch implementation that resolves despite abort. New resource polling must proceed and stale callbacks must remain uncalled.
- Classification: functional correctness. Existing `tests/use-targeted-polling.test.tsx` covers HTTP error isolation and signature behavior, not resource changes.

### S4 — P2: Connect or remove the thread actions that currently do nothing

- Location: `app/components/messaging/redesign/conversation-view.tsx:200-207`.
- Trigger: open a conversation's overflow menu and select View profile, Archive thread, or Block user.
- Observed: every item is plain label text inside `DropdownMenuItem`, with no link, handler, form or mutation. The menu closes without action. Archive has an existing route/service implementation (`app/routes/dashboard/messages.tsx` action `archive`, `toggleThreadArchive`), but this UI never submits it.
- Impact: the only presented archive control does not archive. The prominent destructive Block user label suggests an operation that is never performed, leaving the user's expectations about contact incorrect.
- Solution: wire archive/unarchive to the existing authenticated action and consume its result; link profile only to a defined authorized destination. Remove unsupported blocking UI until the product behavior and server implementation exist, or implement it as an explicitly scoped feature with confirmation and authorization.
- Validation: interaction tests click each supported item and assert the destination/submitted thread, success/error state, and resulting sidebar membership; unsupported actions must be absent. Include read-only caregiver mode and archived threads.
- Classification: functional correctness / incomplete user-facing behavior, not speculative-generalization cleanup.

### S5 — P2: Poll mutation versions, not only latest-message creation time

- Location: `app/lib/services/messaging.server.ts:772-789`, especially `t.lastMessageAt > since`; consumer `app/components/messaging/use-message-polling.ts:30-35`.
- Trigger: A and B have a thread open with the poll cursor later than the last sent message. A deletes an existing message, or B reads A's sent message, without sending another message.
- Observed: these operations update `messageThreads.updatedAt` (`syncThreadUnreadCounts` and `syncThreadPreview`, lines 115-149). The polling service does not select/use that column. Deletion moves `lastMessageAt` backwards or leaves it unchanged; reading does not change it. `updatedThreadIds` remains empty and the client returns without revalidation, even if `totalUnread` changed.
- Impact: the other open client continues showing deleted text, stale unread counts and unread receipts until another new message or manual navigation occurs. Archive state has the same mutation-time mismatch, and the poll always excludes archived rows despite the UI allowing them to be shown.
- Solution: use a server-issued monotonic/version cursor covering relevant thread mutations, or at minimum compare `updatedAt` and return a server cursor; make archive filtering match the viewed scope. Avoid feedback loops by making read marking a no-op when nothing changed. Do not advance change cursors from the browser's wall clock.
- Validation: two-client simulations for delete-latest, delete-older, mark-read, archive/unarchive and archived-thread messages. With no new send, a poll must still identify the changed thread; repeated polls without mutation should settle.
- Classification: functional correctness. Existing service polling tests exercise send/no-new-message cases, not mutation-only updates.

## Documented UI-contract breaches

### S6 — P2: Wait for the message deletion response before announcing success

- Location: `app/components/messaging/message-actions-menu.tsx:57-59`.
- Rule: `docs/development/accessibility-and-ui.md`, Interaction: “Loading actions prevent duplicate submission and retain inline success or error state …”; dialogs “show validation inline.”
- Trigger: delete one's own message while the action returns 400 (for example, stale/deleted identity or service rejection), or fail the request.
- Observed: `handleDelete` submits, then immediately calls `toast.success`. The confirmation action closes the dialog; the component never reads `fetcher.state` or `fetcher.data`. This is a separate fetcher from the route's send fetcher, so the route error handler does not display its returned error.
- Impact: the UI reports that sensitive message content was deleted even when it remains stored and visible. A user can submit again without a pending guard.
- Solution: hold a controlled confirmation/pending state, disable repeat deletion, inspect this fetcher's response, close/announce only on confirmed success, and retain an inline error on failure.
- Validation: component tests for submitting, successful deletion, HTTP/service rejection, network interruption and retry; success toast must never precede a successful response and only one request may be active.

### S7 — P2: Reconcile task checkbox state with the authoritative todo

- Location: `app/components/todos/todo-item.tsx:46,76-85`.
- Rule: same loading/error-state requirement in `docs/development/accessibility-and-ui.md`, Interaction; `docs/development/testing-and-quality.md` requires React UI keyboard/state checks through production interfaces.
- Trigger: toggle a task and receive a failed mutation followed by the authoritative unchanged todo, or revalidate after another actor changes `todo.completed`.
- Observed: `isChecked` is initialized once from props and changed optimistically before submission. No effect or render derivation reconciles subsequent props, and the fetcher response is never inspected. Both cases reproduced with the real `TodoItem` in scratch probes: unchecked→server true remains unchecked; optimistic true→error/server false remains checked with no error shown.
- Impact: the checkbox, crossed-out title and overdue indicator disagree with persisted clinical tasks until the component remounts. On the unfiltered task page this can continue after successful revalidation.
- Solution: derive settled state from `todo.completed`; represent only a pending desired value separately, clear it after settlement, and show/retry failures inline. Prefer an idempotent set-completed mutation over a toggle when reconciling competing clients.
- Validation: successful and failed toggles, prop changes with the same task ID, external completion/uncompletion, rapid interaction and retry. Assert checkbox, title styling and overdue label together.

### S8 — P2: Make message action controls named and visible on keyboard focus

- Location: `app/components/messaging/redesign/message-bubble.tsx:84-102`; also `app/components/messaging/redesign/conversation-view.tsx:170-178,194-198`.
- Rule: `docs/development/accessibility-and-ui.md`, Interaction: “Every action is keyboard complete and exposes a visible focus indicator.”
- Trigger: at a desktop viewport, use Tab to reach the message action button without pointing at its message bubble; inspect the accessible names of the message, thread overflow and mobile Back buttons.
- Observed: the message button's parent has `md:opacity-0` and reveals only on hover. Its descendants' focus rings remain transparent because there is no `focus-within` reveal. Each cited button contains only a Lucide SVG and lacks text, `aria-label`, `aria-labelledby` or a titled SVG; the shared Button wrapper does not add an action name.
- Impact: keyboard users tab to an invisible control, and screen-reader users receive unnamed actions for copying/deleting messages, thread options and returning to the list.
- Solution: reveal on keyboard focus (`focus-within` in addition to hover) and add localized accessible names, ideally including message context. Reuse a named shared icon-action primitive if that reduces repetitions without hiding the semantics.
- Validation: render actual primitives, query each button by its localized role/name, and perform a desktop keyboard-only browser pass checking computed opacity/visible focus and dropdown access. Existing messaging tests mock primitives and check target class names only; they do not cover these behaviors.

## Coverage and limits

Broad searches covered all `app/components`, `app/hooks`, `app/routes` for built-in prompt/confirm usage, stored browser state, unsafe HTML insertion, custom tab/keyboard patterns and polling consumers. Targeted source reads covered document list/detail/date/review flows, shared Markdown and URL policy entry points, virtualized tables/scroll, all shared hooks, report PDF/email polling, report view modes, messaging UI/services/routes, patient tasks, caregiver task board, sidebar queue preferences, chart controls, account/password/session/notification settings, responsive dialogs, and representative admin/caregiver forms. Related focused tests were read, and 17 checks executed as listed above.

No complete rendered-browser accessibility, dark-mode/contrast, RTL, screen-reader, touchscreen or authenticated staging pass was performed in this subreview. Chart controls were traced and already expose focus handlers; hypothetical issues were not promoted. Avatar object URL cleanup, responsive modal overflow and broad extraction/refactor suggestions were not retained without sufficient impact evidence. This pass does not claim every defect in the repository has been found; backend security, billing, worker and operational coverage belongs to the sibling/root passes.

Potential baseline smells (large route modules, repeated fetcher state handling, repeated conditional formatting) were not reported independently: size is tooling-enforced and generic refactors without a demonstrated defect would be subjective. The fixes above can introduce small shared seams when they address the actual behaviors.

## Reproduction archive

The probe sources were archived as text after execution so they cannot enter ordinary Vitest discovery. The earlier command above records the original execution; to rerun all retained evidence use `node .scratch/code-review-2026-10-12/run-probes.mjs`. The runner materializes temporary tests, executes them, and removes them. See `reproductions.log` for the final combined run.
