# Care Space local verification, 17 December 2026

**Historical local rehearsal.** Neither staging nor production was changed or
qualified. The [subsequent deployment changes](../operations/deployment.md#deploying-either-system)
removed the deployment gates for both systems. The measurements below describe
the earlier builds.
No patient data, hosted checkout, clinical provider, email recipient or
real microphone was used in these checks.

## Delivery status

| Phase | Local result | Still gated or incomplete |
| --- | --- | --- |
| 0 | Separate inventories, builds, journal and three running Workers | Live resource verification and platform limits |
| 1 | Fixture sign-in, invitation references, decline, withdrawal, scoped grants, time-only stewardship, separate review, inspection, limited guide recovery and revocation | Real identity verification and documented stewardship |
| 2A | Mei and Lin completed the first demo in both transport modes | Human usability and safety review |
| 2B | Credential drill, scoped inbox, handoff, explicit backup request, withdrawal, acceptance, reply and simulated delivery | Staffed coverage, localized rules and real delivery |
| 2C | Treatment history, dose reports, visit preparation, reviewed summaries and tasks, opt-in alerts, patient and helper support requests, Comfort Mode, grant-specific keepsakes and reversible archive | Approval for real proxy transfers, external reminders and post-death access |
| 3A | Private photo viewing, text and narrow native PDF review, calendar-aware dates, comparison of dated rows, patient condition choices, source-specific sharing and withdrawal, physician review and snapshots | OCR, complex document handling and clinical extraction |
| 3B | Private credit history, simulated settlement, cited guide, patient-selected copies and comparison, independent PDF, local sample translations, six offline report previews and a synthetic trial review history | Hosted checkout, qualified providers, reports and translations |
| 3C | Editable visit recall, reviewed symptom dictation, private history and reviewed Circle copies | Device, provider and language qualification |
| 4 | Browser, migration, recovery and disabled build rehearsals | Isolated staging, human review and release authorization |

## Reproduction and scope

Follow the [local rehearsal](../operations/care-space-local.md). This record
covers the working tree on `codex/polaris-v2` based on v1 commit
`9af749c81e102bd9f5c57f3f17c87029c555dd14`. It is separate from the signed
v1 release history. No deployed Worker version IDs were collected.
The [continuity review](care-space-continuity-2026-12-17.md) covers the
19 configured v1 targets, their producer and consumer relationships,
recovery schedules, secret names and metrics.

| Check | Local evidence |
| --- | --- |
| Baseline | V1 schema parity, 19-target dry run, five acute-risk tests and 82 tests in the eight requested suites passed before changes. |
| Tooling | Node 24.19.0, pnpm 10.17.1, Wrangler 4.125.0, Playwright 1.62.1. The available Chromium headless shell revision 1243 was selected through `BROWSER_BIN`. |
| Storage | Fifty-nine migrations from `0000_init` through `0058_invitation_membership` replayed locally. The v2 migration digest is `sha256:8c13ef181e27983f765145c3e1c909a1dd0a58489b90b5e900635fc0294055cd`. The cold replay test uses Wrangler’s own SQL splitting. |
| Isolation | V1 selects 19 Workers and v2 selects three. Development, staging and production configs compiled locally. The v1 Wrangler redirect checksum matched before and after v2 builds. Target, environment, binding, migration and signed inventory substitution checks passed. |
| Assets | Gzipped JS and CSS totals in bytes were 935,810 for Workflows, 472,549 for Web, 32,852 for Ops and 199,570 for the client. The case route loaded thirteen JS assets at 180.1 KiB gzip plus 2.4 KiB CSS gzip. The inbox loaded twelve JS assets at 127.4 KiB gzip. The operator page loaded eleven JS assets at 116.9 KiB gzip and the same CSS. The additional 200 KiB total client limit is provisional. |
| Runtime | The local Web Worker submitted the same job twice. The Workflow rendered a PDF and wrote R2. The queue consumer verified the file and recorded a durable receipt. A subsequent request and reload returned the original result. |
| Recovery | The restore check rejected an older fixture missing the latest migration. The upgrade from `0028_companion` restored five originals and two PDFs. Upgrades from `0029_private_outputs`, `0030_inspection`, `0031_task_outcomes`, `0032_condition`, `0033_source_dates`, `0034_backup_requests`, `0035_nurse_identity` and `0036_visit_sharing` each preserved six originals, five extractions, four payloads and four PDFs. Upgrades from `0037_operator_recovery`, `0038_trial_review`, `0039_invitation_closures`, `0040_staff_access`, `0041_escalation_history`, `0042_helper_support`, `0043_review_locations`, `0044_guide_evidence`, `0045_guide_deadlines`, `0046_companion_sharing`, `0047_erasure_receipts`, `0048_delivery_recovery` and `0049_visit_questions` each restored seven originals, six extractions, five guide payloads and five PDFs across two cases. The fresh installation and upgrades from `0050_care_preferences`, `0051_processing_recovery`, `0052_source_privacy`, `0053_task_eligibility`, `0054_task_receipts`, `0055_circle_readers`, `0056_guide_shares` and `0057_payment_receipts` each restored nine originals including two photos, six extractions, five guide payloads and five PDFs. Database integrity, foreign keys and object digests matched. The restored audit linked the proxy visit to its actor and subsequent transfer. Reversing archive restored no grants or shared keepsakes. The drill selected preservation and reconciliation after writes. A mock partial Worker activation failed verification. |

The fresh browser probe took 1,982 ms from process start to a successful HTTP response
and 36 ms for render plus R2 write. The PDF was 2,482 bytes. The measured RSS
of the local workerd process group at receipt was 249,056 KiB. That sample
includes emulator overhead and precedes loading the native PDF reader. It
does not measure peak memory. Neither per-isolate memory nor cold startup in
Cloudflare was measured. The local compatibility date is 2026-08-27 for the
installed runtime. Remote configs used 2026-09-03 and disabled mode in this rehearsal.
In the built JavaScript, PDF.js worker code, PDFKit and glossary phrases
were present only in the Workflows output. The web and browser bundles
contain the controls to display the result and explain a fallback.

### Migration preflight

The [v2 runner](../../scripts/db/v2-migrations.mjs) previously compared
table names. A removed deadline trigger would leave those names unchanged.
The runner and restore check now compare all 424 application definitions
in the current journal. The raw migration scripts and local D1 differed
at two trigger comments. Replaying the installed Wrangler splitter produced
an exact match. [Release tests](../../tests/v2-release.test.ts) rejected
a missing trigger or index, altered trigger or view, extra column and
unexpected trigger. On an isolated copy of a populated 0050 database,
removing `protect_guide_deadline` stopped preflight before 0051. The journal
still ended at 0050 and the new processing counter remained absent.
These checks cover local migrations and local restore.

### Local process memory

The browser script samples resident memory for the local workerd processes
at each stage boundary and every 500 ms. The same processes stay alive
across stages. The samples include emulator overhead, caches and multiple
Workers. They cannot identify a single Worker’s memory use, the true peak
between samples or a hosted limit. Local lint and repository tests ran on the same
machine during part of the rehearsal. These times can vary with local load.
The highest group sample was 746,640 KiB during record review and guide rendering.
Earlier samples reached 1,064,240, 1,102,048 and 1,173,488 KiB.
The cause of the variation and the need for a separate renderer
remain open. In one earlier run Wrangler's local proxy reported a lost connection.
In a later rehearsal Wrangler exited during Ari’s accessibility checks.
Both stopped copies passed recovery checks. The latter preserved five
dictation consents, one clear and one reviewed post with no saved messages.
Two fresh replays passed the complete browser sequence. During verification
of the visit calendar, Wrangler exited again after serving Ari’s Care Plan.
The next Circle request could not connect. The interrupted fixture passed
the restore drill, then all 79 accessibility screens after a separate
local restart. A fresh installation passed the entire browser and restore sequence. The causes of the interruptions are unknown.

| Browser exercise | Samples | Highest group RSS in KiB |
| --- | ---: | ---: |
| Coordination and clinical drills | 179 | 586,048 |
| Records, guide, translation and font rendering | 139 | 746,640 |
| Native PDF ingestion and photo viewing | 15 | 477,040 |
| Operator and patient recovery | 25 | 521,232 |
| Stewardship and archive | 38 | 544,848 |
| Accessibility checks | 100 | 641,792 |

### Local build identities

These are unsigned checksums of the development build used for the
browser rehearsal. They do not identify deployed versions.
The [release tests](../../tests/v2-release.test.ts) reproduced an extra
Durable Object binding that the original generated-config check accepted.
The [verifier](../../scripts/v2/verify-build.mjs) now checks all emitted
fields against the selected target and reviewed plugin defaults. Tests
cover extra schedules, assets, AI and service bindings, public routes,
compatibility changes and an unknown field. A disposable copy of the
development build rejected added room, public hostname, schedule, AI
and unknown config entries. An edit to the copied Ops script changed
its digest and left the Web digest unchanged. The smoke command compares
all four output checksums at startup and shutdown.

For each role,
sort relative paths for emitted JS, CSS and the generated `wrangler.json`
by filename. For each file concatenate its relative path, one NUL byte,
its lowercase SHA-256 hex digest and a newline. Hash the concatenation
with SHA-256. Secret files, source maps and static media are excluded.

| Output | Files | SHA-256 |
| --- | ---: | --- |
| Web | 11 | `d2898c39379818cebf656faa388ca351d40545e7e671eb9655337d17522ed2a1` |
| Workflows | 4 | `454f7176ae7d02bffe9cdf86af6d2328da3e029beb26178b1e674abfe0e7ca57` |
| Ops | 2 | `c2cc1984b0e1a83db80649e2b1655e7ff64a27934c5c5eff4fd24d41d693914c` |
| Browser | 22 | `df9f5757d8e87be42a940c6533419430b9d45806c966c2b49946ae51e3cbb7f5` |

### Repository checks

The four repository shards passed 4,372 tests across 622 files using
`pnpm test --maxWorkers=1 --shard=N/4`.
Two authentication integration tests and one live Gemini
test were skipped in two additional files. The [focused command](../../package.json)
passed 315 tests in 33 suites. In an earlier run, a v1 caregiver dashboard redirect
test exceeded the five-second limit while the four shards, browser
rehearsal and focused tests ran together. Its two-test file passed alone
and again in a complete rerun of the second shard, which passed all
1,184 tests. No timeout or v1 route changed.
Two upgrade tests initially ran current health checks on partial schemas
without the task refresh table. They now check the original deadline
directly at [0045](../../tests/run-settlement.test.ts) and the three
processing clocks at [0051](../../tests/processing-recovery.test.ts),
then apply the remaining migrations before exercising current recovery.
One rehearsal stopped during the archive exercise when Chromium reported
`ERR_NETWORK_IO_SUSPENDED`. Vitest also reported worker and test timeouts.
Read-only checks of the interrupted database passed SQLite integrity,
foreign keys and task history. The rerun kept the original test timeouts.
All four shards and the complete browser and restore rehearsal passed.
After the display controls changed, system sleep interrupted the next
run. Wrangler exited during the invitation drill. A cold copy of its
database had 56 migrations, passed SQLite integrity and had no foreign
key violations. Four tests and three setup hooks timed out. Repeating
the seven affected files with two workers and unchanged timeouts passed
all 89 tests. Comparing the four shards and retries against the preceding
run by project, file and test count accounted for all 620 files, including
the two intentionally skipped files at that point in development.
On a fresh database the browser rehearsal then passed both transport
modes, all 79 accessibility screens and the restore drill.
A [v1 duplicate delivery test](../../tests/documents.binary-ingest.test.ts)
ran across a whole-second boundary. The Worker correctly returned a
1,799-second delay when the test expected exactly 1,800. The test now
holds the clock still while setting up and delivering that job. The
assertion and v1 Worker remain unchanged. All 13 ingestion tests passed.
A [v1 retry test](../../tests/patient-action-retry-limits.test.ts)
assumed the first of eleven concurrent requests always won a quota slot.
The run admitted ten requests and returned 429 when the test reused
an uncommitted key. The updated test asserts that the single rejection
is a 429, then reuses a committed key with changed content and expects
409. This changes only the test. The v1 quota and service are unchanged.
A [trial matcher test](../../tests/trial-matcher.engine.test.ts) expected
the full 300,000 ms request budget. The mock received 299,999 ms after
setup took one millisecond. Pinning the clock for the mock preserves
the exact timeout assertion without changing the Worker. A separate
interruption affected Vitest worker startup and a discovery test.
The deadline table initially pushed the main schema past the size limit.
The [guide tables](../../app/lib/database/v2/guides.ts) now have their own
module. Drizzle found no further schema differences after the split. Vite rejected offline
clinical modules in the build tests.
V1 schema parity matched all 133 tables. The acute-risk gate passed five
tests. All eight suites in the baseline command passed 83 tests after the
additional release inventory test. These counts overlap the repository run.

Lint, type generation and checking, architecture and D1 checks, production
dependency audit, repository hygiene with proposed files included, v1 build
and both route budget checks passed locally. The architecture graph reported
zero unresolved imports. Biome reported 169 nonblocking warnings.
CI configuration was edited locally. No hosted CI run was requested.

The [D1 write check](../../scripts/quality/check-architecture.mjs)
previously missed two calls to `batch()` on untyped JavaScript bindings.
It now rejects those calls, transaction helpers and recognized SQL
transaction controls in scripts. The [guard tests](../../tests/architecture-guard.test.ts)
exercise aliases and computed calls. Dynamic SQL still needs review.
The upload, translation and guide interruption drills now run the same
single-statement admissions as the fixture app. A temporary trigger
backdates only the new event for a random request key. A forced hold
failure left the balance unchanged, no event or run and the original
trigger inventory. An unrelated upload kept its normal deadline.

## Behavior checked

- **Interrupted refresh** — Chromium lost the caregiver form when the
  network dropped during the first socket refresh. Aborting a data
  request reproduced an error page without urgent help. The
  [browser drill](../../scripts/v2/offline-demo.mjs) separates a loaded
  form going offline from a refresh that fails in flight. In the second
  case, the [fallback](../../app/v2/root.tsx) uses the existing check-in
  instructions. At 375 px, English, Chinese and Arabic showed the guidance
  with the expected reading direction. The document contained no case
  name, page marker or sample draft. The checks found no horizontal
  overflow or serious or critical axe findings. A failed reload still
  loses unsaved form contents. Opening a new case requires a connection.
  The local Arabic capture is in `test-results/care-space-offline-ar.png`.
  In a later rehearsal the browser harness stalled before the offline
  check. A local HTTP reproduction served partial response headers to
  the departing page, then a complete refresh to the next page. The old
  wait never settled. Matching events by navigation later timed out
  despite a 200 response in the Worker log. The drill now checks the
  newly loaded document’s Resource Timing entries for a completed,
  nonempty 200 response under the original deadline. In a local
  Chromium reproduction, the earlier document’s complete response
  did not satisfy the wait while the new response was held back.
- **Case access** — verified-recipient invitations, expiration, wrong case,
  pending and confirmed Manage, downgrade, fresh grants, credential expiry,
  withdrawal, closed sockets, private counts, task audiences, concurrent
  claims and lost acknowledgments.
- **Manage assignments** — the page check initially returned stale work
  while the helper still held the same case grant. The
  [review test](../../tests/evidence-publication.test.ts) now rejects the
  old revision even after reassignment of the same document. A dispute
  removes the new revision too. The [retry tests](../../tests/run-settlement.test.ts)
  reject a page assembled before a free retry, evidence correction or
  condition change. The helper receives a refresh to clear the old card.
  Delayed assignment events and later private changes produce no hint.
  A replacement grant receives no notification for the earlier work.
  The [restore check](../../scripts/v2/verify-delegations.mjs) verified
  one review and one retry on the copied fixture. Seven independent
  changes to the revision, target, assignment row, helper receipt, author,
  request digest and confirmation digest each failed verification in
  SQLite. Revocation preserved both historical assignments. Verified
  erasure removed both rows and retained two event references.
  These checks rely on the local event order and stored digests. They
  cannot authenticate an independently rewritten database.
- **Display settings** — the browser rehearsal timed out waiting for
  large text after enabling alerts. With JavaScript paused, the original
  page showed a checked box and a Chinese selection while the document
  remained in English at standard size. Neither change had been saved.
  The language menu and text-size control now wait for their handlers.
  The [regression drill](../../scripts/v2/demo.mjs) paused the Settings
  scripts, verified both disabled controls, resumed loading and changed
  the language from English to Chinese and back. Large text applied and
  remained selected across both reloads.
- **Shared browser sessions** — changing the demo profile originally
  replaced the cookie and left the earlier session valid. The browser
  now submits a marker bound to the session that opened the form.
  Better Auth still verifies the signed cookie independently. On a profile
  change, old case and settings tabs returned to the chooser, an unsaved
  note disappeared and a separate observer received room close code 4001.
  Reusing the retired session returned 401. A second browser retained its
  own access. With the replacement session, stale and missing markers
  returned 412 for both a native form and a case command. Sign-out cleared
  both cookies and invalidated the session in D1. Testing caught a race
  between the cookie change and the sign-out redirect. Both now return
  to the same chooser. The immediate check reaches up to 32 rooms per
  session change. Other rooms recheck on their alarm or the next hint.
- **Pending invitations** — a regression test reproduced two case IDs
  being delivered before acceptance. The inbox now carries only the
  invitation ID, requested scope and expiry for each offer. A reference
  derived from the ID lets the two people compare invitations privately.
  A test accepted the second of two identical roles and checked that the
  first case stayed inaccessible. The browser checked both the page and
  data response, rejected the previous case-specific accept path and
  exercised withdrawal, a stale accept, decline and a fresh invitation.
  Both sides passed axe and overflow checks at 375 px and 200% text in
  English, Chinese and dark Arabic RTL. Simulating a failure at the final
  expiry update left the invitation open with no decision or audit event.
  The [restore drill](../../scripts/v2/invitation-drill.mjs) checked
  the actor, original deadline, absence of a grant and request digest
  for each closure. Twelve pairs of competing decisions on local D1 each
  left one receipt, and replay returned that same outcome. After removal
  the original invitation could no longer be used. A separate check with
  a read-only SQLite copy rejected simulated changes to the actor, digest,
  original deadline, acceptance, grant and current expiry. That check
  substituted query results in memory after a standalone proxy stalled.
  The normal restore ran through local D1 and R2.
- **Inactive clinical memberships** — [access tests](../../tests/case-access.test.ts)
  demonstrated a second invitation bypassing removal when a clinician
  had accepted without approval. [Migration 0058](../../drizzle/v2/0058_invitation_membership.sql)
  rejects a second invitation to any current member. It also blocks
  changing an inactive clinical role to View. Removing a member expires
  pending offers for their current address in that case. The upgrade kept
  accepted grants and unrelated invitations, closing older overlapping
  offers even when the patient had already removed the clinician. For a
  staff removal and invitation recorded in the same second before upgrade,
  the patient must issue another invitation. The original audit remains.
  Tests covered all three roles, an address change, an independent case,
  retry after a lost response and fresh consent after removal.
  Chromium retried Nora's acceptance before credential approval. Both
  responses went to the pending inbox, the case returned 404 and Mei
  saw the inactive role and an explanation when a second invitation failed.
  After removal the same form returned to the unavailable inbox. The
  375 px capture is in `test-results/care-space-inactive-membership.png`.
  The restore check reconstructs invitation and acceptance receipts,
  confirmation, downgrade and explicit removal. It rejected changed actors,
  scopes, approval times, digests and reactivated grants, while allowing an
  archive to close an already expired invitation. It caught a synthetic
  expiry drill that backdated acceptance alone. The drill now shifts
  both receipts and the invitation timeline on the disposable copy.
  The populated 0057 upgrade verified 17 invitations and 15 acceptances.
  The fresh run verified 18 invitations and 16 acceptances, including
  the inactive membership. Each also had one decline and one withdrawal.
- **Shared work** — an earlier hidden task did not consume a slot in a
  25-item page. The tests covered a two-case helper, competing claims,
  returning and completing the same task concurrently, a lost acknowledgment
  and an attempted claim after completion and revocation. A stale revision
  failed without an extra receipt. A new grant could not retrieve an old
  task. In Chromium, Sam returned and reclaimed the same ride, marked it
  done and saw it leave the inbox. Mei saw who completed the ride. A
  separate read-only check of a cold D1 copy after archive and reversal
  found one inspection, one task return at revision two and one completion
  at revision four. The final revision had no active assignee. The
  physician inbox removed withdrawn, completed and expired assignments. A delegated review or free retry disappeared when consumed.
- **Task eligibility** — [migration 0053](../../drizzle/v2/0053_task_eligibility.sql)
  separates the original audience from verified readers and eligible
  helpers. [Tests](../../tests/task-eligibility.test.ts) rejected a hidden
  physician recipient, released unfinished work when a helper lost
  verification and allowed another helper to accept before scheduled
  navigator expiry repair. An unrelated helper received no hint.
  A pending task refresh survived a failed delivery. A late receipt
  could not discard the next change, and erasure removed pending hints.
  The [local D1 drill](../../scripts/v2/task-drill.mjs) tested two ordered
  cases and ten races between completion and loss of verification. On
  the upgraded copy, one completion stood and another helper could take
  the eleven remaining tasks. Each task ended with one completion.
  In the [browser drill](../../scripts/v2/helper-demo.mjs), Kai accepted
  a request shared with Lin. After Mei removed Kai, Lin saw the task open
  without navigating away. He accepted and finished it. Mei reselected a
  reader without losing an unsent draft. Lin received none of that text.
  The 375 px capture is in `test-results/care-space-task-readers.png`.
- **Task receipts** — [migration 0054](../../drizzle/v2/0054_task_receipts.sql)
  preserves the original grant selection and records automatic releases
  in the same write as the change of owner. The previous restore check
  accepted a modified request and a return missing both of its receipts.
  The [history verifier](../../scripts/v2/verify-task-history.mjs) now
  checks the submitted text and grants, each change of ownership and the
  final assignment. Tasks created with a visit still use the reviewed
  summary and all its proposed tasks for the digest.
  A forced receipt failure rolled back both removal and release. Tests
  rejected changes to the text, original selection, previous assignee,
  credential subject and completion. They covered a claim before scheduled
  expiry repair, withdrawal, renewal, downgrade and loss of verification.
  Erasure removed the task, its grants list and its release receipts.
  The upgrade from 0053 reported three historical releases on five tasks.
  It could verify the ownership changes without assigning a cause.
  A reversed selection in an upgrade test showed that the original grant
  rows could differ from click order. The recovery procedure describes
  the [limits on checking older requests](../operations/care-space-local.md).
  A separate SQLite replay tried shuffled grants. It recovered the
  six-reader legacy digest, stopped on the ambiguous seven-reader legacy
  request and verified all twelve readers of a new request.
  On a disposable D1 copy, [27 assigned navigator tasks](../../scripts/v2/credential-race.mjs)
  each had one release linked to the expired approval. The repair batch
  closed 25 grants. Renewal raced repair for the last two. After those
  and the other task drills, 56 tasks matched 56 claims, 14 completions,
  one return, 38 recorded releases and three earlier releases.
  On the fresh installation all three releases in the browser exercise
  had receipts. After the same drills, all 41 releases were accounted for.
  The restore command refused a second check while the local Workers
  were serving the demo. Once they stopped, the upgraded and fresh copies
  both passed the cold erasure check. No task origins, audience rows,
  refreshes or releases survived for the erased case.
- **System inspection** — the fixture Inspector saw aggregate counts
  through a guarded audit insert. A failed insert, unverified user, expired
  or mismatched session and revoked permission all prevented disclosure.
  A private check-in changed none of the totals. Chromium verified that the
  reviewer and patient could not open system health, and Inspector could
  neither read Mei's case nor revoke a credential. The browser exercised
  the populated page at 375 px and 200% text.
- **Operator recovery** — the [isolated guide drill](../../scripts/v2/operator-demo.mjs)
  used four browser profiles at 375 px. An interrupted guide had already
  returned Ari's simulated credit. Inspector and Ari could not open the
  recovery queue or retry there. Operator could not inspect system health,
  browse Ari's case or download the PDF. The queue exposed a request
  number and expiry. Withdrawing the first request prevented submission
  from an open form. Lin’s separately assigned retry remained available.
  Operator used a fresh request to start one free retry. Lin’s button
  disappeared without navigation or a manual refresh. The result stayed
  private to Ari. Both Lin and Operator received 404 for the PDF.
  Replaying the same operator
  submission returned a content-free receipt. One PDF remained and Ari's
  simulated balance was unchanged. The mobile capture is in
  `test-results/care-space-recovery.png`. An additional keyboard check
  opened the empty queue at 375 px and 200% text in English, Chinese
  and dark Arabic RTL with no horizontal overflow or serious or critical
  axe findings. A direct case request returned 404. Revalidation returned
  the same inbox redirect for an unrelated case and an unknown case.
  The recovery data response was marked private and non-cacheable.
- **Manage confirmation during connection** — one operator rehearsal
  timed out waiting for Lin to return to Inbox. The log showed Ari's
  confirmation completing before Lin's WebSocket opened. A read-only
  check of the interrupted fixture verified its schema, foreign keys,
  14 invitation receipts, 12 acceptances and Lin's confirmed grant.
  The operator and record drills now wait for the View connection's
  first refresh before testing whether confirmation closes it.
  Both passed on the next fresh run with unchanged timeouts.
- **Authorization and audit** — this fixture grants 15 minutes for one
  operator to start a retry of one interrupted paid guide. Expiry,
  session mismatch, changed identity, loss of the role, source withdrawal,
  archive followed by reversal and a patient starting first all prevented
  use of a stale request. A failed final write rolled back the reservation
  and receipt. Replay no longer starts a Workflow and erasure blocks
  replay. The erase drill removed the guide while keeping the authorization
  history. Altered attribution and late acceptance failed verification.
  The upgrade had no operator requests. The new restore verified two
  requests, one cancellation and one free retry. This role has no general
  authority to recover accounts, alter evidence or access clinical content.
- **Concurrent recovery** — on two disposable copies, a separate local
  D1 exercise raced Operator against a patient cancelling or retrying
  directly. The operator won all 16 initial pairs. A second pass delayed
  half the operator calls by 15 ms. Eight retries went to Operator, four
  were cancelled and four went to the patient. Each pair had one winner.
  A second operator could neither list nor use the requests. Every wallet
  kept its single credit and the audit and foreign keys reconciled.
  A separate copy exhausted the three-per-hour allowance with a mix of
  patient and operator retries. Neither could start a fourth. Moving the
  oldest receipt outside the hour allowed exactly one new start.
- **Patient and helper** — two independent browser sessions, WebSocket and
  HTTP fallback, recovery from a missed hint without page navigation,
  a keyboard check-in, double tap and lost response, one
  assignment, revocation, reassignment needed, offline urgent help and a
  support request that leaves the caregiver’s pulse private. Circle threads
  preserve authorship and the original grant audience. A delegated review
  cannot read the other documents or outlive its revision. Replacing the
  grant during an upload stops publication.
- **Circle readers** — [migration 0055](../../drizzle/v2/0055_circle_readers.sql)
  keeps the initial selection and records the patient’s decision to stop
  sharing with one grant. A stop covers the full discussion. Before this
  change, the ordinary form allowed unverified readers and the server
  accepted a reply addressed to an unverified member. The
  [tests](../../tests/circle-access.test.ts) now exercise unverified
  readers, stale submissions, new grants, delayed hints
  and a page assembled just before a withdrawal. A failed refresh write
  rolled back the stop. Erasure removed the decision and pending hint.
  The [restore check](../../scripts/v2/verify-circle.mjs) rejects a
  substituted actor or a later reply that includes the stopped grant.
  The [D1 drill](../../scripts/v2/circle-drill.mjs) ran both orders and
  eight concurrent attempts to reply and stop sharing. On the upgraded
  copy one reply committed first and nine stale replies failed. The stopped
  reader saw no posts or replies after each decision. Removing that
  reader separately from a visit summary, question and reviewed draft
  kept the independently accepted ride intact. The expanded drill verified
  57 tasks, 57 claims, 14 completions, one return and 41 releases.
  The initial cold check for residual rows exceeded local D1's compound
  query limit. Separate task and Circle queries both passed.
  In Chromium, an exact label lookup timed out after typing into the
  wrapped textarea. An isolated page reproduced the mismatch. The
  accessible textbox still had the original value. A read-only check
  of the interrupted copy found one stop, no copy of the unsent update
  and no SQLite integrity or foreign key errors.
  The [repeat walkthrough](../../scripts/v2/helper-demo.mjs) used the
  accessible textbox. At 375 px Lin’s reply stayed in the form and
  sending was disabled until he reviewed the revised names. A previous
  success message cleared on editing. Kai lost the entire discussion
  live and could not retrieve it on reload. Mei retained both unsent
  drafts on removing Kai from the case. See the local synthetic captures
  `test-results/care-space-discussion-readers.png` and
  `test-results/care-space-task-readers.png`.
  A separate check used the still-active discussion on the earlier
  synthetic copy. At 375 px and 200% text in English, Chinese and dark
  Arabic RTL, Enter opened reader management and Tab focused the named
  stop button. All three passed axe and page overflow checks. See
  `test-results/care-space-discussion-ar.png`.
- **Interrupted check-ins** — the [browser exercise](../../scripts/v2/check-in-demo.mjs)
  dropped the response to a committed private check-in and the first receipt
  lookup. Reloading recovered the original entry with a single write. The
  only storage change was one random key under a session-specific digest.
  The marker disappeared after confirmation. Lin received an empty 404 even
  with the correct key. The patient response contained only the entry ID and
  a sharing flag, with caching disabled. In HTTP mode the initial submission
  never reached the server. A read found no receipt. Explicit retry reused
  the exact key and content. A screenshot of the uncertain state and urgent
  guidance at 375 px is in `test-results/care-space-uncertain.png`.
  [Coverage tests](../../tests/care-loop.test.ts) changed each approval in
  a two-nurse submission, checked for no partial entry or delivery and
  reconciled the original receipt after removal. The same tests rejected
  missing safety receipts, incorrect urgency, altered audience, a lost
  notification intent and incomplete or inconsistent handoff history.
  One browser run timed out waiting for the shared receipt after a
  successful write. The cause is unconfirmed. The [interruption drill](../../scripts/v2/check-in-demo.mjs)
  now keeps the network interception installed until the lookup returns,
  compares the lookup key and committed ID and checks for a single write.
  These checks passed on a fresh fixture.
  The two-nurse browser submission lost its response. A receipt lookup
  confirmed the original assignment, which still required human review.
  The recovered fixture contained four private receipts and three shared
  receipts. On the [disposable D1 copy](../../scripts/v2/backup-race.mjs),
  four ordered submissions covered both outcomes for primary and backup
  renewal. Two committed with the exact reviewed credentials and two
  returned conflicts. In 12 additional concurrent attempts, renewal
  won every race. Each submission failed with a conflict and no receipt.
  This exercises local scheduling only.
- **Dictated symptom log** — Today and visit recall use the same
  [on-device controls](../../app/hooks/use-dictation.ts). The check-in
  has its own purpose on the permission receipt. The
  [focused tests](../../tests/care-drafts.test.ts) exercised an insecure
  browser context, a missing local language pack, an engine that ignores
  device-only mode and Arabic locale selection. No recognizer was started
  by the availability check. A visit permission, a different patient,
  missing review and an intervening archive each prevented a dictated
  check-in. A private entry triggered the existing urgency rule without
  creating an assignment or a companion message.
  The [browser drill](../../scripts/v2/check-in-demo.mjs) lost a consent
  response, denied recognition, manually corrected a delayed result and
  delivered an urgent phrase with an incorrect number. Before the
  explicit save, the only action requests were four consent writes with
  no transcript. A previous audience selection cleared on transcription.
  Editing the text, changing urgency, selecting Nora and then adding Kai
  each cleared confirmation. The final text went through the usual
  lost-response and receipt lookup drill before the two-nurse handoff.
  The local 375 px capture is `test-results/care-space-voice-check-in.png`.
  Two additional checks used Chinese and dark Arabic RTL at 375 px
  and 200% text. The device double received `zh-CN` and `ar-SA` as
  requested. Each transcript preserved the mixed-script number and unit
  and defaulted to private. Save was disabled until confirmation. Reload
  discarded the draft and the only request to the actions endpoint was
  for permission. No serious or critical axe issues or horizontal page
  overflow were detected in these two additional checks.
  Both languages passed with and without an assigned nurse. The local
  captures in `test-results/care-space-voice-zh.png` and
  `test-results/care-space-voice-ar.png` use a taller viewport after
  the 375 × 900 checks to show the entire panel.
  Speech was simulated. This checks the application’s handling of browser
  signals and does not certify a device’s recognition or privacy behavior.
  A typed submission remains available independently of dictation.
  The [restore check](../../scripts/v2/verify-companion.mjs) rebuilds
  the submission from the saved words and original assignments. It checks
  reviewed entries against the patient’s consent and request digest.
  It accepts the earlier typed format without credentials. For older
  team records without the original assignment it cannot reconstruct
  the full request. Tests rejected a changed body, permission or digest.
  In the [D1 exercise](../../scripts/v2/backup-race.mjs), two tabs
  submitted different wording and audiences against the same permission.
  The first run on a restored copy included two ordered outcomes and
  eight races. Six private and four shared corrections succeeded.
  Each losing request returned 409, the winning key replayed the same
  receipt and the primary nurse saw only the four shared entries. The
  alternate nurse saw none. The next run yielded five private and five
  shared entries. The test permits either command to win.
- **Caregiver Pulse** — Lin selected sleep on Today, saw urgent help
  while offline and saved a private check-in. He opened his own history
  and followed the link to an empty support form. Mei received only the
  separate request. Tests for fatigue, sleep and distress found no patient
  refresh or change to the patient response. A downgrade to View removed
  the private history from the response and blocked a new check-in.
- **Helper requests** — the [privacy tests](../../tests/helper-support.test.ts)
  compared the complete response before and after sending for the patient
  and a helper outside the audience. Neither changed or received a live
  hint. The tests rejected stale, duplicate, self and cross-case recipients.
  A fresh invitation or renewed opt-in did not restore incoming messages.
  The [restore drill](../../scripts/v2/helper-drill.mjs) detected altered
  consent, missing recipients, edited text and a different author. The
  held case retained the records until simulated clearance. The upgrade
  from `0041_escalation_history` added no opt-ins or messages. On the
  disposable copy, two ordered sends and eight concurrent attempts during
  withdrawal gave five complete sends and five conflicts. Retrying a
  committed send returned the same receipt.
  The [browser exercise](../../scripts/v2/helper-demo.mjs) used Lin, Kai
  and Mei in separate sessions. Changing the text cleared Lin’s review.
  Kai received the new request without the private Pulse or the separate
  message to Mei. Mei’s reloaded page contained neither the Pulse nor the
  helper request. Withdrawal disabled a pending second send and opting in
  again left the first message hidden. Chromium checked keyboard selection
  at 375 px and 200% text in English, Chinese and dark Arabic RTL.
  Local captures are in `test-results/care-space-helper-support.png`
  and `test-results/care-space-helper-support-ar.png`. The cold copy
  retained three availability decisions and one request with one recipient
  after archive reversal. The helper race drill passed again on the copy.
  [Access tests](../../tests/helper-support.test.ts) reproduced a page
  prepared before withdrawal returning the message after opt-out.
  The final page check now tests each volunteer choice and request ID
  against the current grant. A new opt-in did not authorize the old
  request. A second selected recipient kept access. The local D1 drill
  also held a prepared page across withdrawal and rejected the old view.
- **Dose history** — the [browser exercise](../../scripts/v2/dose-demo.mjs)
  rejected a skipped minute in Los Angeles. Mei selected the later offset
  for a repeated minute and saved a scheduled report. On a separate report,
  changing amount, unit or as-needed status cleared the duplicate review.
  A dropped response after commit caused a retry with identical content
  and request key. In a Taipei browser, correcting the amount retained
  the original Los Angeles time, offset and zone. Today linked to the
  correction. Lin's HTML and Care Plan data contained no medication name.
  See `test-results/care-space-dose.png` for the 375 px review.
- **Dose recovery** — the restored case had three reports including one
  correction and two reviews. On a disposable D1 copy, six pairs of
  submissions with the same review each produced one winner and one
  conflict. An exact retry found its receipt after correction. A separate
  test showed a relabeled event could escape the initial restore query.
  The verifier now checks both the event and the plan entry. Tests reject
  that change, an altered quantity and a missing correction link. Older
  reports without a review list cannot prove which entries were reviewed.
- **Ongoing care** — competing dose reports, units, correction history,
  time zones, rescheduling, private visit preparation, archive during an
  in-flight send, explicit restoration and no automatic grant revival. Dated
  treatment history stays independent of comfort preferences. Archive reads
  filter to the patient's explicitly designated text keepsakes. Before
  archive, Lin saw only the keepsake Mei selected for him. Sam could not
  see it. Stopping the share removed it from Lin’s open Care Plan.
- **Keepsake readers** — a reader with an unverified address previously
  disappeared from the patient's controls. The [reader control](../../app/v2/keepsakes.tsx)
  now separates paused readers from current readers and retains the stop
  action. [Tests](../../tests/stewardship.test.ts) verified that stopping
  during the pause prevented access after verification. A page loaded
  before the stop failed the final check even after sharing the same entry
  again. Delayed share notifications also require that exact live copy.
  A separate component check rendered the paused state with the built
  styles in Chromium at 375 px and 200% text in English, Chinese and
  dark Arabic RTL. Tab reached the stop button with no horizontal overflow
  or serious or critical axe findings. Local captures are in
  `test-results/care-space-paused-keepsake-{en,zh,ar}.png`.
  The [restore check](../../scripts/v2/verify-circle.mjs) matched one
  designated entry, one share and one stop on the earlier fixture after
  archive reversal. It rejected a changed author, text, grant, receipt,
  duplicate stop reference, extra payload field and missing share in
  isolated tests. Chromium lost the first stop response and retried the
  same command and request key. On a fresh local D1 copy, two concurrent
  stops returned one decision. An old page stayed blocked after renewed
  sharing, a second reader retained access and replaying the stop did not
  cancel the replacement. The restore check ran again after simulated
  erasure on the disposable copy.
- **Current preferences** — the first [correction tests](../../tests/care-preferences.test.ts)
  exposed that contacts bypassed the revision link used by goals and
  advance wishes. [Migration 0050](../../drizzle/v2/0050_care_preferences.sql)
  preserves the previous history writer's session and keepsake checks
  and stores that link. In the [D1 drill](../../scripts/v2/preferences-drill.mjs),
  each of six competing corrections left one active number. A retry
  returned the original receipt. Retiring the winning revision left
  no current contact. Recovery rejected changes to a revision link,
  number, event type and removal record. Tests also rejected a foreign
  case, a mismatched entry type and an unauthorized editor.
  On three open screens, another tab changed the patient's goal, wishes
  and contact. Each screen showed the updated priorities and just one
  call link. The outdated editors retained the unsaved text and blocked
  saving it over the new revision. Chromium checked English, Chinese
  and Arabic at 375 px and 200% text on a separate synthetic fixture.
  A separator initially wrapped onto its own line at that size. The
  contact now displays the name above the number within one link.
  Follow-up captures are in `test-results/care-space-priorities-{en,zh,ar}.png`.
- **Comfort Mode** — the [two-tab rehearsal](../../scripts/v2/comfort-demo.mjs)
  kept an unsent check-in intact through both display changes. Mei
  followed the shortcuts to the help request and check-in. One rehearsal
  failed when Today received the new contact before Plan finished
  refreshing. Holding Plan's response reproduced the old call link on
  the still-current row in that tab. The test now waits for Plan to
  mark it as a previous version, checks that it has no call link, and
  checks the exact current number on both tabs. Until the response
  arrives the previous display can still be visible. After removal,
  the history retained the number without a call link. Urgent guidance
  appeared offline. The fresh restore included nine preference entries,
  one correction and one removal. The upgrade preserved three older
  entries. The screenshot is in `test-results/care-space-comfort.png`.
- **Visit calendar** — Mei used the keyboard to open a visit in History
  and rescheduled it into another month. The original stayed in History
  as replaced. The calendar and Today linked to the new entry, which
  received a separately requested simulated reminder. The [calendar
  tests](../../tests/visit-calendar.test.tsx) distinguish two occurrences
  of the same clock minute, assign dates using the saved zone and check
  the transition from next to past. A simulated clock crossed two
  maximum browser timer intervals. Rescheduling and leaving the page
  cancelled obsolete timers. In a [live local browser check](../../scripts/v2/visit-calendar-demo.mjs),
  Ari's open Today tab moved to the following appointment and displayed
  its 48-hour notice six seconds later. An unsent check-in stayed in
  place and the page did not reload.
  At 375 px and 200% text the first English
  month selector clipped the year even though the page fit. With short
  month names and smaller horizontal padding, all three saved months
  fit in English, Chinese and Arabic. The separate Chromium run used a
  device in Kathmandu, checked each link's target and minimum 48 px
  height and found no serious or critical axe findings. Local captures
  are in `test-results/care-space-calendar-{en,zh,ar}.png`.
- **Visit questions** — [migration 0049](../../drizzle/v2/0049_visit_questions.sql)
  preserved the existing open question on upgrade. [Tests](../../tests/visit-questions.test.ts)
  checked that only one competing status change wins. Changed or stale
  text, an incomplete review, another case's question, a helper as
  sender, urgent text and a revoked final recipient could not publish.
  Simultaneous retries returned one post. Neither an excluded member
  nor a later grant for the same helper received the copy. Only the
  patient could see the source link and private status changes.
  On a separate local fixture, Mei selected Lin and confirmed a mixed
  script question on three open screens. Revoking Lin removed the
  sharing controls in English, Chinese and Arabic. His next case request
  returned 404. Each screen passed the automated checks before and after
  revocation at 375 px and 200% text. The captures are in
  `test-results/care-space-question-{en,zh,ar}.png`.
  [Recovery](../../scripts/v2/verify-questions.mjs) rejected six changes
  to copies, recipients, revision links and receipt types. Verified
  erasure removed the source links. The fresh browser rehearsal saved
  one question, posted one reviewed copy and marked the question as
  asked before adding it back. Lin still had exactly one copy after
  reloading. The restored database contained the original question, two
  revisions and one copy. The [D1 drill](../../scripts/v2/visit-drill.mjs)
  exercised both write orders and eight concurrent attempts on each of
  the upgraded and fresh restore copies. Both allowed nine posts and
  blocked one. Once a question had been marked as asked, a new
  request using the earlier revision failed. A retry of an accepted
  request returned its original receipt.
- **Private visit changes** — the [visit tests](../../tests/visit-calendar.test.tsx)
  included a response to an older check-in, then rescheduled the earlier
  appointment past that response. Only the later reply remained. English,
  Chinese and Arabic links pointed to the original check-in. Same-name
  dose reports retained their different amounts, units and schedule
  labels. The corrected report replaced its predecessor. Treatment details
  included the reported intent, regimen, cycle and palliative support.
  In the [browser drill](../../scripts/v2/visit-calendar-demo.mjs), two
  links from Kai had different check-in descriptions. Keyboard activation
  focused the corresponding check-in and the reply times matched after
  removal of both nurses. On a copy of the fixture after archive reversal
  the same checks passed. The captures from that copy are
  `test-results/care-space-visit-preparation.png` and
  `test-results/care-space-visit-preparation-ar.png`.
- **Visit preparation and follow-up** — Mei followed a private preview link
  to the current reviewed decision in Records. After a past appointment she
  drafted a summary for Kai and a separate task for Lin. Editing cleared
  confirmation. Neither saw the other's item, the private visit title, a
  check-in or discarded text. Mei reopened the exact summary in Circle.
  The mobile review is in `test-results/care-space-visit.png`. Tests rejected
  a future or superseded visit and a stale grant on a later task. The
  failed write left no summary, tasks or receipt. The restore drill checked
  one summary and one task against their original request digest.
  An additional disposable D1 copy received two concurrent submissions
  of the same 12 mixed-script tasks. Each coordinator could read only six,
  the summary recipient saw no tasks and revocation ended access. The
  restored data still passed the digest and foreign key checks. A second
  submission with the revoked helper on task 12 left all earlier counts
  unchanged. This drill now runs on each isolated restore copy.
- **Visit recovery failures** — the verifier rejected eight disposable
  copies with changes to task or summary text, either audience, task order,
  task count, a task digest or the parent event type. A separate regression
  changed a summary's event type when there were no tasks. The first
  verifier skipped that summary. It now checks both the stored visit link
  and the event type. This check detects inconsistent records. It does
  not authenticate a database against coordinated changes to all copies.
- **Stewardship** — a separate registrar reviewed a synthetic authority
  reference after Mei's nomination. Lin could add a visit time, with his
  identity recorded. He retained that scope until approval of Kai's transfer.
  Invalid references, cancelled nominations, stale predecessors, expired
  terms and wrong sessions failed. Changing verified identity now expires
  the prior term permanently. No general proxy powers or messaging rights
  follow from this exercise.
- **Delivery** — a patient must opt in and request a reminder for a specific
  visit. Tests cover rescheduling, late booking, cancellation, address and
  consent changes, duplicate delivery, and archive followed by reversal.
  The queue consumer relays the receipt to the patient's room. Local queue
  doubles checked the final-attempt alert and independent scheduled repair
  when room delivery fails. These checks used no external transport.
- **Credential decisions** — the reviewer inbox now lists pending
  applications and active approvals, with the requested scope, application
  reference and expiry when applicable. It contains no case details.
  The [browser exercise](../../scripts/v2/credential-demo.mjs) declined
  Nora’s first request, reapplied and replayed the original decline. Both
  an altered retry and an approval from the old form failed. The new
  request stayed pending until the reviewer selected it. The screenshot
  is in `test-results/care-space-credentials.png` at 375 px. A test also
  rejected an outdated withdrawal after reapproval. On the disposable
  D1 copy two reviewers competed over each of eight applications.
  The recorded reviewer and decision matched the single winner each time.
  A late retry returned its original receipt during the next application.
  Removing reviewer permissions blocked replay. These accounts and decisions
  are synthetic and supply no evidence of professional standing.
- **Professional access** — [room tests](../../tests/care-case-room.test.ts)
  bound each staff connection to the credential that opened it. A renewed
  nurse, navigator or physician must reopen the case. Losing verification
  closes assignments and pending staff invitations. A withdrawn or lapsed
  grant stays closed after reapproval. A later invitation and separate family
  access remain independent. A failed room intent rolled back the withdrawal.
  A corrupted decision failed the restore check. Replaying the migration
  over a previously reactivated grant preserved a later invitation.
  For older records with a withdrawal and acceptance in the same second,
  this migration requires a fresh invitation because ordering is ambiguous.
  In the [browser drill](../../scripts/v2/credential-demo.mjs), Sam applied
  for renewal in another tab. Approval closed the original room with code
  4003 and the access probe returned 204. Withdrawal closed the second room,
  removed Sam from Mei’s Circle and changed the probe to 404. A later approval
  kept that response at 404. The applicant screen was captured at 375 px
  in `test-results/care-space-standing.png`.
  The [local D1 exercise](../../scripts/v2/credential-race.mjs) expired one
  navigator's standing across 27 cases. The access view immediately returned
  zero cases, scheduled repair closed 25 grants and simultaneous renewal
  and repair closed the final two. Each case had one pending room refresh.
- **Stopping one physician share** — [migration 0052](../../drizzle/v2/0052_source_privacy.sql)
  binds the recipient’s approval and prior assignment to each new share.
  [Privacy tests](../../tests/source-privacy.test.ts) interrupted a download,
  a page read and report preparation. All three withheld the result. A late
  reply failed and the inbox kept the other assignment. The patient kept
  the accepted record, snapshot and published reply. A delayed stop could
  not cancel a replacement share. The [trial test](../../tests/v2-trial-review.test.ts)
  denied the prior review even after fresh inspection and attestation.
  The [restore verifier](../../scripts/v2/verify-source-shares.mjs) accepted
  an older receipt from 0051 and rejected a changed stop receipt in the
  test database. On a disposable D1 copy, two concurrent stops produced
  one success and one conflict. Two replacement attempts also produced
  one success. Another source kept the selected treatment visible.
  The first [browser run](../../scripts/v2/records-demo.mjs) cleared
  Uma’s screen but left the initial brief inside an inline script. The
  [signed-in view](../../app/v2/session-view.tsx) now clears consumed
  React Router data scripts after hydration. In the repeat run, the
  original goal was absent from the live document after Mei stopped
  sharing. Mei retained Uma’s reply. A new share began with
  an empty goal and unchecked treatment history. Uma’s inbox required
  a fresh inspection. The 375 px confirmation is captured locally in
  `test-results/care-space-source-privacy.png`. These checks cover the
  active page and future requests. They cannot recall data already
  downloaded or copied by the recipient.
- **Patient copy of physician replies** — Records previously returned a
  single reply selected by assignment order. In the [privacy test](../../tests/source-privacy.test.ts)
  the second physician replied first, the first physician replied next
  and retrying the second physician's submission created no duplicate.
  The patient saw both replies ordered by submission, including after a
  stop and a revocation. Each physician saw only their own reply. A helper
  assigned the same report saw no reply text, author or count.
  A correction with the same words moved both replies into the original
  decision’s history. Withdrawal preserved that history. A [rendering
  test](../../tests/record-timeline.test.tsx) also simulated a correction
  arriving between reads. The [patient view](../../app/v2/review-history.tsx)
  now checks that the latest decision and the document agree before
  labeling a reply current. The display uses the account’s current name
  and the original event time. The event keeps the author’s account ID.
  On a [cold trial copy](../../scripts/v2/trial-drill.mjs), two different
  replies matched the author, original decision and attestation before
  revocation and through separate withdrawals. The renewed grant had
  neither reply nor prior inspection. The reply text was absent from
  snapshots, report inputs and the sample discussion document.
  In the [two-tab exercise](../../scripts/v2/record-timeline-demo.mjs)
  Mei changed just the report date from 29 to 30 November. Uma’s
  assignment disappeared. Mei opened the earlier reply by keyboard.
  Sharing the correction required another inspection and left the old
  reply out of Uma’s page. A read-only copy passed integrity, foreign key
  and source receipt checks. It showed one reply for revision five,
  one active assignment and zero replies for revision six. The excerpt
  and the 8 November row date were identical in both versions.
  The [browser drill](../../scripts/v2/physician-replies-demo.mjs) also
  exercised two successive shares with Uma. Her new assignment contained
  no old reply. Mei saw both submissions, newest first, before and after
  withdrawal. At 375 px with doubled text the date broke across lines
  and the first Arabic capture missed the heading. The updated view keeps
  the date together, with room for the time to wrap onto its own line.
  The capture now measures the panel before taking each screenshot.
  English at 100% and Chinese and Arabic at 200% passed the date,
  overflow and axe checks. All three captures were visually inspected in
  `test-results/care-space-replies-{en,zh,ar}.png`.
- **Restored physician reviews** — the source audit used to stop at
  assignment, treatment selection and withdrawal receipts. Ten damaged
  histories passed that check. The [updated verifier](../../scripts/v2/verify-source-shares.mjs)
  rejected altered or missing replies, incorrect actor, bytes, date or
  inspection pointer, reordered events and receipts added after a stop or
  correction. It accepted a repeated inspection after a valid reply and
  preserved the original review after correction. It uses event insertion
  order within the case. Credential and grant timestamps only distinguish
  changes in different seconds. The audit cannot prove a person read the
  downloaded bytes.
  A separate cold copy had three assignments, two selected entries, one
  inspection and one reply. Changing the reply, the inspection digest
  or the reviewer independently left SQLite integrity and foreign keys
  intact. The source audit rejected each change and accepted the clean
  history after each test.
- **Selected treatment history** — a patient can select up to 12 dated
  treatment entries for a specific physician and report in the fixture.
  A [test](../../tests/evidence-publication.test.ts) shared two entries
  saved out of order. The physician saw the treatment dates in descending
  order. Another assigned physician saw neither entry. Later notes stayed
  private, and correction or a changed credential removed the selection.
  Including another case’s entry, a private goal, a missing ID or a
  duplicate rejected the whole brief. The [restore check](../../scripts/v2/verify-source-shares.mjs)
  rejected altered treatment text and a missing selection.
  In the browser, changing the history selection cleared the patient's
  confirmation. Mei saw Uma named beside only the shared entry. Uma's
  Care Plan displayed the selected regimen, cycle and support status.
  A second note was absent from the physician's page. Withdrawing the
  excerpt removed the history. The 375 px screenshot is saved locally as
  `test-results/care-space-treatment.png`.
  The [cold copy drill](../../scripts/v2/trial-drill.mjs) shared one history
  entry with two reports. The physician saw one entry. Report inputs and the
  trial discussion excluded that history. A new grant initially showed no
  entries. After fresh sharing, withdrawing one report retained the entry
  until withdrawal of the other. The first restore attempt used a future
  revision for withdrawal and received a conflict. Repeating the restore
  with the current source revision passed on the same fixture.
- **Nurse alert recovery** — [migration 0048](../../drizzle/v2/0048_delivery_recovery.sql)
  records each delivery claim. The [tests](../../tests/notice-delivery.test.ts)
  exercised loss before acceptance and failure to record a successful
  send. An expired attempt could neither accept nor suppress the retry.
  Address changes, opt-out, revocation, acknowledgment and archive each
  suppressed an unaccepted notice. Archive preserved a prior acceptance.
  After four expired claims the health count rose while the assignment
  stayed open. An unknown outcome without authoritative evidence
  remained in flight. Verified erasure removed attempts and receipts.
  The [restore check](../../scripts/v2/verify-delivery.mjs) rejected
  changed times, target revisions, receipt IDs and attempt links.
  The upgrade from `0047_erasure_receipts` preserved one local acceptance
  without inventing an attempt ID. The new browser fixture restored two
  intents with one attempt and its acceptance. The [D1 drill](../../scripts/v2/delivery-drill.mjs)
  raced eight claims for one assignment and four acceptances for another.
  Opt-out blocked a third. Two receipts survived and all three assignments
  still needed human acknowledgment. In a separate local D1 run,
  three alerts were left in flight for 61 seconds. A direct call to
  the Ops scheduled handler recovered the interrupted local attempt,
  reconciled one earlier acceptance and flagged the unknown transport.
  Three queue replays left four attempts, two receipts, one unresolved
  send and three open assignments. Workflow and room bindings were
  simulated. This exercised the handlers locally. Hosted scheduling and
  external delivery remain untested.
  The Inspector's health page showed the retry count after the audited
  inspection. At 375 px with 200% text, English, Chinese and dark Arabic
  RTL checks found no horizontal overflow or serious or critical axe
  findings. The aggregate results omitted the fixture names and address
  domain. These three checks were separate from the 79-screen run.
- **Clinical drills** — temporary reviewer approval, patient-authorized
  handoff from Nora to Kai, delayed acceptance, withdrawal before acceptance,
  overdue work, manual acknowledgment and a separate reply. Uma inspected
  an assigned original and reviewed a specific revision. The patient entered
  six optional brief fields and confirmed the named recipient. Changing the
  goal cleared that confirmation. Uma saw the reviewed brief and excerpt on
  Today. Correction withdrew the prior brief and a new assignment inherited
  none of it. Normal case reads
  omit the internal handoff. The session guard still applies to downloads.
  Opt-in notices are bound to the verified address, consent, grant and
  occurrence. The receipt drill reconciles a lost response without sending
  twice. A navigator switched between Mei and Ari by keyboard and could
  only see tasks explicitly shared with the current grant. The browser
  checked 200% text at 375 px, keyboard focus on the linked task and the
  next action on the inbox after acceptance. The patient and nurse queries
  showed the overdue deadline before scheduled repair.
  The patient view stopped naming a nurse when coverage expired. A pending
  transfer kept the original nurse visible until acceptance. A regression
  test caught an opaque refresh sent to the patient on an internal offer.
  The room checks both parties' active grants and credentials against
  the pending offer. It ignored an accepted offer and closed a revoked
  connection. Removing access to Ari returned Sam to the inbox while
  access to Mei remained valid.
  This test exposed a race where the data request returned 404 before the
  socket close arrived. The case loader now handles this path directly.
- **Two nursing assignments** — the [browser drill](../../scripts/v2/nurse-demo.mjs)
  put two check-ins in Nora’s inbox at once. Mei’s urgent item appeared
  first. At 375 px and 200% text the inbox passed the automated overflow
  and serious or critical axe checks. Keyboard navigation focused the
  exact check-in on Today for Mei and then Ari. Neither case displayed
  the other observation. Kai had no access to Ari’s check-in. The
  [room test](../../tests/care-case-room.test.ts) used identical text on
  both cases, rejected a wrong-case acknowledgment and confirmed that
  an earlier approval could not receive hints through a replacement.
  Screenshots in `test-results/` are `care-space-nurse-inbox.png` and
  `care-space-handoff.png`.
- **Review and responsibility** — editing Background cleared Nora’s
  acknowledgment of review. Chromium dropped the response after the
  server committed the offer and saw the same key and body on retry.
  Kai saw an offered handoff with the original check-in and named owner.
  At 375 px the sender's name and UTC offer time remained visible after
  acceptance alongside the acceptance time. The browser checked that Mei
  received neither the attribution line nor the handoff text.
  Acceptance removed Nora’s case card within the seven-second test window.
  Kai’s separate reply did not signal Nora. The room tests also verified
  removal after either party lost the grant. On the restored copy, both
  ordered outcomes and eight races refreshed both participants when a
  sender resolved or a recipient accepted. A primary acknowledgment
  prompted the backup nurse to refresh an outstanding offer. These are refresh hints only.
  Each read and decision still requires current authority.
- **Handoff verification** — changing a saved Situation field originally
  showed the altered text to the recipient. The [live check](../../app/lib/v2/handoff.server.ts)
  now matches the reviewed command, sender, recipient, case, check-in,
  revision and time to the receipt and assignment history. Acceptance
  rechecks the same bytes in the write. The [handoff tests](../../tests/care-handoff.test.ts)
  exercised changed and malformed content, altered actors, times and
  digests, and an edit between verification and acceptance. The sender
  retained the check-in and responsibility. The recipient received no
  entry or offer hint. An invalid offer ahead of 26 visible observations
  left both pages intact. A pending offer upgraded from migration 0040
  remained actionable. After acceptance and removal of the original
  sender, the recipient could still see the sender's display name. The
  name is read from the account at viewing time. A prior transfer without
  a recoverable sender assignment cannot supply verified handoff details.
  Replaying an acceptance before migration 0041 left Kai with the
  original observation and an explicit warning, without the handoff text.
  These comparisons detect inconsistencies within a local database.
  They cannot establish authenticity if all supporting records are replaced.
- **Patient-facing nurse replies** — the patient previously lost the
  responder’s name on resolution. The [team](../../tests/care-team.test.ts),
  [handoff](../../tests/care-handoff.test.ts) and [backup tests](../../tests/care-backup.test.ts) checked direct,
  transferred and backup responses. The name comes from the account
  on the resolved revision. It is the account’s display name at read time.
  Ending the grant and withdrawing approval left the earlier reply
  visible to the patient. The patient received no clinical transfer notes.
  Altering the text, submission digest, actor or timestamp or deleting
  the submission withheld the reply and failed
  [recovery verification](../../scripts/v2/verify-escalations.mjs).
  With two replies from the same nurse in one second, copying one reply
  over the other withheld the altered reply alone. The check uses the
  stored request digest and does not authenticate a separate database.
  The live handoff and backup exercises both displayed Kai’s name beside
  the reviewed response. The [browser drill](../../scripts/v2/demo.mjs)
  saved `test-results/care-space-nurse-reply.png`. The restored fixture
  passed verification with 15 recorded transitions.
- **Handoff history** — [migration 0041](../../drizzle/v2/0041_escalation_history.sql)
  records the grant, exact approval, due time, coverage and safety rule
  with each new transition. The offer keeps the sender responsible. The
  acceptance records the receiving nurse. Both revisions link to their
  respective events. The upgrade from `0040_staff_access` preserved two
  current assignments and marked ten earlier transitions as having unknown
  ownership. The fresh installation captured all 15 transitions across the three
  shared check-ins. Four private check-ins had no assignments.
  The [upgrade test](../../tests/care-backup.test.ts) continued
  from a previously accepted backup to a new reply and verified removal
  of the history only after simulated clearance.
  The [handoff tests](../../tests/care-handoff.test.ts) blocked direct edits and
  deletion. On damaged copies the [restore check](../../scripts/v2/verify-escalations.mjs)
  rejected changes to an actor, credential, owner, deadline, safety rule,
  handoff text or acceptance record. On the latest disposable D1 copy,
  two ordered decisions and eight races produced one accepted transfer
  and nine replies by the original sender, each with one winning command.
  These checks use synthetic cases and inboxes only.
- **Backup requests** — after Nora lost access, Kai's inbox omitted the
  check-in until Mei named Kai, confirmed the audience and sent a request.
  Chromium checked withdrawal, a fresh request, acceptance and a separate
  reviewed reply. The [regression suite](../../tests/care-backup.test.ts)
  covers a private check-in, an early request, an altered credential,
  duplicate attempts, revocation, re-invitation, replacement, expiry and
  archive reversal. A separate three-nurse test showed that an internal
  handoff could not pass to a replacement or be accepted after reassignment.
  Testing exposed a grant that survived loss and restoration of verified
  identity. Migration `0035_nurse_identity` closes the nurse assignment
  on loss of verification. These are simulated inbox requests. They do
  not start automatic routing, page anyone or indicate staffed coverage.
- **Recovery and competing decisions** — the upgrade from `0033_source_dates`
  had no backup records. The upgrade from `0034_backup_requests` and the
  fresh installation each preserved two requests, one withdrawal and one
  acceptance. A changed acceptance actor failed verification. Held erasure
  preserved the history. Simulated clearance permitted removal. Two successive
  restores from the fresh fixture each started at the same counts. The
  [D1 exercise](../../scripts/v2/backup-race.mjs) ran on each temporary copy.
  The latest run produced 20 single winners, five original acknowledgments,
  five backup acceptances and ten withdrawals. After withdrawal the original
  nurse acknowledged. All 20 items ended with one responsible nurse and a
  reviewed reply. The test permits different winning orders.
- **Patient condition** — both personal and record-based selections are
  patient statements. The latest decision carries its actor, authority,
  time, predecessor and the exact source revision when one is used. Only a
  source that still matches the active accepted excerpt can support the
  choice. An invalidation leaves the condition unknown. Older selections
  stay in history. A repeated confirmation retained the existing snapshot.
  A change from A to B and back to A created three separate occurrences.
  The tests also covered competing tabs, another patient's source, a
  delegated reviewer, erasure, a superseded zero-credit guide job and
  refusal to charge for a personal statement alone. The browser checked
  persistence, physician and helper isolation, changing a confirmed entry
  and withdrawal of the selected excerpt. In an independent two-tab drill,
  a second save cleared the stale confirmation and disabled submission.
  Clearing the current selection preserved history. Recovery of that
  separate copy verified four decisions, two dates, six originals, five
  extractions, six payloads and six PDFs.
- **Repeated excerpts** — [migration 0043](../../drizzle/v2/0043_review_locations.sql)
  rejects an ambiguous excerpt without a location. The tests selected the
  second of two identical rows after emoji and mixed line breaks. A date
  correction preserved the second location, row date, uncertainty, quantity
  and unit. A retry using a different occurrence conflicted. The physician
  saw the selected position and row without an unrelated margin note.
  Dispute removed that assignment. The [recovery check](../../scripts/v2/verify-review-locations.mjs)
  rejected moving the location to the first copy, editing a value, changing
  a snapshot or altering the request digest. The upgrade from
  `0042_helper_support` classified four older reviews as legacy.
  The first accessibility run stopped because the patient test did not
  create the browser context required by axe. A separate check on that
  same fixture passed at 375 px with standard and 200% text. The browser
  test now creates its own patient context. The next run exposed an
  oversized grid track in the new form at 200% text. It used 319 px
  within a 273 px form. Constraining the grid to the available width
  restored text wrapping in a local preview. The [PDF exercise](../../scripts/v2/pdf-demo.mjs)
  now checks the form and the scroll area for horizontal overflow.
  Both fit at 375 px and 200% text. Keyboard scrolling passed.
  In Chromium both Mei and her delegated helper selected the second
  occurrence. Changing the text cleared the choice. The physician view
  displayed the same character positions. The mobile capture is in
  `test-results/care-space-excerpt.png`. The cold copy verified three
  explicit locations and one unique match.
- **Dated values across records** — the [comparison](../../app/v2/record-timeline.tsx)
  groups rows by exact name and unit and orders them by row date. It
  preserves original date text, precision, repeated dates and uncertainty.
  It does not convert units or interpret changes. The patient's view
  intersects the accepted snapshot with the current document decisions.
  The physician's view uses the current assignments alone. The [evidence
  tests](../../tests/evidence-publication.test.ts) excluded an extra row
  outside the excerpt, a delegated review and mismatched reads across a
  dispute. The [component tests](../../tests/record-timeline.test.tsx)
  kept `mg/L` separate from `mg/l` and removed rows and links on
  revalidation.
  In a separate [browser drill](../../scripts/v2/record-timeline-demo.mjs),
  Mei confirmed two samples and shared one at a time with Uma. Their
  keyboard links opened the correct review or assignment and left the
  original inspection pending. With both screens open, withdrawing the
  first excerpt removed its rows from both comparisons. Stopping the
  second share removed Uma's comparison without reloading. Disputing
  that excerpt removed Mei's remaining row.
  One replay exposed a race. Uma's tab refreshed before Mei received
  confirmation. The dispute button still accepted a click while the
  save function was locked. A read-only check of the stopped fixture
  found the source stop and no dispute. The delayed-response drill
  reproduced the enabled control on the earlier build. Records now
  disables conflicting writes until the prior save finishes. Holding
  the stop response blocked review, dispute and withdrawal. After
  releasing it, the dispute cleared the last row. SQLite showed one
  withdrawal, one stop and one dispute in order, with no foreign key
  or integrity errors.
  Correcting the second report date changed its decision link while
  the row kept its 8 November date. On a cold local copy, the source
  and position checks verified two shares and three selected locations.
  Neither person saw comparison rows. Confirming the disputed words
  again created a new decision and restored one private row for Mei.
  Uma's former assignments remained inactive.
  The first accessibility check needed a separate Playwright context
  for axe. The mobile capture then exposed Latin units appearing before
  their values in Arabic. Isolating each pair fixed the order. The drill
  checks the positions of the number and unit, keyboard focus and page
  overflow. English at 1440 px and Chinese and dark Arabic at 375 px
  with 200% text passed with no serious or critical axe findings.
  The captures are in `test-results/care-space-timeline-{en,zh,ar}.png`.
- **Slow review page** — a helper exercise timed out before any review
  request reached the server. Pausing the JavaScript bundle reproduced
  a date entered before hydration disappearing after the next edit.
  Entering the same date after hydration preserved it. Date and excerpt
  controls now stay disabled while the original remains readable.
  The [browser check](../../scripts/v2/records-demo.mjs) holds the scripts
  on the assigned record, checks the disabled fields, releases the scripts
  and verifies the submitted date, quote, Unicode position and receipt.
  The previously interrupted fixture returned 200 with the original
  second occurrence after the form fix.
- **Date evidence** — Chromium started a two-date report with a blank
  date. Selecting the Japanese era date preserved the exact source text
  in review history. A regression initially left repeated dates in the
  two-page PDF blank. Identical tokens now share the same suggestion
  while retaining both spans. Database tests covered a Minguo row,
  a manual report-date correction, a mismatched Unicode position and
  false source text. The parser check covered a Buddhist year, ambiguous
  numeric text and an unsupported calendar. The recovery test rejected
  altered date positions, changed condition metadata, a revived old
  condition and a missing snapshot. The clean restoration verified two
  decisions and two original date spans. The upgrades from 0031 and 0032 had
  zero and two decisions respectively and no original date spans.
- **Guest upload** — the public reference in `/upload/:token` selects
  one invitation. D1 checks the digest of the separate proof before
  counting an attempt. A mismatched reference and proof from two cases
  left both attempt counts at zero. Three invalid files exhausted only
  the matching link. Chromium tested the complete link in a fresh tab
  and after opening the same URL without the fragment. The public path
  alone allowed no file selection. The secret appeared in neither request
  URLs nor headers during the exercise. Switching among Arabic, Chinese and English
  preserved the selected file at 375 px. The guest
  submitted without session cookies and a reload required the full link
  again. The earlier local `/submit` URL is no longer served.
- **Original photos** — [intake checks](../../app/lib/v2/record-photo.server.ts)
  apply before patient and guest storage and again before an in-page preview.
  They bound dimensions, check PNG chunks and checksums, and check JPEG
  frames, scans and end markers. Successful browser decoding remains a
  separate requirement. Earlier originals can still be downloaded even
  if they fail the preview checks. A [focused test](../../tests/record-photos.test.ts)
  rejected corrupt storage, cross-case and unassigned helper access,
  a text file requested as a preview and oversized frames. No dates or
  excerpts became available and the snapshot had no sources. A guest's
  malformed PNG used one attempt. A valid retry consumed the link and
  a replay failed. Ending the reader’s session during the storage read
  prevented the server from returning the photo.
  Chromium [uploaded](../../scripts/v2/photo-demo.mjs) two synthetic photos,
  rejected truncated copies and a stale session marker, downloaded exact
  bytes and decoded each 960 × 1360 original. At 375 px and 200% text size,
  keyboard users could select 400% image width, scroll the image, close
  it and return to the trigger in English, Chinese and Arabic. The test
  checked URL disposal, a failed preview followed by a successful retry,
  and session replacement while a photo was open.
  A separate local Chromium probe accepted a 4,000 × 4,000 PNG and
  rejected 4,001 × 4,000. Both were under 500 KB. The larger allowed
  photo passed keyboard and automated axe checks at 375, 768, 1024
  and 1440 px. An initial 375 px probe expected vertical scrolling
  at 200% zoom, where the full 500 px height already fit. A second probe
  verified horizontal scrolling at 200% and vertical scrolling at 400%.
  Local screenshots are in `test-results/care-space-photo-{375,768,1024,1440}.png`.
  These local bounds do not establish device memory or hosted limits.
- **Simulated purchases** — [migration 0057](../../drizzle/v2/0057_payment_receipts.sql)
  fixes the terms of a local order and records a SHA-256 digest of each
  newly verified test body. The [tests](../../tests/fixture-payments.test.ts)
  reproduced a successful return for an absent order. The receiver now
  rejects absent orders, malformed signed data and event IDs reused with
  another body. An interrupted wallet write rolled back its receipt.
  A duplicate receipt or a second event for a purchase with a missing
  credit failed reconciliation without minting a replacement.
  The [restore audit](../../scripts/v2/verify-payment-ledger.mjs)
  reconstructed the first applicable effects in insertion order.
  It rejected altered terms, invalid digest format, a removed credit,
  the wrong payer and a reassigned receipt. It cannot reverify signatures
  without the original bodies. The upgrade from 0056 preserved one
  historical payment with no body digest. Only its business fields can
  be checked. No historical signature or digest was reconstructed.
  The [disposable race](../../scripts/v2/payment-drill.mjs) used two
  wallets and the same request key. Eight starts for the first wallet
  returned one order. Eight paid deliveries and six refunds produced one
  credit and one compensating entry. A refund before payment left the
  second wallet unchanged.
  The [wallet rehearsal](../../scripts/v2/wallet-demo.mjs) dropped the
  first successful HTTP response. The retry used the same order key.
  A cold read found two signed event receipts with saved digests, one
  purchase and one credit. The patient saw a +1 purchase, a −1 hold
  and a zero change on completion. Credit history excludes payment
  and case identifiers and lists the last 20 changes for the active
  owner. The balance uses the complete ledger.
  One run timed out opening the subsequent guide comparison after the
  settings tab changed languages. Both guides appeared when reopened
  on the same fixture. The exact cause was not established. The next
  run loaded the English history after the settings checks to isolate
  language changes from the comparison drill. Both checks passed.
  The physician had no activity. Ari saw the held credit returned once
  after the interrupted job, including after the operator's free retry.
  Chromium checked English, Chinese and Arabic with 200% text at 375 px.
  The screenshots are `test-results/care-space-wallet-{en,zh,ar}.png`.
- **Evidence and settlement** — single-use guest submission, expired and
  revoked links, unsupported dates, exact excerpts, corrected and withdrawn
  sources, lost starts, duplicate completion, last-credit contention, altered
  Stripe test bodies, reordered purchase events and one compensating refund.
  The ingestion Workflow extracted both pages of a qualifying native PDF.
  A second PDF containing a drawing on one page exposed no text for review.
  Both downloaded originals matched the input bytes. PDF.js warned that the
  emulator lacks canvas helpers and standard font data. The test covers
  simple text extraction only. It establishes no visual or OCR fidelity.
  Source spans and sample row dates survive report-date corrections. A
  dispute excludes the source. An eligible replacement guide costs zero
  credits. A lost service response does not authorize a second paid request.
  A separate in-memory rehearsal holds a deletion request through a late
  upload and verifies case-scoped object removal only after mock clearance.
- **Document and derivative recovery** — [the new tests](../../tests/processing-recovery.test.ts)
  reproduced an expired start, a late extraction published after its R2
  write and three batches repeatedly selecting ten of 24 documents.
  [Migration 0051](../../drizzle/v2/0051_processing_recovery.sql) and the
  scheduled handler now rotate retries and enforce independent deadlines.
  With a simulated clock, document processing expired at 900 seconds,
  the PDF at 920 and the translation at 940. The original, reviewed quote
  and single settled charge survived two simultaneous sweeps and late
  publication attempts. An upgrade with three pending jobs kept each
  original deadline. A forced PDF write failure rolled back only that
  timeout. The following pass finished it. Archiving suppressed starts
  and timeout writes. Reversal did not renew the clock.
  On the upgraded local D1 and R2 copy, the [restore drill](../../scripts/v2/processing-drill.mjs)
  checked 15 existing jobs before creating a separate patient. Three
  concurrent batches reached 23 documents, a PDF and a translation.
  Two backdated admissions exercised timeout handling while preserving
  access to the original and the canonical guide. All 424 schema
  definitions matched after the drill. Local D1 exercised
  the actual selection and update queries with a recording dispatcher.
  A separate disposable local copy with 61 expired documents had 36
  and then 11 pending after two passes. Two competing passes finished
  those 11. The original remained downloadable. D1 rejected a change
  to a receipt. After removing that guard on the disposable copy, the
  restore audit independently detected a timestamp before the deadline.
  These checks do not measure hosted Workflow availability or cron timing.
- **Guide deadlines** — [migration 0045](../../drizzle/v2/0045_guide_deadlines.sql)
  pins a local 15-minute publication deadline to admission. The
  [settlement tests](../../tests/run-settlement.test.ts) advanced a test
  clock. At 899 seconds the scheduler retried the original ID.
  At 900 seconds two passes returned one simulated credit and a
  delayed R2 write could no longer publish. A new paid request in a
  different language was denied while free recovery was available.
  An upgrade with a pending run kept the original deadline. A forced
  settlement failure rolled back both the timeout and credit movement.
  A missing debit initially blocked source withdrawal. The corrected
  guard permits withdrawal and reports the mismatch without issuing a
  credit. The [ledger audit](../../scripts/v2/verify-guide-ledger.mjs)
  rejected altered payers, amounts, effects, deadlines and timeout times.
  The upgraded D1 copy retained two paid and four free attempts, one
  capture and one release. It assigned no timeouts to completed history.
  The [fresh rehearsal](../../scripts/v2/interrupted-guide.mjs) submitted
  a guide purchase against one simulated credit in an empty local D1
  fixture using the [offline clock](../../scripts/v2/expired-request.mjs).
  Two concurrent repairs and a delayed Workflow call settled it once.
  Replaying the original command returned the same run ID. This exercises
  the scheduled repair function directly and does not measure hosted cron
  timing or establish a production timeout policy. Chromium showed Ari
  the returned credit and free retry without a second purchase option.
  The fresh restore verified two paid and four free attempts, one capture,
  one timeout and release, and no remaining reservations.
- **Private files and recovery** — a conditional write collision with
  different bytes prevented publication. An accepted write with a lost
  reply was reconciled by reading back the bytes. Forced D1 failures
  between R2 and publication left a single reusable object for each
  extraction and guide. Concurrent guide retries produced one artifact
  and one settlement. Withdrawing a source during the write prevented
  publication. A corrupted payload blocked PDF rendering without removing
  the reviewed text. The local restore check rejected two disposable
  copies of the completed rehearsal, one with a missing extraction and
  one with an altered guide payload. The intact copy passed.
- **Erasure after restore** — [migration 0047](../../drizzle/v2/0047_erasure_receipts.sql)
  protects removal receipts and rejects new sessions for the retired identity.
  The earlier retry returned success when a backup had restored a file.
  The [tests](../../tests/case-erasure.test.ts) reproduced that failure.
  They now detect restored files, an active identity, pending refreshes,
  changed times and missing receipts. A stale listing cannot reopen a
  completed manifest. A race during verification forced another pass.
  A test with 105 objects resumed after a lost response across multiple
  pages and left a similarly named case intact. Trial review packages
  are included even if storage no longer lists them. An upgrade kept a
  pending hold and refused to certify an old completion with no digest.
  The initial compound query exceeded local D1 limits. Separate
  case-scoped existence checks replaced it.
  The [local drill](../../scripts/v2/erasure-drill.mjs) interrupted removal
  on a disposable copy of Mei's case upgraded from `0046_companion_sharing`.
  It reopened the copy, resumed the work and replayed old ingestion
  and guide jobs. A second restart confirmed all 40 keys, including 21
  temporary files, against the original list and recomputed the digest.
  Ari's files, fonts, event and ledger counts survived. Credit receipts
  reconciled. Putting one file back failed verification and left that
  object available for investigation. With two additional photo originals,
  the fresh rehearsal verified removal of 42 objects. In a separate disposable run, four simultaneous
  cleanup attempts converged on one verified 19-object manifest. These
  checks cover one local case
  and its object prefix. Account-wide retention and backup purge remain
  undecided.
- **Guide evidence** — [migration 0044](../../drizzle/v2/0044_guide_evidence.sql)
  checks the decision, source digest, reviewer role, report date and
  recorded positions against the snapshot. The [settlement tests](../../tests/run-settlement.test.ts)
  removed only the selected copy of a repeated excerpt. The earlier copy
  could neither support publication nor keep a PDF or translation available.
  A changed digest blocked a paid request before reservation. Damage after
  reservation released the simulated credit once across retries.
  The viewer and new PDFs distinguish reported and uncertain extracted
  rows and give the original omission count. The count refers to the
  snapshot and excludes uploads made after it. A physician's review
  is separate. No clinical conclusion or verification is inferred.
  The upgrade retained all five guide payloads and five previously
  rendered PDFs unchanged. The [restore audit](../../scripts/v2/verify-review-locations.mjs)
  rebuilt seven citations, including withdrawn decisions. A test changing
  a reviewer role on a withdrawn guide failed the audit.
  At 375 px the patient followed the guide link to the exact decision.
  PDF.js read back the source revision, range, omission count and scope
  statement. The earlier section label was absent. The synthetic mobile
  capture is in `test-results/care-space-guide.png`.
- **Guide history** — adding a second source preserves the original
  authorized text and its date through pending, interrupted and successful
  refreshes. Chromium verified the old URL excludes later excerpts, warns
  about newer records, withholds the superseded translation and PDF, and
  links back to the free replacement. Withdrawal blocked the old text.
  Re-accepting a disputed quote cannot restore the original decision.
- **Guide copies** — [migration 0056](../../drizzle/v2/0056_guide_shares.sql)
  ties each patient review to one version, grant, credential and ordered
  list of source assignments. The [access tests](../../tests/guide-sharing.test.ts)
  rejected a partial or reordered selection, a stale stop and an old
  selection after replacement. Losing a source, withdrawing evidence or
  replacing credentials revoked access. Reassigning a source left the
  previous copy closed. A second physician assigned the same source could
  neither fetch the first copy nor receive its live hint. Loss of verified
  identity closed that physician’s grant. Verification alone did not
  reopen it. A new grant with new source access also started without copies.
  Exact physician reads excluded decision and document
  IDs, billing, omission counts, translations and PDFs.
  The [recovery check](../../scripts/v2/verify-guide-shares.mjs) compares
  the original share and stop receipts with the historical assignments.
  It caught a broken predecessor, altered selection, missing stop and
  missing copy. A synthetic hold retained the history until clearance.
  Deleting the artifacts removed their shares. A test at schema 0047
  caught a direct reference to a later table in the erasure check.
  The current restore drill checks the new rows separately so the
  earlier erasure procedure still works. The cold replay found three
  source assignments, three copy approvals and one explicit copy stop.
  The upgraded 0055 database had no prior copy approvals. The disposable
  erasure drill left no guide shares for Mei.
- **Comparison** — the [two-profile drill](../../scripts/v2/guide-sharing-demo.mjs)
  lost a successful response and replayed the same key and reviewed
  selection. Sharing the second source left the replacement guide private.
  After separate confirmation, the drill checked the links to Mei’s and
  Uma’s distinct review targets. Stopping one copy preserved the other.
  Stopping one source removed its dependent copy from an open tab
  without a reload.
  Direct requests for closed copies returned 404. The initial language
  change exposed an empty panel when the native summary opened before
  React loaded. The fix reads the initial open state. The rerun held
  the scripts until the panel opened, then verified all three excerpts.
  The [picker test](../../tests/guide-comparison.test.tsx) keeps selections
  on refresh and clears a revoked choice even when other versions remain.
  It also checks identical words attributed to distinct source reviews.
  Local screenshots under `test-results/care-space-guide-comparison-*.png`
  cover English at 1440 px and Chinese and Arabic at 375 px with 200% text.
  Automated checks found no page overflow or serious or critical axe finding.
- **Outputs** — an exact result URL, literal handling of markup in excerpts,
  pinned fonts with English, Chinese and Arabic in one PDF, withholding a
  withdrawn source and PDF, readable text after simulated PDF failure.
  The browser compared a glossary translation with its exact excerpt,
  recorded the patient's review and verified the original PDF was unchanged.
  The translation disappeared on withdrawal. Other tests exercised pending
  work repair, unsupported text, and a changed interface language without
  a second charge. The glossary handles only pinned synthetic phrases.
  A successful binary download does not establish correct shaping or
  clinically accurate translation. Offline validator tests cover rejection
  of unbound or incomplete responses, trial criterion direction and unknowns,
  a pinned tumor board example, six-section education, chart review labels,
  quantity changes in translation and the trial PDF fallback.
- **Report rehearsal** — in-memory D1 fixtures simulated a physician
  receiving an explicitly assigned excerpt, inspecting the original and
  attesting to the decision. Only these sources entered the offline report
  previews. A fresh check withheld the result after revocation during
  rendering. PDFKit produced and PDF.js read back guideline, trial, Second
  Opinion, tumor board, education and chart examples. The record-only
  guideline example rejects a quote under the wrong heading. An unknown
  trial finding cannot become a fit or a conflict. The Second Opinion
  excludes unsupported narrative. The tumor board digest binds each
  document, role, revision, decision, assignment, attestation and quote.
  The patient previews omit professional fields. The rehearsal had no
  provider, publication, ledger effect or clinical activation. It does
  not exercise real NCCN material, registry discovery or external evidence.
- **Offline trial discussion** — the [v5 fixture](../../scripts/v2/trial-fixture.ts)
  binds two inspected, attested decisions to an exact snapshot. The
  [validator](../../app/lib/v2/trial.server.ts) pins the synthetic registry,
  sites, rule definitions, policy versions and source receipt independently
  of the case packet. A regression test reproduced a substituted registry
  digest that survived packet rehashing before this check was added.
  The corrected validator rejects it. Deterministic comparisons give one
  inclusion finding, one exclusion conflict and one unassessed criterion.
  Removing travel preferences withholds proximity. Eligibility and site
  availability stay unknown. An Arabic request records the English PDF
  fallback. PDF.js verified heading and citation order, and a visual
  inspection confirmed that the three criteria and history fit on one page.
  On a disposable local D1 and R2 copy, simultaneous retries produced one
  review and competing follow-ups produced one winner. A second cold copy
  recovered the package and two decisions. Revocation withheld access.
  The [test suite](../../tests/v2-trial-review.test.ts) also covers a
  decision during rendering, withdrawal, erasure, wrong actor, wrong
  case and absence of publication or charges. All results use invented
  values and have no clinical authority.
- **Companion review** — [migration 0046](../../drizzle/v2/0046_companion_sharing.sql)
  gives reviewed Circle copies a dedicated receipt. The web command
  checks urgency and requires both wording and audience confirmation.
  D1 checks the patient session and every selected grant as it writes the
  copy. The [tests](../../tests/care-drafts.test.ts) rejected missing
  confirmations, urgent text, duplicate and stale recipients, third-party
  posts and altered retries. A separate reader received no update or
  refresh hint. The post survived private history clearing. A new grant
  on the same account could not recover it. These controls record the
  patient's confirmations and cannot establish whether a person actually
  read the text. Ordinary Circle posts remain a separate action.
  The [recovery check](../../scripts/v2/verify-companion.mjs) rejected
  altered consent, reply, actor, content and audience data and a cleared
  history with a restored message. The copy upgraded from
  `0045_guide_deadlines` had two consents, one clear and no shared drafts.
  The [browser exercise](../../scripts/v2/companion-demo.mjs) simulated
  recognition ending without words. Typing, manual stop, page exit and a
  simulated minute of silence each stopped the recognizer. A late callback
  left the text intact. Urgent guidance remained visible offline and
  preview was blocked. Correcting a number and time invalidated the preview.
  Removing and reselecting Lin required fresh confirmation. After the
  server committed the post, the browser lost the response and retried
  with the same key. Lin saw the corrected wording once, both live and
  after reload. The 375 px review is in `test-results/care-space-draft.png`.
  The first voice check-in rehearsal restored twelve consent receipts, one
  clear, no saved messages and one reviewed copy. The next fresh run
  restored fourteen permission receipts after also exercising Chinese
  and Arabic. Type checking caught the visit form still referring to
  the old error state. The shared stop action now clears it, and the
  browser confirmed Discard removed both the text and the error.
  No real device was tested.
- **Interaction** — Chromium with reduced motion, widths 375, 768, 1024
  and 1440 px, plus dark Arabic RTL at 200% text. The checked Today screens
  had no serious or critical axe findings or horizontal overflow. The
  automated check-in took 150 ms with sockets and 227 ms with HTTP in one
  run. The browser double exercised microphone denial and transcript correction.
  A reload discarded an unsaved draft. A separate explicit save survived a
  reload, then confirmed clearing removed the private history. Dropping
  the HTTP response after commit initially let a live update change the
  revision for a retry. Pinning the reviewed revision, text and language
  kept the retry on its original request key. The repeated browser test
  found exactly one exchange. Lin's five pages and Mei's other four tabs
  contained no trace of the synthetic note in their HTML. The database
  tests checked competing tabs, delayed retries, helper isolation, private
  room hints, exclusion from clinical snapshots and erasure. Screenshots
  are local in `test-results/care-space-{width}.png`. The isolated run also
  captured `test-results/care-space-inbox.png` at 375 px and
  `test-results/care-space-health.png` at 1024 px.

### Additional browser checks

The local `pnpm v2:accessibility --populated` run checked the profile chooser,
Ari’s five case tabs, Inbox and Settings. Each used a 900 px viewport
height and reduced motion. The language cookie selected the interface.
For 200% text the root font size was doubled. All 64 screen and viewport
combinations had the expected document language, direction and text scale,
no horizontal page overflow and no serious or critical axe violations.

The same command also checked all five of Mei’s tabs in English, Chinese
and dark Arabic RTL at 375 px and 200% text, with details expanded.
These 15 populated checks passed, bringing the total to 79. An earlier
check found a scrollable PDF excerpt that keyboard users could not reach
in all three languages. The current PDF exercise verifies keyboard focus
and Page Down scrolling. Other quotations expand with the page.
At 200% text a skip link initially left the Settings and Inbox focus
outlines partly above the viewport. The layout now leaves room above
the main content. The 375 px enlarged checks follow the skip link, check
patient identity and the active tab, and traverse Settings, Inbox and
all five tabs by keyboard. Each checks for a visible focus outline
within the viewport vertically.

An early visit preview screenshot exposed an ineffective test style.
The injected `html` rule left the computed size at 16 px. The
[revised check](../../scripts/v2/check-page.mjs) sets the root size
directly and requires the computed size to double. Chromium measured
32 px. At 375 px, the offline demo passed in both transport modes and
the open visit preview passed in dark mode in English, Chinese and
Arabic RTL with reduced motion. No serious or critical axe findings or
horizontal overflow appeared. These checks are separate from the screen
matrix, which already asserted the size ratio. The capture step increases
only the viewport height after the layout checks to include the full panel.

An additional check opened saved private history
with a long unbroken synthetic note at 375 px and 200% text in English,
Chinese and dark Arabic RTL. All three checks passed. These checks do not
cover every populated form or replace manual assistive technology testing.

| Width | English | Chinese | Arabic RTL, dark |
| --- | --- | --- | --- |
| 375 px | 100% and 200% | 200% | 200% |
| 768 px | — | 100% | 200% |
| 1024 px | — | — | 200% |
| 1440 px | 100% | — | — |

## Human review record

No participant or clinical review has taken place. Use a fresh synthetic
case for each exercise and the [fixture setup](../operations/care-space-local.md).
Record elapsed time without a cutoff. Mark an unavailable feature as
untested. Record each person's first attempt separately from assisted
retries. Keep observations free of identifying or clinical information.

| Exercise | What the reviewer checks | Observation |
| --- | --- | --- |
| Mei and Lin | Time a routine private check-in from Today to confirmed save. The target is 15 seconds. Identify each audience, arrange one ride, retry a lost response and remove Lin during the session. | Pending |
| Patient dictating a check-in | Dictate sample words on Today, correct a number, reselect the audience and verify the saved entry. Try a denied permission, a manual correction while listening and an offline urgent entry. | Pending |
| Patient preparing for a visit | Correct the time in a dictation draft, save a question and confirm what changed in the plan. Repeat with the microphone denied. Check that urgent help remains available offline. | Pending |
| Sam, Nora and Kai | Switch between assigned cases by keyboard, arrange transport and identify what the navigator cannot read. With the two nurse profiles, distinguish receipt from acknowledgment, identify the owner during transfer and find an overdue item. | Pending |
| Uma | From Inbox, locate the reviewed goal, change, uncertainty and open follow-up within a target minute. Inspect the original before replying. Verify the exact revision and patient-visible text. | Pending |
| Proxy and family | Identify the acting person and scope before and after a transfer. Toggle Comfort Mode, confirm a keepsake audience, archive and reverse. Check that former recipients retain no access. | Pending |
| Accessibility | Test focus order and announcements with a keyboard and screen reader, including failed saves and revocation. Check contrast, reflow, text enlargement, reduced motion, RTL and mixed-script output. | Pending |
| Clinical and language review | Have the responsible reviewers assess each setting, language, safety response and output family separately. Record unsupported claims, omissions, source mismatches and the action taken. | Pending |

For each observation record the build digest, browser or assistive
technology, language, viewport, completion time, wrong-case actions,
audience mistakes, assistance, missed responses and reviewer disposition.
A privacy breach, missed required urgent response or unsupported clinical
conclusion blocks the affected release. No row authorizes deployment.

## Outstanding product and operational evidence

| Area | Missing work or evidence |
| --- | --- |
| Product and operations | Live inventories, continuity for existing users and balances, a named recovery owner, observation thresholds and a separately approved release. No remote activation, data transfer, archive tag or retirement. |
| Access and privacy | Production identity and credential proof, production authority and procedures for case recovery beyond the fixture retry, real proxy review and transfer policy, separately authorized expanded Manage capabilities, post-death recipients, approved retention rules and complete account erasure across systems. Only fixed local identities exist. |
| Care operations | Approved rule and copy review for each language and setting, covered hours, response targets, staffed backup paths, real delivery, receipt reconciliation and external reminder schedules. Only private sample clinical history and contacts are supported. |
| Records and analysis | Scans and complex layouts, clinical extraction beyond the narrow synthetic row format, clinical review of representative outputs, qualified translations, cross-family refresh and release changes, and family-specific v2 reports. No NCCN, trial assessment, Second Opinion, Molecular Tumor Board, Deep Search, education or chart generator is enabled. The guide only quotes confirmed text. |
| Billing and conversation | Real Stripe sandbox Checkout and webhook transport, approved pricing, authenticated provider sessions, real device and language testing. The local SDK test envelopes and deterministic prompts do not qualify a provider. |
| Qualification | Staging provisioning and recovery, service-level limits, first deployment and upgrades, hosted dead-letter handling and disaster recovery, manual screen-reader and WCAG 2.2 AA review, human task timing and clinical sign-off. Automated check-in times do not measure human usability. |
