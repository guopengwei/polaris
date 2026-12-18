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
| polaris-web | `d66b4f16-3fde-46ea-a4c4-5cd566016075` | `9541aed4bcd3b5eac02dbc93f936e9a7d6cb110977b24cf63f2d1773366e585a` |
| polaris-workflows | `996770d6-bd4b-4813-bda3-77476f18e6bc` | `fd60f6dae386a4cf87f430ad87502ae7614584f38d150933de1e2395957c4eb9` |
| polaris-ops | `6c5344aa-2c9c-48cd-8937-575eded91322` | `1f1afea08a61fd62f183fdff2fa88f7843be4ee4f9f2816a8439c5bffb11594f` |

## Operations

- D1 `polaris-v2-live-db` uses `POLARIS_V2_PRODUCTION_DATABASE_ID=b5ded65a-845b-4383-9c5f-bd21cd1bcfad`.
  All 60 migrations through `0059_visit_mail` were applied and the schema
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
record review and a guide made of confirmed excerpts. The existing guide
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
In Insights, enter a synthetic note or select a confirmed excerpt from a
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

The Web version in the table now serves all traffic. The deployment left
the database schema, workflow and operations workers unchanged.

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
text PDFs up to 4 MiB. No automatic reading of photos or scanned pages
was added.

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
