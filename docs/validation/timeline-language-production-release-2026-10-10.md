# Timeline language consistency — production release

Code commit: `6ef91192`, pushed to `origin/main`.

## Cause and change

All seven timeline entries inspected for the reported patient belonged to
English-language document jobs. One date-recovery job nevertheless generated a
Chinese title and description. Structured extraction explicitly added the
requested output language only for non-English languages; English and omitted
language requests received no such instruction. The timeline displayed stored
narrative verbatim.

A provider-boundary regression reproduced this omission for English and the
default language while the other 15 languages passed. Extraction now specifies
the output language for all 16 supported languages and explicitly distinguishes
it from the source document language.

For already-generated narrative, timeline metadata can retain language-specific
display translations. The read projection applies only a schema-valid derivative
whose original title and description exactly match the current source, and only
for the requested target language. Patient, managed-patient and support timeline
loaders resolve the account's effective AI language consistently. Classic and
enhanced timeline views label translated content with the existing localized
automated/unverified notice. The source document remains linked and available.

The reported existing entry received one English display translation through a
conditional metadata-only write. Its original Chinese title, description, date,
revision and clinical fields remained unchanged. The conditional write and
rollback were verified in SQLite first; production read-back confirmed source
and date preservation. No document reprocessing or clinical-date confirmation
was performed. The translation was authored by the coding assistant and is
marked automated/unverified, not clinician-verified.

Tests cover all language prompt variants, malformed/stale derivatives, matching
target language, unchanged stored source narrative and date provenance, and
existing patient-workspace authorization.

## Release verification

- Frozen install, lint, typechecking, production build and deployment graph dry run passed from a clean managed checkout.
- Full suite: **440 files passed, 2 skipped; 2,897 tests passed, 3 skipped**.
- No local `.dev.vars`; the documented exception verified required secret names across all 17 targets without copying secret values.
- All 19 production Workers deployed successfully; independent inventory verified every expected version at 100% traffic.
- Public/sign-in and document health returned 200; unauthenticated protected routes returned 401.
- Live `timeline-enj_QASe.js` matched the tested build byte-for-byte by SHA-256.
- Chrome verified seven English entries in the actual patient timeline, with the corrected title present, the Chinese title absent and the automated translation notice present in both classic and enhanced views.
- The metadata-only repair affected one row. Read-back verified the original title, description, clinical date and revision were preserved.
- No migrations, secret changes or Wrangler configuration changes were needed. Temporary source and repair SQL files were removed after verification.
- Local screenshot and release receipts: `.scratch/timeline-language-release-2026-10-09/`.

| Worker | Version at 100% |
| --- | --- |
| `polaris-ai` | `c8d04970-858c-41a7-9e5d-af8eba7cc13c` |
| `polaris-analytics` | `e1593337-e94d-4476-8d6b-22098dbdbe88` |
| `polaris-app` | `0ff9a827-0f05-4bea-92a3-29110f4b8b72` |
| `polaris-campaign-exports` | `f6d97e21-10cf-4211-a5ad-04d2213b9578` |
| `polaris-case-refresh` | `f66f6314-fa2d-4a9d-bd54-b721c1733b55` |
| `polaris-cleanup` | `0840238e-65ae-4da7-8aeb-485cd5906eed` |
| `polaris-cohort-matcher` | `48fa0653-3080-41c8-b437-9f1a8cfdd12a` |
| `polaris-deep-search` | `ce2d6e4e-a9a6-4f71-bc7a-a6d132ba6958` |
| `polaris-doc` | `48a08c91-a689-4544-a09f-5bd7febf7389` |
| `polaris-gemini-proxy` | `df296718-c5e2-4697-84cd-c0b91bf41b1f` |
| `polaris-guideline` | `c49053fb-97a6-4d7d-8a12-9d841a4a5366` |
| `polaris-molecular-tumor-board` | `231ec58d-9484-4b0c-8796-7ff0a828aed8` |
| `polaris-notifications` | `fdbbae04-74a9-4c63-822e-de3aa2d2a1ac` |
| `polaris-payments` | `8580cdf5-c918-4eb2-af81-a6db4dcd5645` |
| `polaris-payouts` | `f2e8d326-1533-49b1-8673-8d7f48d562df` |
| `polaris-pdf` | `9f4e0f25-d9ff-4bec-8635-9777508236ff` |
| `polaris-pro-reports` | `249f4b2c-d25b-402a-9ea5-7b3a9dc32ab0` |
| `polaris-second-opinion` | `c0076f86-c22f-4bd1-a7ad-2ee2627c6218` |
| `polaris-trial-matcher` | `81889631-b3eb-46d2-9887-906ccd3310bc` |
