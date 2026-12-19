# Care Space v2 local rehearsal

For hosted synthetic profiles, see [v2 deployment](deployment.md#care-space-v2).

**Local synthetic rehearsal.** The working branch is `codex/polaris-v2`. Its
v1 starting point is `9af749c81e102bd9f5c57f3f17c87029c555dd14`.
The profile chooser can sign anyone into a fixture account. Keep the server
on loopback, use sample words and files, and never expose the port through a
tunnel. There is no real clinical coverage, payment, email or AI processing.

## Try the demo

From the repository root with Node 24 and pnpm, install the locked dependencies
if needed. Keep local setup, builds and tests sequential. The framework uses
shared temporary paths for route types and the Wrangler redirect.

```sh
pnpm install --frozen-lockfile
pnpm v2:db
pnpm v2:fonts
pnpm v2:build
pnpm v2:start
```

Open [the local demo](http://127.0.0.1:8896). Each browser profile shares
cookies across tabs. Use separate browser profiles for Mei and Lin. Signing
out or choosing a different profile ends that browser session. Its other
open tabs return to the chooser and discard unsaved drafts. Signing out
does not end an independent session in a separate browser profile.
Starting the server rotates the fixture secrets. Choose a profile again
after restart.
The language menu and **Settings** → **Large text** become available
when the page can save the selection in the browser. The two choices
apply to that browser profile.
The local D1 database and R2 bucket persist under `.wrangler/v2-state`.
The font setup downloads missing public font assets and checks the hashes
in [the font list](../../config/pdf-fonts.json) before writing local R2.

1. As Mei, open **Circle** and invite Lin with **Coordinate** access.
   Under **Pending invitations**, check the recipient, access level and
   expiry. As Lin, refresh **Inbox**, compare the reference with Mei and
   accept the matching invitation. Pending Manage grants have View access.
2. As Mei, use **Today** to save a private symptom log. Use the separate
   **Ask for help** form to request a ride and explicitly select Lin.
3. Lin can accept the ride. His view excludes Mei’s check-in and its count.
   In **Today** or **Care Plan**, Lin can record a private **Caregiver
   Pulse**. Try a note with a sleep, fatigue or distress topic. Only Lin
   sees the latest check-in on Today and the history in Care Plan.
   **Write a separate support request** opens an empty form in **Circle**.
   It names Mei and sends only what Lin types there. A new observation names
   its author. An update thread lists who can see it before each reply.
   Replies cannot add readers. A View grant cannot reply.
4. Remove Lin in **Circle**. His open connection closes, subsequent requests
   lose access and the task needs a new helper. Inviting Lin again creates
   a new grant with no access to the earlier task.

### Change who can read a discussion

Invite Lin and Kai with **Coordinate** access. As Mei, write a **New
update** and select both readers. Have Kai send a reply. Start a reply
as Lin and leave it unsent. As Mei, open **Manage readers** on the update
and choose **Stop sharing with Kai**.

Kai loses access to that update and its replies. Lin can still read
Kai’s earlier reply. Lin’s draft stays in the form. Check the names
before choosing **Use current readers** to send to the smaller group.
For an unsent new update, **Choose readers again** resets the selection
and preserves the text.

Mei can stop sharing her own updates, including copies of visit summaries,
questions and reviewed drafts. A temporarily unverified member is absent
from the active audience. Mei can still stop sharing with that member
before verification returns. The decision is permanent for that discussion.
Share a new update to reach a different group. Separate tasks, other
discussions and case membership stay unchanged. Removing access cannot
recall anything someone already read or copied.

### Ask another helper for support

Invite both Lin and Kai with **Coordinate**. As Kai, open **Circle** and
choose **Receive helper requests**. This makes Kai’s name visible to other
coordinating helpers on this case. It does not reveal Kai’s private Pulse.

As Lin, open **Circle** and find **Support between helpers**. Select Kai,
write a new message, review the names and choose **Send to helpers**.
Select up to 12 helpers per request. Each recipient sees the author and
message. Only Lin sees the full recipient list. Mei sees neither the helper
request nor the list. Use the separate form naming Mei to contact Mei.

As Kai, choose **Stop receiving requests**. Earlier incoming messages are
hidden. Opting in again allows only new requests. If one selected helper
stops receiving requests before the send commits, nobody receives that
attempt. Lin can clear the selection and review the new audience. There is
no external delivery or clinical monitoring.

### Invitation decisions

To test an invitation before granting access, use **Withdraw invitation**
as Mei or **Decline** as Lin. Either closes that invitation. Only the
verified recipient can reply, and the reference alone grants no access.
Before acceptance the reply form and inbox data omit the case identifier.
If acceptance wins a race with withdrawal, refresh Circle and use **Remove**
on the new member to revoke access. A new invitation has a new reference.

To check an inactive role on a fresh fixture, invite Nora as a nurse
before approving her application. After Nora accepts, her inbox shows
that access is unavailable. Mei sees the inactive role in **Circle**.
A second invitation to Nora in that case fails. **Change to View** is
unavailable until approval. Mei can remove Nora and send a new invitation
for a different role. An earlier acceptance cannot reopen access.

[Migration 0058](../../drizzle/v2/0058_invitation_membership.sql) closes
pending invitations that overlap an existing membership. For older staff
assignments, a pending invitation issued before removal or in the same
second also expires. If the patient still wants to share, send a fresh
invitation after the upgrade.

### Dictate a check-in

On **Today**, type in **Symptom log** or open **Dictate a check-in**.
Use sample words only. A supported browser must confirm that recognition
is available on the device for the interface language. Allow one attempt
and choose **Dictate**. The microphone can start only after the server
confirms the permission receipt. A failed attempt leaves any typed text
in place. **Stop**, typing, closing the panel or leaving the page ends
the attempt. The fixture stops waiting after a minute. You can still
read urgent help without dictating or saving.

The transcript is editable and starts with **Only you** even if you
already selected a nurse. Check the words, numbers and units. Select
the people who should receive the entry, if any, then confirm your review.
Changing the wording, urgency or recipients clears that confirmation.
Only the final text and choices go to the check-in service when you
save. The service stores the permission separately and keeps no audio.
No helper receives an unshared check-in. A dictated entry and its
retries use the same opaque key. A permission for visit recall cannot
authorize a dictated check-in.

### If a check-in response is lost

Use **Check save status** to look up the original request. This step cannot
send a second entry. After confirmation, **View saved check-in** opens the
corresponding entry in the patient’s log. A team assignment in this drill
does not indicate that anyone has seen the entry.

If confirmation remains unavailable, the same tab can **Retry same entry**
with the original recipients and request key. An approval or grant change
requires a fresh selection. **Start a new entry** explains that a previous
submission might still appear. Clearing the draft stops status checks
without cancelling a request already in flight.

The page checks again on reconnect. When session storage is available,
it also checks on reload in the same tab and session. Only an opaque key
is saved in the tab. Reloading discards the unsent text and selections,
so a reloaded page can check status but cannot resend a lost draft.
The symptom log keeps the urgent guidance and saved contact links
available on the loaded page, including while offline.

## Review access and settings

- For **Manage**, issue a fresh invitation and have Lin accept. The grant
  remains View until Mei confirms it. Lin can then send a file to Mei.
  To request a review, Mei opens **Records** and chooses a specific original
  and helper. The assigned revision disappears after either person submits
  a decision. The history and guide distinguish the two reviewers.
  Reassigning a corrected document gives Lin only the new revision.
- A Manage grant cannot read the wallet, initiate paid work or see a guide.
  If the service fails, Mei may delegate a free retry. Only the opaque retry
  is shared. The local policy allows one replacement per interrupted paid
  run and up to three recoveries per case per hour. A failed evidence check
  requires correction. It does not qualify for this retry.
  Keep Lin’s **Insights** tab open while the patient or an authorized
  operator uses the retry. Lin’s button should disappear. Changing the
  underlying snapshot also ends the assignment. The server checks each
  assigned item before returning a page. Visible tabs with pending
  assignments recheck every 15 seconds while online and on reconnect.
- **Inbox** lists clinical follow-ups by urgency and deadline. The server
  checks the acknowledgment deadline on each read, including between
  scheduled repairs. In **My check-ins** the patient sees the current nurse
  and the drill deadline. The deadline disappears after acknowledgment.
  Once a nurse sends the reviewed reply, the check-in shows **Follow-up
  closed**, the responding nurse’s name, the reply and its UTC time.
  The name comes from the account that signed the reply. Ending access
  does not hide earlier replies from the patient. If the reply cannot
  be verified, the patient sees a message to contact the team.
  The nurse stays responsible until the recipient accepts. A transfer
  offer and its contents stay with the assigned pair. If coverage lapses,
  the patient sees that backup review is needed. Each clinical inbox link
  opens the matching observation on Today and moves keyboard focus to it.
  The inbox refreshes while visible. A case with a live connection also
  receives a refresh when an assignment changes. The 15-second refresh
  remains in place for nursing views in case a change is missed.
- Separate pages of shared work list up to 25 authorized
  actions each, oldest first. The clock starts at sharing or delegation.
  No clinical priority is assigned to those items. The link names the
  patient and opens the task, original, excerpt or free retry in context.
  Task text and report content stay off these links.
- For a separate exercise after the ride demo, have Mei share a new task
  with two coordinators. The person who accepts can choose **Update task**
  and **Return to shared tasks**. The next person can accept it and choose
  **Mark as done**. The original audience sees who completed it and when.
  Revocation releases unfinished work and preserves completed history.
  If a selected reader loses access while you are writing a request,
  **Clear selection** keeps the text and lets you choose again. If everyone
  selected can only read, the form explains who can accept the task.
  For a request that has lost its last eligible helper, **Ask for help**
  opens the form for a separate request. A new reader never receives the
  earlier request automatically.
- Losing account verification releases a helper’s unfinished tasks.
  Another eligible reader can also accept a navigator’s task as soon as
  the approval expires. Scheduled repair closes the expired staff grant.
  A later approval or renewed account verification never reassigns the task.
  Automatic releases record the previous grant, task revision, time and
  reason. An immediate replacement also records the new grant. Only the
  release history links to the relevant credential review. No reason or
  credential detail appears in a shared task or refresh message.
- **Inspector** can open **System health** from Inbox. Select **Inspect
  system** to record an audit event and display local aggregate counts.
  The page shows overdue and backup work, unknown deliveries, repeated
  receipt IDs, pending processing, missing snapshots and ledger mismatches.
  A missing alert deadline displays as *None*. No case links, recipient
  details, source text or account balances appear. Inspector cannot approve
  credentials. Reviewer and Registrar receive no inspection access.
  The page has no recovery, retry or delivery controls.
- **Operator** can retry a single interrupted Care Guide at the patient's
  request. Open this profile once to register the fixture role, then open
  **Guide recovery** from Inbox. The queue initially has no requests.
  From a separate patient profile with an interrupted guide, open **Insights**
  and **Get help with this retry**. Choose **Allow Operator one free retry
  for 15 minutes**. This local time limit is a fixture choice. Operator sees
  a request number and an expiry time. No name, balance or report is shared.
  The patient can **Withdraw retry permission** before the retry starts.
  Use **Refresh requests** and **Retry guide** in the operator profile.
  Only the patient gets the result. A second request cannot replace that
  guide again. The same retry limits apply to patients, helpers and Operator.
  Archive, a changed snapshot or removal of the role invalidates pending
  permission. Reversing archive does not reopen a request.
- **Change to View** clears elevated privileges and releases accepted tasks.
  A staff member loses access when verification ends or an approval
  expires or is withdrawn. The system releases assignments and moves
  unresolved nursing handoffs to manual review. An earlier patient grant
  stays closed after reapproval. Invite the person again to restore access.
  A family grant in another case is independent.
- Use **Settings** for large text, simulated credit balance, sign-out and
  opt-in alerts. Consent covers future assignments and visit reminders you
  explicitly schedule for the current verified address. The fixture stores
  a receipt without sending mail. Only the assigned nurse can acknowledge
  the item. An alert receipt leaves the assignment open.
- Account deletion is unavailable on shared profiles. The disposable
  [erasure test](../../tests/evidence-publication.test.ts) places a hold,
  fences sessions, links, case writes, jobs and late R2 uploads, and
  separately simulates a retention decision. Only tests and the offline
  restore drill simulate clearance on disposable copies. Ledger, identity,
  audit and tombstone records remain. No retention schedule, cross-case
  account erasure or backup purge has been approved.

## Rehearse stewardship and keepsakes

Use separate synthetic profiles. An archive invalidates all current
invitations and grants. Run the archive step only in a disposable rehearsal.

1. Have Mei invite Lin and Kai separately with **View** access. Once they
   accept, Mei can nominate Lin in **Circle**. The sample register covers
   only Mei with Lin or Kai. A pending Manage invitation is ineligible.
2. Open **Registrar**. This separate fixture sees the names on a pending
   request and its limited scope. Check the sample record and verify it
   within 15 minutes. The registrar cannot browse the case. Nothing here
   checks a real authority document.
3. Lin reopens Mei from **Inbox** and sees **Acting for Mei**. For one
   hour Lin can record a visit time with its time zone. Mei sees Lin's
   name in **Care Plan** and can reschedule. This authority grants no
   free-text messages, private plan reads, billing or archive rights.
4. As Mei, nominate Kai for transfer. Lin remains responsible until the
   registrar verifies Kai or Lin's authority ends. A successful transfer
   ends Lin's authority in the same write. Both retain their original View
   grants. **Remove** ends that grant too. A new grant needs fresh review.
5. As Mei, save a **Private keepsake** in **Care Plan**. In its history
   entry, choose who may read that text now. Check the recipient's Care
   Plan, then stop sharing. Each item has separate recipients. If a
   reader's address becomes unverified, **Sharing paused** lists them
   separately. Mei can still use **Stop sharing**. Otherwise the same
   reader may regain access after verification. A stop remains effective
   after verification. Archive leaves only Mei's private remembrance view. Reversal never restores a
   previous audience. No post-death access is available.

## Exercise the other fixtures

- **Care Plan** stores self-reported doses, units, local time zone, corrections,
  visits, rescheduling, questions, goals and advance wishes. Record treatment
  phase, intent, regimen, cycle and concurrent palliative support separately
  from display preferences. Archive requires confirmation, cancels
  invitations and upload links, revokes grants and flags unresolved work.
  The patient's private archived view returns only separately designated text
  keepsakes. There is no post-death delegation. Reversal keeps old grants
  revoked.
- For **Care contact**, **What matters to me** and **Advance wishes**,
  choose **Edit entry** in History to replace the selected version.
  A new entry starts a separate record. **Remove from current plan**
  asks for confirmation and keeps a private history. Earlier numbers
  remain readable without call links. Check the current entry if another
  tab saved a change while you were editing. The form keeps your draft
  and blocks a stale save.
- **Comfort Mode** is a reversible display preference. On **Today**
  it brings forward current care contacts, the patient's own goals and
  advance wishes. Use **Comfort check-in and urgent help** to go to the
  existing check-in. **Ask for a break or other help** jumps to the
  separate request form. Write the request and choose its readers.
  No private preference or check-in text is copied into it.
  Turning the mode off keeps current contacts beside the usual check-in.
  It does not change treatment, coverage or sharing.
- **Reported dose** in **Care Plan** takes a synthetic medication name,
  amount, unit and local date and time. Mark **As needed** where applicable.
  **Today** links the last saved report to the private history, including
  corrections. It makes no inference about what was taken or what is due.
  Try another report for the same name within an hour. Check each matching
  entry before confirming a separate report. Changing the form or the set
  of matching entries requires another review. **Correct** adds a new
  record and marks the previous one as replaced.
- **Local date and time** shows the device zone on a new report or visit.
  Corrections and rescheduling use the original zone, even after travel.
  Skipped clock times are unavailable. When the clock repeats a time, pick
  the intended offset. Editing only a quantity preserves the original instant.
- **Visit calendar** appears in the patient's **Care Plan** after the
  first visit is saved. It opens on the month of the next appointment or
  the most recent one if all visits are past. Choose a month to see the
  visits in time order. Each visit uses its saved time zone, even when
  that puts it in a different month from the device calendar. Follow a
  visit to its history entry and choose **Reschedule**. The earlier date
  remains in **History** as **Replaced**. **Next visit** on **Today** links
  to the current entry. An online, visible tab requests a fresh schedule
  when preparation opens 48 hours before a visit and when the visit starts.
  A past date alone does not confirm that the appointment took place.
- **Before a visit**, add a future appointment and a question in **Care
  Plan**. In **Today**, open **Prepare for this visit**. Check the private
  open questions, check-ins and plan changes. **Reviewed replies** links
  to the original check-ins. The draft uses the reply time for this list.
  A response since the last appointment can appear even when the check-in
  was earlier. Rescheduling recalculates which changes and replies appear.
  Treatment entries include the reported date, intent and any regimen
  and cycle. Dose reports show the amount, unit, scheduled or as-needed
  label, reported time and zone. Corrections replace earlier reports
  in this preview. Check **History** for the earlier versions.
  Follow a reviewed date to its decision in **Records**. The preview links
  to up to five current decisions. A replacement or withdrawal changes
  which decisions appear.
- **Visit question** starts private. Select a question in the Today
  preview to open its entry in **Care Plan**. **Mark as asked** takes
  just that question out of the preview and the visit companion list.
  **Ask again** puts it back. Each change keeps the previous version
  in History.
- **Share this question** lets the patient select current View, Manage
  or Coordinate members. Check the exact text and names, confirm, then
  choose **Post question**. Changing readers clears confirmation.
  **View question in Circle** opens the separate copy. It does not
  include the visit, other questions, or changes to the private list.
  Marking a question as asked leaves the copy in Circle. Removing access
  ends that reader's access to it. Reinviting them does not restore it.
- **After a visit**, open **Review a visit update** on the past appointment
  in **Care Plan**. Use a synthetic visit in the past to try this today.
  Type a new summary and select recipients with View, Manage or Coordinate
  access. Use **Add a proposed task** to write up to 12 requests. Choose
  coordinators or navigators separately for each request. For example,
  share the summary with Kai and a ride request with Lin. Neither receives
  the other item or the private preparation notes. Choose **Review text
  and recipients**, confirm the visit occurred and check each audience.
  Editing clears confirmation. **Share visit update** publishes everything
  together. If access changes, recheck the recipients before retrying.
  Use **View shared visit update** to open the summary in **Circle**.
  Each appointment can have one summary.
- **Visit reminders** require a separate request on a current visit in
  **Care Plan**. The local reminder is due 48 hours before that instant or
  immediately if the visit is closer. Changing the visit, revoking alert
  consent, changing the address or archiving the case suppresses pending
  reminders. Review the new schedule before requesting a new one. Queue
  delivery and scheduled repair use the same guarded receipt. The simulated
  receipt does not imply that anyone saw a message.
- **Visit companion** offers local prompts and editable recall.
  On-device dictation requires a supported local recognizer, explicit
  permission and a recorded consent event. There is no remote speech fallback.
  Each attempt ends after at most one minute in this fixture. Typing, stopping
  or hiding the page ends an active attempt. If recognition ends without
  words, keep typing. A late transcript cannot replace a manual correction.
  Check the wording, numbers and units before **Preview draft**. Leaving
  the page discards unsaved text. **Save to private history** keeps the
  reviewed text and the local prompt for the patient alone. No audio is
  retained. The Care Plan tab shows the last 20 saved exchanges under
  **Private companion history**. Confirm **Clear private history** to
  remove all saved exchanges, including older ones. This leaves an empty
  revision and audit receipts so a late retry cannot restore the text.
  A stale tab must reload before appending or clearing. Neither operation
  changes the care plan, sends an alert or contributes to clinical evidence.
  **Share a reviewed copy in Circle** lets the patient select family
  members. Check the text and recipients, then use **Post reviewed copy**.
  Editing the wording clears the preview. Changing the recipients requires
  a fresh confirmation. A removed or replaced grant cannot see the post.
  The separate copy contains the reviewed wording only. It never links to
  the private thread or identifies whether speech was used. Clearing private
  history leaves that copy in Circle.
- **Team drill** starts when Nora and Kai each select **Apply for staff
  drill** from their inbox. In a separate browser profile, open Reviewer's
  inbox and refresh. Select an applicant under **Staff drill review**.
  Check the requested role, application time and reference, then choose
  **Approve for one hour** or **Decline application**. An approved entry
  shows its expiry and allows withdrawal. With a pending renewal, withdrawal
  also declines the renewal. A newer application or decision requires a new
  selection. The fixture never verifies professional standing outside the
  drill. For the handoff exercise, approve both applicants.
- **Apply for renewal** appears alongside the role and UTC deadline in an
  approved applicant's inbox. Applying leaves the current approval in
  place until its deadline or the reviewer's decision. Renewal during
  that window retains the patient grant. Open staff case views return to
  Inbox, accepted tasks are released and prior clinical assignments require
  fresh review. A pending first application grants no access. An invitation
  accepted during a lapse waits for approval.
- **Nursing handoff** requires separate invitations for Nora and Kai.
  Mei invites both under Nurse drill. They
  accept separately. In Today, Mei selects a primary nurse and may explicitly
  authorize the other for transfer. Use Inbox to acknowledge, review the
  original observation and compare the patient and recipient shown above
  Send handoff. Changing any of the four fields clears the review check.
  Check again to send. The sender can still resolve the item until the
  recipient accepts. An unavailable recipient leaves responsibility with
  the sender. Acceptance moves the item to the recipient for a separate
  reviewed reply. Compare the sender and UTC offer time before and after
  acceptance. The recipient should see the acceptance time alongside the
  original offer. The patient sees the assignment and reviewed reply only.
  If the receipt cannot be verified, the current owner keeps the original
  observation with a warning. A pending recipient cannot see or accept that
  offer. Check the history before acting on a disputed transfer.
  A missing response triggers one retry with the original
  request key and content. Check the current assignment before acting again.
  The 15-minute drill timer is synthetic. A queue receipt is never a human
  acknowledgment. Overdue work needs manual review.
- **Backup drill** uses a separate check-in. Have Mei share it with Nora.
  Remove Nora in Circle while that follow-up remains open, or wait until
  the drill deadline passes without acknowledgment. Return to Today.
  Under that check-in, choose **Request backup for this check-in**. Select
  Kai, confirm the audience and send. This shares the original check-in
  and urgency in Kai's local inbox. It sends no email, supplies no private
  history or clinical handoff notes and does not count as acceptance.
  Mei can withdraw a pending request. The first valid acknowledgment or
  acceptance closes the offer. If Kai accepts, Kai can share a reviewed
  reply. A nurse losing verified identity must receive a fresh invitation.
  No replacement is chosen automatically. This fixture has no real coverage.
- **Navigator drill** uses Sam. After application and approval, invite Sam
  from Mei and Ari separately. Tasks follow their individual audiences in
  each case. Sam has no nurse inbox, review privileges or attestation rights.
- **Records** accepts text up to 16,000 bytes and JPEG, PNG and PDF originals
  up to 5 MiB. The document Workflow loads the existing PDF.js reader for
  PDFs up to 4 MiB. Only simple, recognized text layouts up to 12 pages and
  12,000 characters can reach review. One ambiguous page excludes the whole
  document. Verify the text against the unchanged original. No OCR, image
  recognition or model is active.
- **View photo** opens an uploaded still PNG or baseline or progressive
  JPEG. Try a synthetic photo at most 16 megapixels, with neither side
  longer than 8,192 pixels. Choose **Zoom** for 200% or 400% width. Tab to
  the image and use arrow keys or Page Down to read it. Escape or **Close**
  releases the temporary photo URL. Opening the photo again rechecks the
  session, access and original bytes. A photo remains **Original only**.
  It contributes no dates, excerpts or observations to the Patient Snapshot.
  **Download original** stays available if the browser cannot decode it.
- **Upload-only link** lets a guest submit one file within 15 minutes,
  with up to three attempts. In Records, choose **Create link** and copy
  the complete URL into a separate guest browser. The path
  `/upload/:token` identifies the invitation. The fragment contains the
  separate secret. The page removes it from the address bar and holds it in
  memory for submission. Switching interface languages preserves it.
  Reloading the page clears it. Reopen the original complete link if it
  is still valid. Anyone with that full link can submit, so use only
  synthetic examples and keep it out of logs and screenshots. The link
  grants no browsing or download rights. Discard older local `/submit`
  links and create a new one after upgrading.
- **Sample rows** can carry a separate date and units. For a sample dated row,
  use `2026-10-12 | Sample A | 7.20 | mg/L | uncertain`. The final field may
  also be `reported`. A review stores the exact quote, its selected Unicode
  span, the original report date text and row-level dates and units.
  A dispute excludes a decision until it is reviewed again. The immutable
  snapshot records source revisions, accepted facts and omissions at review
  time. The local format never infers a diagnosis.
- Open **Compare extracted values** in **Records** after confirming a
  sample row. Add a second report with a different row date and the same
  name and unit. The table orders the rows by their own dates, keeps
  uncertain values labeled and separates different units. Follow a
  report link to the exact review. An assigned physician can compare only
  rows from excerpts still shared with that physician. Following a link
  leaves **Inspect original** and attestation as separate steps. Unreviewed
  upload previews and older decisions stay out of the comparison.
- **Exact excerpt** must match the extracted text. While the page loads
  you can read the source. Date and excerpt controls become editable
  when the form is ready to preserve input. For repeated wording,
  choose **Match in record**. Compare the surrounding text and use
  **Show in record** to jump to the highlighted passage. For more than
  50 matches, enter the match number. Editing the excerpt clears the
  selection. A date-only correction keeps the selected passage. Older
  reviews that automatically used the first occurrence require a fresh
  choice when the wording appears more than once. Displayed character
  numbers start at one. Storage uses zero-based Unicode positions with
  the end excluded and preserves the original line breaks.
- **Dates in the original** lists candidate dates alongside their Gregorian
  equivalents. With several distinct dates, choose the one that belongs to
  the report or enter a date manually. An identical date on multiple pages
  can be suggested. The record keeps the chosen text, calendar and Unicode
  character positions. A manual correction is marked separately. A report
  date never fills a missing lab date or overwrites a supported one.
- **Condition for my records** is available only to the patient in Records.
  Choose **My own knowledge** or select an accepted excerpt and copy its
  exact wording. Review and save. For a correction, review a new choice or
  select **Clear selection**. History remains private. This is a patient
  statement and provides no clinical verification. A personal statement
  alone cannot start a guide. Withdrawing, disputing or replacing the source
  clears the current record-based choice. The patient must select the new
  excerpt explicitly, even if its wording is identical.
- **Physician drill** requires Uma to apply, Reviewer to approve her and
  Uma to accept Mei’s Physician drill invitation. Mei must explicitly share a
  confirmed original and excerpt. She can add an optional brief with her
  goal, changes, treatment, uncertainties, open follow-up and question.
  To include dated history, save entries under **Treatment history** in
  **Care Plan** first. In **Records**, select **Include a patient brief for
  Uma** and check individual entries. Review the full details, including
  the note, intent, regimen, cycle, phase, author and save time. The fixture
  permits up to 12 entries in a brief. Editing the brief or changing the
  selection clears the review confirmation. New entries stay private.
  Uma sees the brief on Today alongside the source and can open **View
  shared treatment history**. Mei sees current readers beside each selected
  entry in Care Plan. Each source carries its own selection. Removing one
  source leaves an entry visible if another current assignment includes it.
  These are patient reports and cannot transfer clinical responsibility.
  Uma must obtain the exact original and attest to reviewing the date and
  excerpt before replying. A correction or
  withdrawal removes the earlier assignment from her current view.
- In **Records**, Mei can see all **Physician replies** to the current
  excerpt, newest first. Check the report date and source revision above
  the replies. The time next to each physician’s name is when they sent
  that reply, in UTC. If Mei corrects, disputes or withdraws the excerpt,
  open **Review history** to read replies beside the version that each
  physician reviewed. Reconfirming the same words creates a new version.
  Replies stay with the original. A delegated helper sees no reply history.
  Physicians see their own reply for the active assignment only.
- **Stop sharing this source with Uma** appears under a shared record.
  Check the brief and the selected treatment entries, then choose
  **Confirm stop sharing**. Mei keeps the accepted record, her snapshot
  and the reviewed reply. Uma can still see other sources assigned to her.
  A treatment entry stays visible if another active share includes it.
  A downloaded copy stays on the recipient’s device. To share again,
  select the brief and treatment history afresh. Uma must inspect the
  original again before she can reply.
- **Insights → Guideline analysis** is private to the patient. Confirm a
  dated sample excerpt such as `Biopsy report. HER2 testing pending.` in
  **Records**, choose **Breast Cancer** and select **Review records**.
  Open **Biomarkers** and follow **View source** back to the excerpt.
  Check that a pending test appears as **Mentioned**. Open **Follow-up**
  and save a question to Care Plan. Verify the guide balance is unchanged.
  Withdraw the excerpt and check that the previous comparison disappears.
  Local and staging rehearsals use keyword matching. For the optional
  [Gemini comparison](../product/insights.md#optional-comparison-with-gemini),
  [the provider tests](../../tests/guideline-review.test.ts) use synthetic
  responses to exercise consent, citation checks and withdrawal during generation.
- **Insights** also offers a private Care Guide of reviewed excerpts.
  One simulated credit is reserved at submission. The Stripe SDK signs and
  verifies local test envelopes. No hosted Checkout session is created.
  The fixture gives each guide attempt 15 minutes from admission to
  publication. If an attempt times out, the original simulated credit
  returns during reconciliation. **Retry for free** replaces the paid
  button for the same eligible snapshot until that retry is used.
  An operator still needs separate, time-limited patient permission.
  Open the date to see that result. **See review in Records** goes to
  the decision behind each quote. The guide and newly rendered PDF show
  who confirmed the excerpt, the source revision, its character range
  in the extracted text and the number of records omitted at review.
  Extracted rows are counted separately as reported or uncertain.
  Confirmation applies to the excerpt only. A physician's reply remains
  in Records and does not verify the entire guide. Older snapshots
  without a manifest have no omission count or recorded range.
  Previously rendered PDFs keep their original contents.
  When another record is added,
  reopen the link to read the older text with a warning that it excludes
  later records. PDFs and translations are available only for current guides.
  Correcting, disputing or withdrawing any cited decision withholds the
  entire earlier text, even if the same words are later accepted again.
  A PDF failure leaves the authorized text available. A changed snapshot with accepted evidence
  schedules a free replacement only after a guide was published. A withdrawn
  last source leaves no eligible replacement. No professional family is
  enabled. The [offline contract tests](../../tests/v2-contracts.test.ts)
  and [report rehearsal](../../tests/v2-report-review.test.ts) use
  synthetic responses in Vitest. The rehearsal passes only assigned,
  inspected and attested excerpts into each preview and checks access again
  after rendering. It reads the PDFs back in memory. There is no public
  report endpoint, provider request or credit reservation.
- **Credit history** links from Insights to Billing in Settings. The
  balance includes all entries for the signed-in profile. Expand the
  history to check the 20 most recent changes, newest first. A simulated
  purchase adds one credit for 100 simulated US cents. Starting a paid
  guide holds one credit. A completed guide uses that credit with zero
  further change. If the hold is released, the credit returns. Free
  replacements and operator retries add no debit. Other profiles see
  only their own activity, including when they share the case.
  A lost response retries the same local request once. If the second
  response is also uncertain, check Billing before starting a new order.
  No real payment method or external webhook is involved.
- **Compare guide versions** appears in Insights when you can open at
  least two guides. Choose two dates. **In both versions** means the
  same source review appears in both. Identical words in two different
  reports do not match. Follow **Open source review** to check the
  excerpt in Records. The comparison makes no clinical interpretation.
- **Review a copy for Uma** appears for Mei after she shares every cited
  source with Uma in Records. Open a dated guide, check the excerpts and
  confirm the recipient. Uma can open that version in Insights with its
  publication date, excerpts, report dates and the role of the person
  who confirmed each excerpt. She must still inspect each original in
  Records to attest. A copy excludes the patient’s other versions,
  omitted record counts, credit activity, translations and PDFs.
  Share a second version separately to let Uma compare them.
  **Stop sharing this copy** leaves other versions and sources open.
  Stopping a source closes every copy that uses it. Reassigning that
  source requires a fresh review before any copy can be shared again.
- **Trial discussion rehearsal** runs only offline with two synthetic
  attested excerpts and one fixed registry. The [trial tests](../../tests/v2-trial-review.test.ts)
  and the two preview suites run under `pnpm v2:check`. The trial tests
  save a review package in temporary storage, append decisions and read
  back a PDF. A physician fixture can choose to discuss, defer or request
  evidence with a reason. These actions preserve the original assessment.
  The PDF shows the English fallback when Arabic is requested. It cannot
  establish eligibility or confirm site availability. Vite rejects imports
  of this offline code in all four v2 build outputs.
- **Compare languages** runs a separate free Workflow step for a guide.
  Try a text file containing `Date 2026-11-14. Sample 3.50 mg/L.`, confirm
  the date and just the excerpt `Sample 3.50 mg/L.`, then choose Chinese
  or Arabic. The local glossary only handles exact sample phrases. It
  preserves quantities and units. One unsupported excerpt leaves the
  entire guide in its original language. A patient can record a private
  comparison. It has no clinical standing. The original PDF is unchanged,
  and switching languages cannot reserve a second guide credit.

## Check patient insights after migration 0062

Use a separate disposable fixture or complete the clean-installation
smoke and restore checks below first. These checks create patient data.
See [Patient records and Insights](../product/insights.md) for the scope
of consent, storage and stale history.

1. Open Labs in two patient tabs. Enter a dated numeric result with a
   unit. Check the second tab, add a second date, then add a conflicting
   value on the same day. Check the table, keyboard access and line
   suppression. Remove the conflicting manual result.
2. In Records upload a synthetic TXT report with a report date and
   separate lines such as `PSA < 0.05 ng/mL` and `HER2: Positive (3+)`.
   Confirm the accepted text. Follow a Labs source link back to Records.
   Change the selection and check the removed results in the other tab.
3. In Timeline add a milestone, reschedule a visit and check both views.
   Compare print output and the CSV with the filtered list. Remove the
   milestone. Check a helper profile for denied patient routes.
4. In Insights open Clinical Trials and Record Assistant. The fixture
   explains why external actions are unavailable. Pin a conversation to
   an excerpt, change the record, then delete the dated history marker.
   Provider, citation, quota and concurrency checks use injected transports
   in the v2 suite. Do not add provider credentials to the rehearsal.

After the clean restore check below, keep the same rehearsal ID and run
`pnpm v2:start`. From a second shell with that ID and the same
`BROWSER_BIN`, run `node scripts/v2/insights-demo.mjs`. This changes
only the disposable fixture. It uses Mei, Lin and a second patient tab
to check refresh, navigation, withdrawal and urgent help. It writes
English, Chinese and Arabic screenshots at 390 and 1280 pixels and a
filtered print PDF under `test-results/v2-insights/`. It also tests
doubled text, the exported CSV, keyboard navigation, and stale session
and cross-origin requests. Stop the server when the run finishes.

The demo requires manual confirmation after upload. Private production
can also resolve native uploads automatically. The automated suite
exercises that path against local D1 fixtures, including repeated lines.

For rollout, build for the destination and verify the v2 migration history
before deploying compatible Workers. Follow [deployment](deployment.md).
If verification fails, stop rollout, restore the prior compatible Web build
and retain the additive schema and erasure guards.

## Check a clean installation

Stop the local server first. Install Playwright Chromium if needed, or set
`BROWSER_BIN` to a compatible local browser. The smoke command manages its
own Worker processes and writes **synthetic** screenshots to `test-results/`.
Use a new rehearsal ID in a subshell to preserve the normal demo state.
The isolated state stays under `.wrangler/v2-rehearsal-<id>` on port 8897.
Reuse that ID to check upgrades. Omit the selector for the normal demo on
port 8896. The isolated browser smoke run requires a fresh database with
no users. Before the Workers start, it admits Ari’s guide through the
usual command and places a hold on one simulated credit. Two repair calls and a delayed Workflow compete to
settle the same attempt. The browser then checks the balance and free
retry. There is no HTTP control for causing a service failure.
The [local clock](../../scripts/v2/expired-request.mjs) sets just this
request’s timestamp 901 seconds earlier with a trigger scoped to a random
request key. It removes the trigger even if admission fails. The restore
drill uses the same technique for one upload and one translation on the
copy, then checks the full schema again. If the process stops mid-drill,
keep the incomplete fixture isolated and repeat with a fresh ID. A
leftover trigger fails the schema comparison.
The [wallet drill](../../scripts/v2/wallet-demo.mjs) discards one
successful credit response, checks the replay and compares the histories
of the patient and physician. It saves `care-space-wallet-*.png` in
`test-results/`. The [payment audit](../../scripts/v2/verify-payment-ledger.mjs)
checks the first qualifying payment and refund against the payer, amount
and entry in D1. A receipt from before migration 0057 has no saved body
digest. The upgrade leaves that fact visible. Never infer a signature
check from a restored digest or edit the ledger to pass a drill.
The [two-case drill](../../scripts/v2/nurse-demo.mjs) gives Nora two
concurrent assignments, opens each by keyboard, drops a handoff response
and checks the exact retry. The browser saves `care-space-nurse-inbox.png`
and `care-space-handoff.png` under `test-results/`.
The browser exercises withdrawal and retry, then archive and reversal
with Mei, followed by the full accessibility checks on both cases.
The built assets are shared, so finish the build before starting
either server. The build and smoke checks reject unknown fields and
unexpected resources in the generated Worker configs. If a dependency
upgrade changes these fields, inspect the emitted bindings and defaults
before updating the [build check](../../scripts/v2/verify-build.mjs).
Keep the file counts, gzip sizes and SHA-256 digests printed for all four
outputs. The smoke command compares them again after stopping the Workers.
If the builds differ, repeat the rehearsal on a new fixture. These local
checksums do not establish deployed versions or grant release approval.

```sh
(
set -e
export POLARIS_V2_REHEARSAL="$(openssl rand -hex 8)"
echo "$POLARIS_V2_REHEARSAL"
pnpm v2:check
pnpm v2:plan
pnpm v2:typegen
pnpm v2:db
pnpm v2:fonts
CLOUDFLARE_ENV=staging pnpm v2:build
CLOUDFLARE_ENV=production pnpm v2:build
pnpm v2:build
pnpm v2:smoke --browser
pnpm v2:restore-check
)
```

These staging and production builds run locally. They use reserved identifiers
when installation IDs are absent. Neither build deploys or provisions resources.
The automated drill consumes Ari's retry. To try it by hand after building
development assets, stop the Workers and use a separate, new rehearsal.

```sh
(
export POLARIS_V2_REHEARSAL="$(openssl rand -hex 8)"
pnpm v2:db && pnpm v2:fonts &&
  node --import tsx scripts/v2/interrupted-guide.mjs && pnpm v2:start
)
```

Open [the isolated demo](http://127.0.0.1:8897) with separate browser
profiles for Operator and Ari. To see both permissions in action, invite
Lin to Ari’s case with Manage access in a third profile. Confirm Lin’s
grant as Ari. Assign Lin a free retry in **Insights** and leave Lin’s
retry page open. Follow the Operator instructions above. Withdrawing
operator permission leaves Lin’s assignment available. Completing the
retry from either profile consumes it for both. Use only synthetic text. Stop this server before running the automated
smoke test on a new fixture.

For the separate Records comparison drill, stop the fixture Workers and
use a fresh local database. This drill needs two reports with different
dates and units and no existing shares. It checks keyboard links, mobile
layouts, changing access and the removal of disputed rows.

```sh
(
set -e
export POLARIS_V2_REHEARSAL="$(openssl rand -hex 8)"
pnpm v2:db
pnpm v2:fonts
pnpm v2:smoke --timeline
)
```

Run `pnpm v2:demo` against an already running server for browser checks alone.
Use `pnpm v2:accessibility` against the running server for the basic
Playwright and axe checks. To repeat the expanded checks, start the
server with the same isolated rehearsal ID after the smoke run. In a
second terminal with that ID exported, run
`pnpm v2:accessibility --populated`. This also opens the five case tabs
in three languages with details expanded and verifies that Mei's
Records page has extracted text. It requires the synthetic documents
from the browser exercise. The checks do not submit new care entries.

Run the normal v1 lint, test, build, route budget, architecture and migration
checks as well. See [the local verification record](../validation/care-space-local-2026-12-17.md).

## Isolation and recovery

- The default release target remains v1. Its 19 configs, migration directory,
  secret tooling and release graph are independent. The v2 commands select
  only Workflows, Web and Ops. Generated configs are checked against the
  selected environment. A v2 build restores the existing Wrangler redirect.
  Never substitute a v1 database, bucket, queue, signing key or session secret.
- The v2 inventory and secret names are pinned in
  [the v2 environment manifest](../../config/v2/env.manifest.json).
  [The clinical contract list](../../config/v2/release-contracts.json) is empty.
  Fixture manifest verification checks the signature, revision, deployment
  inventory, lockfile, environment and migration digests. Deployment runs
  independently of this audit. No clinical contracts are activated.
- Generate future schema changes with
  `pnpm exec drizzle-kit generate --config=drizzle.v2.config.ts --name=<change>`.
  Keep migration SQL and journal in `drizzle/v2`. Test cold replay using the
  installed Wrangler splitter. Apply only through `pnpm v2:db` on the fixture.
  Before applying pending migrations, the runner replays the recorded
  journal prefix in memory and compares every application table, index,
  view and trigger definition to D1. The restore check performs the same
  comparison against the full journal. If the definitions differ, preserve
  the database and investigate the mismatch before continuing.
- D1 triggers commit an authorized operation and its audit event together.
  The case room sends a refresh hint only after checking the current grant.
  A Workflow records a pending patient refresh in D1. Ops accepts an opaque
  queue key and retries pending hints during scheduled repair. A late receipt
  cannot clear a newer change. The client rechecks access on reconnection.
  A revoked case returns to the inbox even when a revalidation response
  arrives before the socket closes. A loaded form can show urgent guidance
  offline. If the connection drops during a page refresh, the error page
  keeps the urgent instructions in the current language. It clears the
  form and case details. Reopen Polaris when connected and check what
  saved before trying again.
  Workflows use stable IDs. Ops retries missing starts in bounded groups,
  checks coverage and reports aggregate health. Unknown send outcomes stay
  in flight for reconciliation. A newly accepted notification cannot resolve
  a clinical item. A final failed queue attempt logs a critical alert
  without the item key. Scheduled repair reports failed work by category,
  continues other categories and flags unknown receipts for reconciliation.
- [Migration 0051](../../drizzle/v2/0051_processing_recovery.sql) gives
  each document, PDF and translation its own 15-minute processing window
  in the local fixture. The clock starts when the upload is accepted,
  the guide is published or the translation is requested, respectively.
  The clock survives upgrades and archive reversal. A result arriving
  at or after the deadline cannot publish. Scheduled Ops marks up to 25
  expired jobs of each kind as failed per pass. This preserves the original
  document, the readable guide and its existing credit settlement.
  The [repair worker](../../app/lib/v2/repair.server.ts) attempts at most
  ten starts per family, including guides. It prioritizes jobs with fewer
  repair attempts and advances their counters before dispatch, so a lost
  batch response cannot keep the same jobs at the front. Workflow IDs
  stay fixed. A repair counter records selection for dispatch, without
  implying a successful start or delivery. The time limits and batch sizes
  are local test settings.
- [Migration 0050](../../drizzle/v2/0050_care_preferences.sql) adds
  revision checks for private contacts, goals and advance wishes. A
  correction and a removal cannot both replace the same entry. The
  restore drill checks the author, original request digest and revision
  order. A removal must match the last saved text and number.
- [Migration 0049](../../drizzle/v2/0049_visit_questions.sql) checks
  the current question and all selected grants in the same write that
  posts the copy. Existing questions start on the private list. The
  restore drill checks each status change and reconstructs each copy
  from its text, source revision and original audience.
- [Migration 0048](../../drizzle/v2/0048_delivery_recovery.sql) records
  nurse alert attempts separately from the assignment and its receipt.
  The queue contains only the original outbox ID. Each local attempt
  gets a new ID and can be accepted for one minute. This is a fixture
  setting and has no effect on clinical deadlines. An interrupted
  attempt with an acceptance receipt is reconciled without resending.
  If the attempt expires without acceptance, local D1 rules prevent
  any late acceptance. Ops rechecks the audience and eligibility before
  another attempt. Opt-out or loss of access suppresses pending work.
  After four expired attempts, **Nurse alerts out of retries** in system
  inspection counts the failure and Ops logs a critical alert. Check
  the outstanding human assignment separately.
  **Unconfirmed alert deliveries** includes in-flight work and unknown
  outcomes. An older in-flight alert without an attempt ID or an external
  transport without proof of non-acceptance needs separate reconciliation.
  Never infer non-delivery from elapsed time alone.
- [Migration 0045](../../drizzle/v2/0045_guide_deadlines.sql) preserves the
  original start time of outstanding guide reservations on upgrade.
  The development Ops schedule runs every five minutes. Each pass closes
  up to 25 expired attempts and retries up to ten unexpired guide starts.
  Local tests invoke the handler directly. A late result cannot publish,
  even if the scheduled handler has not run yet. Completion of a PDF
  or translation has no effect on the charge.
  **Expired guides awaiting settlement** counts expired open attempts.
  **Ledger mismatches** flags missing or inconsistent receipts.
  A missing or mismatched debit requires investigation. Repair leaves
  that balance alone and the patient can still withdraw the record.
  The [restore check](../../scripts/v2/verify-guide-ledger.mjs) verifies
  admission, publication, deadlines and credits separately from the
  repair query. The 15-minute deadline is a local test setting.
- From `0029_private_outputs` onward, Workflows put extracted text and
  structured rows, and each guide payload, in private R2. The service
  reads objects back and compares bytes before publishing their D1 keys
  and digests. An ambiguous upload with no matching object retains a
  write marker and prevents erasure verification. A table write failure
  leaves the immutable file for retry. Do not delete it on a timeout.
  Rows already present before the upgrade keep their D1 projections.
- [Migration 0047](../../drizzle/v2/0047_erasure_receipts.sql) records
  the number and digest of completed object removals. A manifest change
  during verification forces another pass. The patient cannot open a
  new fixture session while the erasure record exists.
  On an isolated rehearsal the [erasure drill](../../scripts/v2/erasure-drill.mjs)
  works on an extra copy of the backup. It simulates clearance, loses a
  response after deleting an object and reopens local storage to resume.
  A second restart checks the receipt against the original inventory.
  It then reintroduces one sample file and expects verification to fail.
  The original rehearsal stays intact.
- Treat an erasure mismatch as a failed restore. Keep the affected copy
  isolated. Check the retention decision, D1 and R2 backup points,
  manifest and outstanding writes before any recovery. The check leaves
  recovered objects untouched. Older completed erasures lack a digest
  and require separate review. A historical hold stays in place.
- With the fixture stopped, the restore check copies the local D1 and R2
  stores into a temporary directory. It opens the copy, checks the journal,
  database integrity, foreign keys, case and work history, and verifies file
  digests. It also checks available extraction and guide objects against
  their D1 document, revision, snapshot and citation data. The
  [citation audit](../../scripts/v2/verify-review-locations.mjs) reconstructs
  the ordered excerpts and reviewer roles even for withdrawn decisions.
  The [source audit](../../scripts/v2/verify-source-shares.mjs) matches
  inspection receipts to the original bytes, assignment and physician.
  It checks that the first inspection preceded the reply and that the
  saved reply matches its receipt. Stopping a share or correcting a
  decision ends the allowed interval for new receipts.
  Backup requests
  are matched to their actor, grant, credential, transition and outcome,
  including after archive. The [handoff check](../../scripts/v2/verify-escalations.mjs)
  verifies the response text, previous revision, nurse and time against
  the recorded submission. It rejects missing and duplicate replies and
  matches assignment revisions to the original grant, nurse approval,
  deadline, coverage and safety rule. It validates the reviewed handoff
  and acceptance against their request digests and recorded transition
  times. Output uses counts only.
  A row labelled `captured` records the assignment at the transition.
  On upgrade, `migrated` identifies the last surviving assignment and
  `legacy` indicates an earlier transition with unknown ownership. A grant
  recorded in a backup or resolved state identifies the last assignment.
  It carries no current access or promise of coverage.
  The [task history check](../../scripts/v2/verify-task-history.mjs)
  compares the request text and original grant selection to the patient's
  submission. It checks every new change of owner against a claim, a
  return, a completion or an automatic release. A release caused by a
  change in navigator standing includes the credential decision.
  The upgrade records the starting revision for each older task. Earlier
  gaps between claims appear as `legacyReleases` with unknown causes.
  Older installations stored the selected grants without click order.
  For those installations, recovery tries the stored order, reverse order
  and sorted order. With up to six readers it also checks every other
  ordering. Stop recovery if none matches the original digest. Preserve
  the original evidence for investigation.
  The check reconstructs each reviewed visit update
  from its summary, ordered tasks and original audiences, then compares
  the result to the patient's request digest. For Manage assignments,
  [the restore check](../../scripts/v2/verify-delegations.mjs) checks
  acceptance and patient confirmation before each assignment. It compares
  the grant and document revision or interrupted run to the original
  request digest. It also links each helper decision to its prior assignment.
  Verified erasure must leave no assignment rows for that case.
  Operator requests, withdrawals
  and retries are checked against the original actor, ticket, authorization
  window and financial records. The restore covers original documents,
  extractions, guide payloads and PDFs from both Ari and Mei.
  For an isolated rehearsal
  the check creates separate synthetic actors on the disposable copy.
  It simulates an overdue
  check-in and races backup acceptance against acknowledgment or withdrawal
  20 times. It checks for one winner and a reviewed reply on each item,
  then checks the history again. The same [D1 drill](../../scripts/v2/backup-race.mjs)
  runs both orders of a sender's reply and a receiver's acceptance,
  then races the two commands eight times. Only one can win at the
  offered revision. If the receiver wins, only that nurse can reply.
  It also submits different corrections with a single dictation
  permission, one private and one with two named nurses. Both ordered
  outcomes and eight concurrent attempts must produce one receipt per
  pair. The losing submission must return a conflict. Only a shared
  winner can create an assignment. Recovery compares the final text,
  urgency choice and original recipients with the reviewed command
  digest and checks the permission event predates the submission.
  A separate drill submits the same 12-task
  visit update twice concurrently. It checks the summary reader and two
  helpers separately. After revocation, it checks that an invalid recipient
  on the final task prevents publication of the entire next update.
  The [credential drill](../../scripts/v2/credential-race.mjs) races two
  reviewers on eight applications. It verifies the winner and reviewer
  against the application, repeats an earlier decision during renewal
  and confirms that reviewer removal blocks replay. It also expires one
  navigator approval across 27 cases. All 27 reads must lose access before
  the scheduled job closes the first 25 assignments. Renewal competes with
  cleanup of the remaining two. The restore check matches grant closure
  receipts to the affected member, role, review and time.
  The [excerpt check](../../scripts/v2/verify-review-locations.mjs)
  checks stored positions against extracted text, compares historical
  snapshots, and reconstructs request digests for calendar-aware reviews.
  It reports older reviews separately from new selections.
  The [helper drill](../../scripts/v2/helper-drill.mjs) checks the
  availability decision in force for each recipient when a request was
  sent and reconstructs the original request digest. Two ordered and eight
  concurrent attempts exercise withdrawal during a two-recipient send.
  A rejected send must leave both recipients without the new message.
  The [dose drill](../../scripts/v2/dose-drill.mjs) verifies authors,
  request digests, corrections and recorded review lists in entry order.
  Six pairs of reviewed reports race on the disposable copy. Each pair
  must produce one report, one conflict and a stable retry after correction.
  The [invitation drill](../../scripts/v2/invitation-drill.mjs) checks
  issue, acceptance and closure receipts against the original decisions.
  It verifies Manage confirmation, downgrade and explicit removal, races
  12 pairs of replies or withdrawals, and tests new consent after an
  inactive staff membership ends.
  The [Circle drill](../../scripts/v2/circle-drill.mjs) checks a keepsake
  page loaded before two concurrent withdrawals. It verifies the new
  copy and the independent reader after the patient shares again.
  The [helper drill](../../scripts/v2/helper-drill.mjs) holds a recipient's
  page while they opt out. The old page must fail
  its final access check.
  The [trial drill](../../scripts/v2/trial-drill.mjs) writes an immutable
  package and races two follow-up decisions from the same prior decision.
  It closes the store, copies D1 and R2 again, and regenerates the
  discussion PDF with the two accepted entries. Revocation must withhold
  both the PDF and history. The [source check](../../scripts/v2/verify-source-shares.mjs)
  compares each original assignment, selected treatment note and recipient
  with the recorded event digests. The drills discard their temporary
  copies and leave the working state intact.
  The check does not restore live
  queue messages, sockets, cloud Workflows or any production resources.
- Before any write and with no open work, an operator can restore the previous
  entry point. After writes, preserve the v2 state and safe access, pause
  admissions and sends, reconcile receipts and open work, and apply a
  compatible repair. Do not redirect a v2 case to an empty v1 view.
  No traffic switch, v1 migration, archival tag or retirement is part of this
  local rehearsal.
