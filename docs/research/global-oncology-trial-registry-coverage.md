# Authoritative global oncology trial-registry coverage

**Research date:** 2026-08-13

**Question:** Which authoritative sources can support global discovery of
recruiting oncology trials, and what jurisdiction, record-scope, identity,
freshness, site/contact, access, and licensing constraints must a later source
strategy resolve?

## Executive conclusion

No single verified source is both globally authoritative and presently suitable
as Polaris's complete production feed.

- **Verified fact:** WHO ICTRP is the WHO-operated global aggregation layer. It
  currently receives data from 20 providers, applies WHO registry standards,
  and bridges records from different registries when their identifiers permit
  it. It is updated weekly. However, its public data terms prohibit marketing,
  promotional, or commercial use, while its partner web service is
  research-only, credentialed, potentially charged, and prohibits local
  storage. WHO also says its crawling service is unavailable. These constraints
  **Constraint inferred for Polaris:** these terms prevent assuming that ICTRP
  can be embedded in a commercial, persistent patient-matching product without
  written permission and legal review.
  ([WHO data providers](https://www.who.int/tools/clinical-trials-registry-platform/network/data-providers),
  [downloads and terms](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set/downloading-records-from-the-ictrp-database),
  [web-service terms](https://cdn.who.int/media/docs/default-source/medicines/regulatory-updates/gbt/2021-fair-pricing-forum/web_service_conditions_of_use6723ca30-e833-4d32-a20f-792cb1717352.pdf?sfvrsn=6d28f4a8_3),
  [current service status](https://www.who.int/tools/clinical-trials-registry-platform/data))
- **Verified fact:** ClinicalTrials.gov offers a documented REST API and
  structured study, site, site-status, contact, identifier, and geospatial
  fields, with database refreshes Monday through Friday. It contains studies
  conducted in the United States and many other countries, but its legal
  mandate is not worldwide. **Assessment:** this makes it the strongest
  immediately ingestible base source reviewed here, but not a complete global
  registry.
  ([API and refresh schedule](https://clinicaltrials.gov/data-about-studies/learn-about-api),
  [study schema](https://clinicaltrials.gov/data-api/about-api/study-data-structure),
  [scope and terms](https://clinicaltrials.gov/about-site/terms-conditions),
  [U.S. reporting scope](https://clinicaltrials.gov/policy/fdaaa-801-final-rule))
- **Verified fact:** CTIS is the regulatory system for medicinal-product trials
  in the EU/EEA under the Clinical Trials Regulation. Its public
  portal exposes country/site/contact information, CSV result download, full
  per-trial HTML/PDF download, and RSS search subscriptions. The reviewed
  official public documentation does not publish a supported bulk API or a
  source-record update-latency service level. Trials initiated under the former
  Directive remain in the EU Clinical Trials Register, while ongoing EU/EEA
  trials had to transition to CTIS by 31 January 2025. **Assessment:** this
  makes CTIS the jurisdiction-native source to evaluate for current EU/EEA
  medicinal-product trial discovery, subject to resolving automation and reuse
  terms.
  ([CTIS scope](https://www.ema.europa.eu/en/human-regulatory-overview/research-development/clinical-trials-human-medicines/clinical-trials-information-system),
  [portal downloads and contacts](https://euclinicaltrials.eu/search-tips-and-guidance/?lang=en),
  [transition and legacy scope](https://www.ema.europa.eu/en/human-regulatory-overview/research-development/clinical-trials-human-medicines/clinical-trials-regulation))

**Recommendation:** Define global discovery as a *federation of versioned
registry records*, not a replacement of ClinicalTrials.gov with a global API.
Retain ClinicalTrials.gov as the initial operational feed; validate direct CTIS
and ISRCTN adapters next; use ICTRP as the coverage authority and
cross-registration reference only after its intended use, storage, and
commercial permissions are resolved in writing. Add other WHO primary
registries according to patient jurisdictions and measured coverage gaps.

## What “authoritative global coverage” means

### Policy boundary

**Verified facts:**

- WHO defines a clinical trial for registration as a study that prospectively
  assigns people to health-related interventions, including drugs, biologics,
  surgery, radiology, devices, behavioral and process-of-care interventions;
  the definition includes phases I-IV. ICTRP is an aggregator, not a registry
  in which a sponsor can register a trial.
  ([WHO ICTRP](https://www.who.int/tools/clinical-trials-registry-platform/data))
- ICMJE accepts prospective registration in a WHO primary registry containing
  the 24-item WHO Trial Registration Data Set (TRDS), or in
  ClinicalTrials.gov. Those registries are expected to be publicly searchable
  without charge, open to registrants, not-for-profit, and to validate
  registration data. ICMJE explicitly warns that hidden records, including
  non-public CTIS phase-I records, are not adequate registration.
  ([ICMJE registration policy](https://www.icmje.org/recommendations/browse/publishing-and-editorial-issues/clinical-trial-registration.html))
- WHO primary registries must have at least a national or multi-country regional
  remit, submit the WHO TRDS for all records to the central repository in
  English, preserve registered trials, maintain an audit trail, and facilitate
  linking of cross-registered trials through secondary identifiers.
  ([WHO Registry Criteria](https://www.who.int/tools/clinical-trials-registry-platform/network/registry-criteria))

**Inference for Polaris:** “Authoritative” should mean that a record comes from
ClinicalTrials.gov, CTIS/EU-CTR, or a registry/data provider recognized by the
WHO network—not that ICTRP's aggregate is necessarily the most current or most
detailed representation. Registry recognition establishes provenance and a
minimum data standard; it does not establish patient eligibility, recruiting
availability, completeness, or freshness.

### Current WHO coverage set

**Verified fact:** WHO currently lists 18 primary registries, and the following
20 ICTRP data providers:
ANZCTR, ReBec (Brazil), ChiCTR (China), CRiS (Republic of Korea),
ClinicalTrials.gov, CTIS, CTRI (India), RPCEC (Cuba), EU-CTR, DRKS (Germany),
IRCT (Iran), ISRCTN, ITMCTR, JPRN/jRCT (Japan), LBCTR (Lebanon), OMON
(Netherlands), PACTR (Pan-Africa), REPEC (Peru), SLCTR (Sri Lanka), and TCTR
(Thailand). ClinicalTrials.gov and OMON are data providers but are not in the
current 18-member primary-registry list. The provider list is a coverage
authority, not a statement that every country legally requires registration or
that every record is unique, current,
complete, or ingestible under common terms.
([WHO data providers](https://www.who.int/tools/clinical-trials-registry-platform/network/data-providers),
[WHO primary registries](https://www.who.int/tools/clinical-trials-registry-platform/network/primary-registries))

**Recommendation:** Store this provider list as versioned coverage metadata,
not hard-coded product truth. Recheck it during each source-policy review,
because registries and providers can join, transition, or cease operating.

## Source comparison

| Source | Jurisdiction and record scope | Identifiers and cross-registration | Freshness | Sites and contacts | Access, availability, and use constraints |
| --- | --- | --- | --- | --- | --- |
| **WHO ICTRP** | Global aggregation of records supplied by registries conforming to WHO standards. Its registration policy covers interventional trials; the portal also exposes records/results fields received from providers. ([portal](https://www.who.int/tools/clinical-trials-registry-platform/the-ictrp-search-portal), [TRDS](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set)) | TRDS requires a primary-registry ID and permits unlimited secondary IDs, including other registry numbers, sponsor/protocol IDs, regulatory IDs, and UTN. ICTRP groups records by matching main IDs to secondary IDs. ([TRDS identifiers](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set), [bridging behavior](https://trialsearch.who.int/ICTRP_Revisions_document.pdf?ua=1)) | WHO says ICTRP is updated weekly. It does not guarantee that underlying records are complete, accurate, reliable, or current. ([downloads and terms](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set/downloading-records-from-the-ictrp-database), [web-service terms](https://cdn.who.int/media/docs/default-source/medicines/regulatory-updates/gbt/2021-fair-pricing-forum/web_service_conditions_of_use6723ca30-e833-4d32-a20f-792cb1717352.pdf?sfvrsn=6d28f4a8_3)) | **Schema finding:** TRDS has structured countries of recruitment and trial-level public/scientific contacts, but it does **not** require individual recruiting sites, site-level status, or site-specific contacts. ([TRDS items 7, 8, 11, 18](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set)) | Search results can be downloaded as CSV/XML without charge. Download terms prohibit marketing/promotional/commercial use. The partner XML service is research-only, credentialed, may cost money, and prohibits local storage; crawling is unavailable. ([download terms](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set/downloading-records-from-the-ictrp-database), [web-service terms](https://cdn.who.int/media/docs/default-source/medicines/regulatory-updates/gbt/2021-fair-pricing-forum/web_service_conditions_of_use6723ca30-e833-4d32-a20f-792cb1717352.pdf?sfvrsn=6d28f4a8_3), [status](https://www.who.int/tools/clinical-trials-registry-platform/data)) |
| **ClinicalTrials.gov** | U.S. federal rules require specified FDA-regulated drug/biologic/device trials with a U.S. site, FDA application/exemption, or U.S.-manufactured export; the registry also accepts international and voluntary records. It includes interventional, observational/patient-registry, and expanded-access records. ([legal scope](https://clinicaltrials.gov/policy/fdaaa-801-final-rule), [study types](https://clinicaltrials.gov/submit-studies/prs-help/how-register-study)) | NCT is the registry ID. The schema includes organization IDs, secondary registry/funder/protocol IDs, and obsolete/duplicate NCT aliases; search supports all of them. ([schema](https://clinicaltrials.gov/data-api/about-api/study-data-structure), [search areas](https://clinicaltrials.gov/data-api/about-api/search-areas)) | Database refresh is daily Monday-Friday, generally by 09:00 ET. Responsible parties should update recruitment/site status and completion changes within 30 days, but other amendments may be updated only every 12 months. Thus API freshness is not source-event freshness. ([API schedule](https://clinicaltrials.gov/data-about-studies/learn-about-api), [update duties](https://clinicaltrials.gov/submit-studies/prs-help/how-edit-record)) | The API models central contacts and structured locations with facility, site status, city/state/postcode/country, country code, geolocation, and site contacts including phone/email. Fields can still be absent. ([study schema](https://clinicaltrials.gov/data-api/about-api/study-data-structure)) | Public, documented OpenAPI/REST interface and downloads; no charge. Reuse requires attribution, the ClinicalTrials.gov processing date, freshness, and disclosure of modifications. Extracted email addresses cannot be used for marketing; international and third-party copyright caveats apply. ([API](https://clinicaltrials.gov/data-about-studies/learn-about-api), [terms](https://clinicaltrials.gov/about-site/terms-conditions)) |
| **CTIS** | Regulatory system for medicinal-product clinical trials conducted in EU/EEA countries under Regulation (EU) 536/2014. All new applications have used CTIS since 31 January 2023; continuing Directive trials had to transition by 31 January 2025. It is not a registry for all observational, device, behavioral, or surgical research. ([CTIS](https://www.ema.europa.eu/en/human-regulatory-overview/research-development/clinical-trials-human-medicines/clinical-trials-information-system), [Regulation transition](https://www.ema.europa.eu/en/human-regulatory-overview/research-development/clinical-trials-human-medicines/clinical-trials-regulation)) | Public records have an EU clinical-trial number. ([public fields](https://www.ema.europa.eu/en/human-regulatory-overview/research-development/clinical-trials-human-medicines/clinical-trials-information-system)) **Recommendation:** retain secondary IDs when present; do not infer cross-registry equivalence from title alone. ([WHO identification problem](https://www.who.int/tools/clinical-trials-registry-platform/unambiguous-trial-identification)) | Information is published after the EU/EEA scientific/regulatory assessment and authorization decision; some publication timelines vary by trial category/phase. No public source-record latency SLA was identified in the reviewed official materials. ([full-trial publication guidance](https://www.ema.europa.eu/system/files/documents/other/ctis-public-portal-full-trial-information-en_0.pdf)) | The public portal has countries, specific sites, participant counts, sponsor/public/scientific contact points, and the main healthcare-professional contact for a site. ([locations and contacts](https://www.ema.europa.eu/en/documents/other/clinical-trial-information-system-ctis-public-portal-locations-contact-points_en.pdf), [search guidance](https://euclinicaltrials.eu/search-tips-and-guidance/?lang=en)) | Public search, CSV results, per-trial HTML/PDF package, and RSS are documented. The reviewed public documentation did not identify a supported bulk public API or explicit database-reuse licence. Some information can be withheld to protect personal data, commercially confidential information, regulatory communications, or supervision. ([search/download](https://euclinicaltrials.eu/search-tips-and-guidance/?lang=en), [transparency boundary](https://www.ema.europa.eu/en/human-regulatory-overview/research-development/clinical-trials-human-medicines/clinical-trials-information-system)) |
| **EU Clinical Trials Register (legacy)** | EudraCT/EU-CTR covers Directive-era interventional medicine trials: public EU/EEA adult phase II-IV records and pediatric/PIP trials, including specified third-country pediatric trials. It remains the public historical source for trials initiated before CTIS. ([EMA legacy scope](https://www.ema.europa.eu/en/human-regulatory-overview/research-development/clinical-trials-human-medicines)) | EudraCT numbers identify records. ([EMA legacy scope](https://www.ema.europa.eu/en/human-regulatory-overview/research-development/clinical-trials-human-medicines)) **Recommendation:** preserve and link them to any transitioned CTIS/other registry IDs rather than treating the systems as disjoint trials. | Status/results can still be uploaded for existing EudraCT trials, but all ongoing EU/EEA trials were required to be recorded in CTIS by 31 January 2025. ([EMA transition](https://www.ema.europa.eu/en/human-regulatory-overview/research-development/clinical-trials-human-medicines)) | **Assessment:** the public legacy subset is less suitable than CTIS for current site-level recruiting actionability. | **Recommendation:** use for historical completeness and lineage, not as the sole current EU discovery feed. |
| **ISRCTN** | International WHO primary registry accepting proposed, ongoing, or completed clinical research studies; scope extends beyond randomized trials to studies evaluating health interventions. ([about](https://www.isrctn.com/page/about), [terms](https://www.isrctn.com/page/terms)) | Every record has an ISRCTN; WHO-format API output and cross-registry fields can support identifier reconciliation. ([API documentation](https://www.isrctn.com/editorial/retrieveFile/81786542-9920-48a0-8fce-09f8428ab843/37855)) | Records expose `lastEdited`; ISRCTN sends weekly data feeds to ICTRP. No registry-wide public update SLA was identified. ([API documentation](https://www.isrctn.com/editorial/retrieveFile/81786542-9920-48a0-8fce-09f8428ab843/37855), [ICTRP feed](https://www.isrctn.com/page/faqs)) | The default XML can include structured registration details but may redact phone/email when a trialist keeps them private. Countries are queryable; site completeness requires measurement. ([API formats](https://www.isrctn.com/editorial/retrieveFile/81786542-9920-48a0-8fce-09f8428ab843/37855)) | Public XML API needs no key; CSV export is available. Contributors' narrative content is CC BY and post-2019 metadata is CC0; batch users are asked to query sequentially and split large jobs. ([API](https://www.isrctn.com/editorial/retrieveFile/81786542-9920-48a0-8fce-09f8428ab843/37855), [licensing](https://www.isrctn.com/page/faqs)) |
| **Other WHO primary registries** | Together provide national/regional coverage omitted by a U.S./EU-only strategy, including China, India, Japan, Korea, Australia/New Zealand, Africa, Latin America, the Middle East, and Southeast Asia. Their common minimum is WHO registry criteria/TRDS, not a common product API. ([provider list](https://www.who.int/tools/clinical-trials-registry-platform/network/data-providers), [criteria](https://www.who.int/tools/clinical-trials-registry-platform/network/registry-criteria)) | They must issue a primary ID and facilitate bridging through secondary registry identifiers/UTN. ([criteria](https://www.who.int/tools/clinical-trials-registry-platform/network/registry-criteria), [TRDS](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set)) **Operational inference:** identifier completion can vary. | Provider-to-ICTRP aggregation adds a weekly portal layer after the provider's own submission/review/update path. WHO standards require data-provider updates on an agreed schedule at least monthly, so a weekly portal refresh does not mean every source was refreshed that week. ([WHO international standards](https://iris.who.int/bitstream/handle/10665/274994/9789241514743-eng.pdf?ua=1)) | WHO membership guarantees only recruitment countries and trial-level contacts in the TRDS, not complete structured recruiting sites/site contacts. ([TRDS](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set)) | **Constraint:** access methods, schemas, rate limits, language, terms, and availability must be verified registry by registry. WHO membership does not grant Polaris a uniform reuse licence or API. |

## Identity and duplicate handling

**Verified facts:** A single multinational trial can be registered in more than
one registry, records can disagree, and one copy can be newer than another.
WHO bridges records by matching a primary identifier in one record to a
secondary identifier in another. That method works only when identifiers were
entered.
([WHO unambiguous identification](https://www.who.int/tools/clinical-trials-registry-platform/unambiguous-trial-identification),
[ICTRP bridging implementation](https://trialsearch.who.int/ICTRP_Revisions_document.pdf?ua=1))

**Recommendations:**

1. Model a `Trial` cluster separately from immutable `RegistryRecord`
   snapshots. A record key is `(registry, primary_registry_id)`; never rewrite
   an NCT, EU CT, ISRCTN, jRCT, or other source record into another registry's
   schema without preserving its origin.
2. Create deterministic identity edges from explicit secondary registry IDs,
   UTN, sponsor protocol IDs plus sponsor, and source-declared aliases. Preserve
   the evidence and confidence for every edge.
3. Treat title/sponsor/intervention similarity only as a review queue, never an
   automatic merge. Do not destructively choose a “winning” record: preserve
   record-specific status, sites, criteria, `last_updated_at`, retrieval time,
   and source URL.
4. Resolve display values by field-specific policy. For example, use the newest
   authoritative site status for its own jurisdiction while showing conflicts;
   do not assume the newest timestamp makes every field clinically superior.

## Oncology and patient-actionability gaps

**Verified facts:** WHO's minimum dataset has free-text health conditions,
interventions, eligibility criteria, overall recruitment status, and countries
of recruitment. It does not define an oncology-specific disease taxonomy,
biomarker model, site-level recruitment status, or site contact schema.
ClinicalTrials.gov has richer structured locations/status/contact fields, while
the ICTRP standard search applies UMLS synonyms to its broad text search.
([WHO TRDS](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set),
[ClinicalTrials.gov schema](https://clinicaltrials.gov/data-api/about-api/study-data-structure),
[ICTRP search behavior](https://www.who.int/tools/clinical-trials-registry-platform/the-ictrp-search-portal/search-tips))

**Recommendations:**

- Use registry-specific high-recall oncology retrieval and retain original
  condition/intervention text. A later normalization layer may add cancer type,
  histology, stage, biomarker, mechanism, and intervention tags, but normalized
  tags must not become irreversible discovery exclusions.
- Separate `overall_recruitment_status` from per-country and per-site status.
  A globally “recruiting” trial with no verified recruiting site near the
  patient is not locally actionable.
- Track contact completeness and freshness independently. A published contact
  is not evidence that a site is accepting referrals; Polaris should label it
  as registry-provided and provide its source/update date.
- Preserve source language plus the provider's English ICTRP representation.
  WHO says ICTRP data are available in English while several registry sites
  support local-language records; translation must be an attributed derivative,
  not replacement source text.
  ([ICTRP language behavior](https://www.who.int/tools/clinical-trials-registry-platform/the-ictrp-search-portal))

## Concrete constraints for the later source strategy

These are recommendations derived from the verified evidence above.

### Source-admission gate

No source may enter production until the owner, jurisdiction/scope, supported
access method, schema/version behavior, update semantics, rate limits,
availability expectations, attribution, storage, redistribution, commercial-use
rights, contact-data restrictions, and termination behavior are recorded and
approved. “Publicly searchable” is not equivalent to “licensed for persistent
commercial ingestion.”

### Proposed rollout order

1. **Base feed — ClinicalTrials.gov:** retain its official API for broad
   international coverage and rich sites/contacts. Record the API
   `dataTimestamp`, source record timestamps, retrieval time, query, and schema
   version on every snapshot.
2. **Direct EU feed — CTIS:** prototype a direct adapter because CTIS is the
   regulatory authority and has richer EU/EEA site/contact information. Before
   production, obtain a supported automation route and written clarification of
   data-reuse/commercial terms. Use EU-CTR only for historical/lineage gaps.
3. **Direct international feed — ISRCTN:** validate its documented no-key XML
   API, incremental `lastEdited` retrieval, site/contact completeness, and
   CC-BY/CC0 attribution path. Respect its sequential batch guidance.
4. **Global coverage audit — ICTRP:** use manual/research access to measure
   recall gaps and cross-registration links. Do not persist or commercially
   serve ICTRP web-service data under the currently published partner terms.
   Seek written WHO permission or a compatible agreement before proposing it as
   a production feed.
5. **Gap-driven primary-registry adapters:** prioritize additional WHO sources
   only after measuring unique recruiting oncology records by patient geography,
   site/actionability completeness, overlap, latency, and adapter/legal cost.
   Likely evaluation cohorts include China, India, Japan, Korea,
   Australia/New Zealand, Pan-Africa, and Latin America, but this is not a final
   priority order without product-market and coverage measurements.

### Freshness and failure semantics

- Ingestion success is not freshness. Keep `source_last_updated_at`,
  `source_processed_at` (when supplied), `retrieved_at`, adapter version, and a
  content hash separately.
- Define source-specific stale thresholds from observed and promised latency;
  do not impose ClinicalTrials.gov's weekday refresh schedule on weekly ICTRP
  data or on sources with no stated SLA.
- Fail visibly per source. A ClinicalTrials.gov success plus CTIS failure is
  partial coverage, not a successful “global search.” Display coverage time,
  sources queried, failures, and last successful sync.
- Re-check recruitment and contacts before producing a discussion packet, and
  never convert overall registry status into confirmed site availability.

## Decision-ready answer

Global oncology discovery is feasible only as a governed federation. The
authoritative global coverage universe is the current WHO ICTRP provider set;
the immediately usable engineering base is ClinicalTrials.gov; CTIS and
ISRCTN are the best evidenced next direct adapters. WHO ICTRP is valuable for
coverage audits and explicit duplicate bridges, but its published commercial,
storage, credential, and availability constraints block treating it as the
production aggregation API today. The later source-strategy ticket must
therefore select adapters under a source-admission/legal gate, define measured
jurisdictional recall targets, and use provenance-preserving trial clusters
rather than one flattened global record.
