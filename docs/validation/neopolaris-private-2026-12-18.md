# NeoPolaris private deployment · December 18, 2026 UTC

[NeoPolaris](https://neopolaris.dpath.ai/) now uses individually issued
accounts in the production environment. This replaces the [hosted demo](neopolaris-demo-2026-12-18.md)
on that domain. The original demo database and objects remain separate.
V1 continues on [Polaris](https://polaris.dpath.ai/) without a deployment or
data transfer. Use sample records. This launch has no staffed clinical service.

The deployment used the local working tree on `codex/polaris-v2`. Its
uncommitted changes are necessary to reproduce the builds. Cloudflare
reported one active version at 100% for each Worker after publication.

| Worker | Version | Local bundle SHA-256 |
| --- | --- | --- |
| polaris-web | `d8214b74-a7da-47c0-8a96-393ec7d6ef6f` | `9d582ae67bb086b9875421517addbc872aaa6a7013c21480509544ba17f432e1` |
| polaris-workflows | `9241b8d4-ed75-4a2e-9a05-1aafa9c87ac3` | `7fbb03fea63f03ba63c8a9ba80af3432114c68f8ded6be5605b0eb817dc5f2c7` |
| polaris-ops | `6c5344aa-2c9c-48cd-8937-575eded91322` | `1f1afea08a61fd62f183fdff2fa88f7843be4ee4f9f2816a8439c5bffb11594f` |

## Operations

- D1 `polaris-v2-live-db` uses `POLARIS_V2_PRODUCTION_DATABASE_ID=b5ded65a-845b-4383-9c5f-bd21cd1bcfad`.
  All 62 migrations through `0061_automatic_records` were applied and the schema
  compared with a fresh replay. R2 `polaris-v2-live-storage` has the six PDF fonts.
- `polaris-v2-live-notifications` has Web and Workflows as producers and Ops as
  its sole consumer. Its dead-letter queue ends in `-dead`. Ops runs every
  five minutes. The previous queue has no producer or consumer.
- The live Web secret and cookie namespace are separate from the demo.
  Public sign-up and demo identity switching are unavailable.
  [Private account issuance](../operations/deployment.md#private-account-issuance)
  created a patient with 200 trial credits and an independent helper.
  No invitation was issued and no patient information was added.
- Use a roll-forward repair against the live bindings. The earlier demo builds
  select different data and offer shared profiles. Deploying those builds as
  a rollback would take the private site offline.

## Verification and limitations

A browser signed into both accounts over HTTPS. The patient opened Today,
Care Plan, Circle, Records and Insights. The helper received 404 on a direct
request for the patient case. Sign-out invalidated both sessions. Both
the demo sign-in and simulated purchase endpoints returned 404.

The private patient can use personal logging, planning, family coordination,
automatic record organization and a guide made of source excerpts. The existing guide
does not interpret records. Its payment simulation is inaccessible. Stripe checkout
remains pending by request. Specialized
reports, proxy verification, staffed alerts and clinician onboarding remain
unavailable. The two private IDs have no mailbox. The v1 sender binding is
configured for generic alerts. Only mock transport was tested and no external
message was sent. An unresolved visit mail submission remains claimed in
`visit_mail_attempts` to prevent duplicate delivery. Check provider receipts
before resolving any uncertain send.


## Gemini visit preparation

Visit questions went live at 07:09 UTC.
Only production Web uses the `GEMINI_API_KEY` secret and `gemini-4-hydrogen`.
In Insights, enter a synthetic note or select an excerpt from a
current guide. In Care Plan, review and preview a Visit companion draft.
The patient can inspect the text before requesting questions from Google.

Only the selected text is included as user content. Requests require a
current patient session and explicit submission. A per-patient counter
limits sends to six per minute. For guide sources the server checks that
the original decision and quote remain current before and after generation.
Polaris does not automatically save the draft, change the plan, share with
a helper or charge guide credits. Review each proposed question for accuracy.
This does not enable clinical interpretation or specialist reports.

A hosted mobile browser test received two proposed questions with exact
quotes from one synthetic note. Changing the note discarded the suggestions.
The helper received 404. The test signed out both sessions and left the
database at zero care events and 200 trial credits. Guide withdrawal during
generation was tested locally with a mock response.

## Records and navigation

Automatic record selection runs in the production Web and Workflows workers.
The operations worker is unchanged.

Drop a batch on Records to start immediately, or choose multiple files,
review the selection and select Upload. Keep this page open during transfer.
Three files can upload at once. Each row shows browser transfer progress
and then the result reported for its document. Helpers who lack permission
to read the document see confirmation of delivery only. Retry reuses the
original request key. Clear completed removes rows from the queue and leaves
the records in the library.

PDF, JPEG and PNG uploads allow 5 MiB each. Plain text allows 16,000 bytes.
Still images allow at most 16 million pixels and 8,192 pixels on either side.
Photos are viewable originals. Text extraction covers TXT and supported
text PDFs up to 4 MiB. Photo transcription requires a separate request.
Scanned PDF pages remain download-only.

Local browser checks used synthetic files. Twelve documents from a mixed
14-file drop reached review, with one unsupported format and one oversized
file. Retrying a deliberately lost response produced no duplicate. A
throttled connection showed independent progress for three parallel uploads.
The v2 test suite passed 331 tests. The hosted private account check verified
the layout at 390, 630 and 1280 px. Selecting and removing two files
created no upload requests.

## JPEG upload compatibility

The Web validator accepts a recognized 24-byte export trailer after the
JPEG end marker and bounded zero padding or line endings. The entire file
is hashed and saved. Extra images, unrecognized trailers and truncated scans
remain invalid. The upload queue now uses the server’s format error code
to distinguish invalid files from a rejected request.

A local browser dropped 11 synthetic JPEGs with the trailer. All 11
completed and downloaded with matching SHA-256 digests. The full-size
preview decoded. TypeScript and the v2 suite (334 tests) passed. The hosted
check confirmed a deliberately incomplete synthetic JPEG returned the image
error and created no record.

## Record library

Migration `0060_record_library` adds filenames, sizes, photo metadata and
an OCR lock. The patient can restore missing filenames by selecting local
originals. The browser sends the basename, size and SHA-256 digest. A
unique match in the current case is required. Existing names are preserved.

In **Records**, select **Read photos**, check the selection and choose
**Send to Gemini**. The production Web Worker verifies each stored image
and sends it to Gemini after checking patient access. The original stays
available. Open **Details** to see the selected date and excerpt,
compare them with the photo or save a correction. **From filename** identifies a fallback date for sorting.

Synthetic browser checks covered mobile and desktop layouts, searching,
filtering, report date sorting, protected photo previews and selecting an
excerpt from a finding. The v2 suite passed 340 tests including migration,
patient access, filename recovery and photo selection checks. Cloudflare
reported 100% traffic on the new Web version. A fresh private session
verified that recovered names and transcriptions persisted after sign-in,
thumbnails decoded and the original opened alongside the review workflow.

## Automatic dates and excerpts

Migration `0061_automatic_records` publishes a separate automatic decision
for eligible transcriptions. In production the patient's own TXT and
readable PDF uploads enter this step during ingestion. Photos enter it after
the patient authorizes transcription. The system chooses a labeled report
or issue date first, then the exam date. A single otherwise eligible printed
date appears as **In report**. When the only printed date is a receipt
date, **Received date** identifies it in the library and guide. Dates
taken from filenames only affect sorting.
A record without a usable source date stays searchable outside dated guides.

The selected excerpt is one contiguous span from the saved text. The
database checks the date and excerpt against the current revision before
updating the private snapshot. **Auto-selected** distinguishes these entries
from patient and helper confirmations. A saved correction, dispute or
withdrawal supersedes the automatic choice. Retry skips those records.
Selection does not share a copy or spend credits.

The v2 suite passed 345 tests. A synthetic guide published with automatic
attribution. Coverage includes duplicate resolution, access checks, source
offsets, exam dates, mixed calendars, correction, withdrawal and the
availability of earlier shared guides.

## Guideline analysis in Insights

Cloudflare published [the Insights change](https://github.com/guopengwei/polaris/commit/892da720a0b2c306b7364370b2e79504d272b41f)
to [NeoPolaris](https://neopolaris.dpath.ai/) on December 18 at 11:40:37 UTC.
This release updated V2 Web and its client assets only. The earlier table
records the original versions. Workflows, Ops and V1 did not change.

| Production Web | Value |
| --- | --- |
| Worker | `polaris-web` |
| Deployment | `fbe4b362-a567-4cbe-a341-144bd76da7f2` |
| Version at 100% traffic | `7052d892-d7e7-4c46-b938-7a4cbd82382f` |
| Previous version | `d8214b74-a7da-47c0-8a96-393ec7d6ef6f` |
| Local server bundle SHA-256 | `a9e6a471b77b25ad7192dfcf91f227c57c8e535d804645c8514b014b97478c46` |
| Local client bundle SHA-256 | `109b781946d4f21a66dcb708410d39b1e075c8ffde6b0cfba2f9b36fc20923c8` |

The database preflight matched all 62 migrations through
`0061_automatic_records` using read-only queries. No migration, secret or
route change was needed. The production build and upload dry run passed.
The uploaded version retained private mode and the live database, storage,
session and Gemini bindings. Cloudflare confirmed 100% traffic after deployment
and again on December 19 UTC.

The [patient guide](../product/insights.md) covers selection, topic matching
and consent. The V2 suite passed 352 tests. Seven catalog tests, TypeScript
and local browser checks also passed. Local checks used a synthetic excerpt
and covered saving a question, enlarged text and English, Chinese and Arabic.

A hosted patient session opened the 66-reference picker, selected Breast
Cancer, received a private, non-cacheable review and opened Biomarkers.
The page fit 390 and 1280 px widths. The Gemini send button was disabled
with no selected excerpts. A helper request using an unavailable snapshot
returned 404. Both test sessions signed out. The hosted checks did not
upload records, save questions or send excerpts to Gemini. Provider
responses and withdrawal during generation were tested locally with mocks.
