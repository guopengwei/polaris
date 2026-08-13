# Oncology trial terminology and structured registry fields

Research date: 2026-08-13

## Question

What is the authoritative structured representation for oncology disease and
subtype, biomarkers, intervention and mechanism, phase, sites, remote
participation, contacts, and protocol freshness? Which facts are supplied as
structured registry data, which require terminology mapping, and which are
unavailable or unreliable?

## Answer in brief

There is no single globally complete representation. ClinicalTrials.gov should
remain the authoritative source for what its registrant published; NCI
Thesaurus (NCIt) should be Polaris's canonical oncology terminology; and every
normalization must remain an annotation linked to the raw registry assertion.
NCI's Clinical Trials Reporting Program (CTRP) can provide valuable curated
NCIt disease, biomarker, and intervention enrichment, but only for the NCI-funded
corpus that CTRP covers. This is a source supplement, not a replacement for a
global registry record. These conclusions follow from the official
[ClinicalTrials.gov study schema](https://clinicaltrials.gov/data-api/about-api/study-data-structure),
[NCI CTRP scope](https://www.cancer.gov/about-nci/organization/ccct/ctrp), and
[NCI terminology catalogue](https://www.cancer.gov/about-nci/organization/cbiit/vocabulary).

ClinicalTrials.gov has direct structured fields for phase, broad intervention
type, intervention identity and arm links, site recruitment status and coarse
geography, central and site contacts, and record dates. Disease names are
registrant-supplied strings, while MeSH concepts in the API's derived section
are search annotations derived from those strings. The schema has no dedicated
biomarker, molecular variant, mechanism-of-action, remote-participation, or
contact-verification field. Absence of any of those facts must therefore remain
`unknown`, not `false`; a text-derived assertion must be labeled as derived and
retain its exact evidence. The field inventory is verifiable in the
[official API model](https://clinicaltrials.gov/api/v2/studies/metadata) and the
[protocol data-element definitions](https://clinicaltrials.gov/policy/protocol-definitions).

The registries themselves are not clinical verification authorities. Sponsors
or investigators supply ClinicalTrials.gov content and remain responsible for
its accuracy; NLM checks for apparent errors or inconsistencies, not the safety
or science of every study. Polaris must call the data “registry-reported,” not
“verified,” except where it describes the registry's specific Record
Verification Date field. This distinction is stated in the
[ClinicalTrials.gov disclaimer](https://clinicaltrials.gov/about-site/disclaimer).

## Availability and authority matrix

| Domain | Structured registry fact | Terminology or enrichment | Unavailable or unreliable | Polaris representation |
| --- | --- | --- | --- | --- |
| Disease | ClinicalTrials.gov `protocolSection.conditionsModule.conditions[]` and `keywords[]` are submitted text fields. Submitters are asked to use MeSH or a vocabulary mapped to MeSH where available, but no code is submitted in these fields. [Definitions](https://clinicaltrials.gov/policy/protocol-definitions#PrimaryCondition) | `derivedSection.conditionBrowseModule` supplies derived MeSH IDs, headings, ancestors, and browse topics. NCI CTS exposes curated `diseases[]` with NCIt code, name, parent, synonym, lead-disease flag, and `maintype`/`subtype`/`stage`/`grade` classifications for its corpus. [ClinicalTrials.gov model](https://clinicaltrials.gov/data-api/about-api/study-data-structure) [NCI CTS schema](https://clinicaltrialsapi.cancer.gov/api/v2/docs/trial.json) | ClinicalTrials.gov does not directly distinguish primary cancer, histology, stage, or grade. A derived MeSH topic does not prove the registrant asserted a specific oncology subtype. | Preserve each submitted string; add versioned NCIt mappings as separate assertions with mapping provenance and relationship. Store site, histology, stage, grade, and molecular phenotype as separate facets rather than one concatenated diagnosis. |
| Biomarker | ClinicalTrials.gov has no biomarker object; requirements normally occur inside free-text eligibility criteria, descriptions, titles, or outcomes. Its structured eligibility fields cover age, sex, and healthy-volunteer status, not biomarker logic. [ClinicalTrials.gov model](https://clinicaltrials.gov/data-api/about-api/study-data-structure) | NCI CTS has structured `biomarkers[]` with NCIt identifier, name, synonyms, hierarchy, semantic type, inclusion/exclusion criterion, and assay purpose for CTRP trials. [NCI CTS developer guide](https://clinicaltrialsapi.cancer.gov/developer-guide) [NCI CTRP](https://www.cancer.gov/about-nci/organization/ccct/ctrp) | A biomarker tag alone does not encode specimen, analytic method, threshold, value/polarity, or full criterion logic. NCI CTS coverage is not global. | Represent a biomarker **requirement**, not just a tag: coded entity, required/forbidden state, specimen, method, comparator, threshold/unit, criterion scope, and exact evidence. Missing pieces stay unknown. |
| Intervention | ClinicalTrials.gov structures `interventions[]` with broad enum type, name, description, other names, and arm labels; arm groups separately hold label, type, description, and intervention cross-references. [ClinicalTrials.gov model](https://clinicaltrials.gov/data-api/about-api/study-data-structure) | Derived intervention MeSH annotations support retrieval. NCI CTS arm interventions include NCIt code, name, synonyms, parents, type, and category for covered trials. [NCI CTS schema](https://clinicaltrialsapi.cancer.gov/api/v2/docs/trial.json) | The broad registry `InterventionType` enum is not a therapy mechanism or canonical agent identity. Names may be codes, combinations, brands, or free text. | Preserve the registry intervention and arm topology; attach zero or more coded agent/modality annotations. Never force a combination into one mutually exclusive therapy bucket. |
| Mechanism | No dedicated ClinicalTrials.gov or NCI CTS trial-schema field represents mechanism of action. [ClinicalTrials.gov model](https://clinicaltrials.gov/data-api/about-api/study-data-structure) [NCI CTS schema](https://clinicaltrialsapi.cancer.gov/api/v2/docs/trial.json) | NCIt/NCI Drug Dictionary can supply curated oncology agent concepts and descriptions; MED-RT supplies formal medication mechanism-of-action and physiologic-effect classifications where an agent is covered. [NCI Drug Dictionary](https://www.cancer.gov/publications/dictionaries/cancer-drug) [NCI EVS](https://evs.nci.nih.gov/evs-download/metathesaurus-downloads) | Registry prose can be incomplete or investigational; mapping a name to a known agent does not prove that a protocol is testing every known mechanism. | Model mechanism as a many-valued annotation with agent/target, terminology code and version, evidence source, and derivation method. Permit `unknown`; never derive mechanism from `InterventionType`. |
| Phase | ClinicalTrials.gov `designModule.phases[]` is an enum array: `EARLY_PHASE1`, `PHASE1`, `PHASE2`, `PHASE3`, `PHASE4`, or `NA`; it may be missing and can contain combined adjacent phases. [Enum endpoint](https://clinicaltrials.gov/api/v2/studies/enums) [Definitions](https://clinicaltrials.gov/policy/protocol-definitions#StudyPhase) | WHO's minimum Trial Registration Data Set also includes phase when applicable. [WHO TRDS](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set) | `NA` and missing have different meanings. “Phase I/II” cannot safely be reduced to the highest phase. | Preserve the source array and source vocabulary exactly; optionally map each value to versioned CDISC/NCIt phase concepts for cross-registry display. |
| Sites | ClinicalTrials.gov structures each location's facility, recruitment status, city, state/province, postal code, country, contacts, and a generated geopoint. [ClinicalTrials.gov model](https://clinicaltrials.gov/data-api/about-api/study-data-structure) | NCI CTS adds street-address fields, coordinates, family/organization, site recruitment status, and recruitment-status date for covered trials. [NCI CTS schema](https://clinicaltrialsapi.cancer.gov/api/v2/docs/trial.json) | The ClinicalTrials.gov geopoint is functionally derived from city/state/country, not asserted as a facility entrance. The WHO minimum is only countries of recruitment, not sites. [WHO TRDS](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set) | Store per-site source fields and status. Keep source coordinates distinct from independently geocoded facility coordinates, with precision and geocoder provenance. Do not calculate patient distance to a city centroid as though it were the site. |
| Remote participation | Neither the ClinicalTrials.gov study schema nor the WHO TRDS contains a dedicated remote/decentralized/hybrid-participation field. [ClinicalTrials.gov model](https://clinicaltrials.gov/data-api/about-api/study-data-structure) [WHO TRDS](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set) | Protocol or registry prose may be extracted into a derived assertion; a future registry-specific structured field can be retained as source-specific data. | No locations, a facility named “Remote,” a telehealth intervention, or a remote outcome measure does not establish that an oncology participant can enroll remotely or avoid travel. | Use `yes | no | unknown`, plus participation scope (consent, screening, treatment, monitoring, follow-up), residual in-person requirements, evidence text/path, extraction method, and review status. Default to `unknown`. |
| Contacts | ClinicalTrials.gov structures central and per-location contact name/role/phone/email. Its submission rules allow a central or site contact and distinguish study officials from enrollment contacts. [Definitions](https://clinicaltrials.gov/policy/protocol-definitions#OverallStudyContact) | WHO requires public and scientific query contacts and recommends functional/institutional contact information. [WHO TRDS](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set) | There is no contact-specific verification timestamp or guarantee that a published phone/email still works. A record update date applies to the whole record. | Preserve the contact exactly as published, its scope and site link, and the containing source snapshot. Record independent reachability checks separately as `contact_checked_at`, method, outcome, and checker; never overwrite registry history. |
| Protocol freshness | ClinicalTrials.gov exposes Record Verification Date, first/last submission dates, first/last posted dates, and a dataset-level `dataTimestamp`; current data are refreshed on weekdays. [Model](https://clinicaltrials.gov/data-api/about-api/study-data-structure) [API schedule](https://clinicaltrials.gov/data-api/api) [Version endpoint](https://clinicaltrials.gov/api/v2/version) | NCI CTS exposes `record_verification_date` but explicitly says no single underlying “modified” field exists; verification means an auditor looked at a record, not necessarily that it changed. [NCI CTS Swagger](https://clinicaltrialsapi.cancer.gov/doc) | “Last updated” is not a protocol version, contact check, or proof that every site is current. The current ClinicalTrials.gov study JSON does not supply a content digest. | Bind every assessment to the retrieved source payload: registry ID, retrieval time, dataset timestamp, submitted/posted/verified dates, and a Polaris-computed content digest. Reassess on digest/status changes and display staleness separately from retrieval freshness. |

## Recommended canonical terminology

### Disease and subtype

**Verified facts.** NCIt is NCI's core reference terminology and biomedical
ontology. NCI publishes it monthly and its coverage includes cancers, related
diseases, single agents, combination therapies, and inter-concept
relationships. CTRP's terminology specifically covers diseases, drugs,
interventions, biomarkers, and demographics for cancer-trial abstraction and
search. [NCI vocabulary](https://www.cancer.gov/about-nci/organization/cbiit/vocabulary)

**Recommendation.** Use NCIt concept codes as Polaris's canonical oncology
semantic layer. Preserve any source-supplied MeSH, SNOMED CT, ICD-O, or other
code as an additional coding, not as a lossy replacement. NCI publishes
ICD-O-to-NCIt maps, but describes them as simple synonymy mappings and notes
that more specific bi-axial cancer mappings are still being extended; Polaris
must therefore retain the mapping relation and original code.
[NCI ICD-O/NCIt mapping documentation](https://evs.nci.nih.gov/ftp1/NCI_Thesaurus/Mappings/ICD-O-3_Mappings/About.html)

MeSH remains useful for discovery because it is NLM's hierarchical vocabulary
for indexing, cataloguing, and retrieval, and ClinicalTrials.gov publishes its
derived MeSH annotations. It is not the canonical ontology for exact oncology
phenotyping. [NLM MeSH purpose](https://www.nlm.nih.gov/mesh/intro_preface.html)

Each normalized disease facet should carry:

```text
facet: primary_disease | anatomic_site | histology | stage | grade |
       molecular_phenotype
source_text, source_path, source_registry, source_record_id
code_system, code, preferred_label, terminology_version
mapping_method: source_supplied | source_enrichment | curated_crosswalk |
                human | model
mapping_relation: exact | broader | narrower | related | unmapped
evidence, reviewed_by, reviewed_at
```

The mapping relation is essential. A broad registry term such as “solid tumor”
must not silently become a narrower cancer subtype, and one string may require
multiple facets or remain unmapped.

### Biomarkers and molecular findings

**Verified facts.** FDA's BEST terminology defines a biomarker as a measured
characteristic and says a full biomarker description includes its name,
source/matrix, measurable characteristic, and analytic method. This makes a
bare gene or protein tag insufficient for an eligibility requirement.
[FDA biomarker terminology](https://www.fda.gov/drugs/biomarker-qualification-program/about-biomarkers-and-qualification)

LOINC identifies tests, measurements, and observations; it is appropriate for
an explicitly named assay or observable, not as the sole identifier for a gene,
variant, or eligibility rule. [LOINC scope](https://loinc.org/about/)
HGNC assigns each human gene a stable HGNC ID even if its approved symbol
changes. [HGNC symbol guidance](https://hgnc.genenames.org/help/symbol-report/index.html)

**Recommendation.** Prefer NCIt for the oncology biomarker or molecular-
abnormality concept, add an HGNC ID for a named gene, add an HGVS expression
and reference sequence when the criterion names a sequence variant, and add a
LOINC code only when the registry/protocol identifies a corresponding test or
observation. HL7's genomics model likewise separates HGVS variant nomenclature,
variant identifiers, and LOINC observation identifiers.
[HL7 genetic-variant model](https://www.hl7.org/fhir/R4/extension-observation-geneticsvariant.html)

Minimum requirement shape:

```text
criterion_scope: inclusion | exclusion | stratification | other
biomarker: { ncit_code, label }
gene: { hgnc_id, symbol }?                 # only if explicit
variant: { hgvs, reference_sequence }?     # only if explicit
observed_state: positive | negative | wild_type | altered | expression |
                numeric | other | unknown
test: { loinc_code, label }?
specimen, analytic_method, comparator, threshold, unit
source_text, source_path, extraction_method, extraction_model_version
mapping_status, human_review_status
```

Do not turn missing assay, threshold, or polarity into a positive match. NCI
CTS biomarker objects should be imported with `mapping_method:
source_enrichment` and the NCI/CTRP source recorded, because their presence is
structured enrichment but not part of the ClinicalTrials.gov source payload.

### Interventions and mechanisms

**Verified facts.** ClinicalTrials.gov's intervention types are broad registry
categories (drug, biological, radiation, procedure, device, behavioral, and
others), while NCI provides cancer-agent synonyms and technical descriptions
through the NCI Drug Dictionary. MED-RT provides formal pharmacologic
classifications including mechanism of action and physiologic effect.
[ClinicalTrials.gov intervention definitions](https://clinicaltrials.gov/policy/protocol-definitions#InterventionType)
[NCI terminology resources](https://evs.nci.nih.gov/evs-download/metathesaurus-downloads)

**Recommendation.** Keep three distinct layers:

1. The registry arm and intervention record, unchanged.
2. Normalized intervention identities and modalities, usually NCIt for
   oncology agents and regimens.
3. Zero or more curated mechanism/target annotations from NCIt, NCI Drug
   Dictionary, or MED-RT, each with terminology version and evidence.

Mechanisms are many-to-many. “Immunotherapy,” “targeted therapy,” and “drug”
are useful exploration tags but are not mechanism assertions and must not be
mutually exclusive primary categories.

## Cross-registry rules

WHO's current Trial Registration Data Set establishes a global minimum of 24
items. It covers identifiers, public/scientific contacts, countries of
recruitment, conditions, arm interventions, eligibility text, study design and
phase, recruitment status, and dates, but not coded oncology subtype,
biomarker requirements, per-site records, mechanism, or remote participation.
[WHO TRDS 1.3.1](https://www.who.int/tools/clinical-trials-registry-platform/network/who-data-set)

Therefore a global adapter must publish capability and missingness per source:

```text
field_status: source_structured | terminology_mapped | text_derived |
              unavailable | withheld | not_applicable
```

`unavailable`, `withheld`, `not_applicable`, and an empty value are not
interchangeable. Cross-registry normalization must also retain primary and
secondary registry identifiers so duplicate records can be linked without
merging conflicting source assertions. WHO requires registries to support
secondary identifiers for retrospective linking of duplicate registrations.
[WHO registry criteria](https://www.who.int/tools/clinical-trials-registry-platform/network/registry-criteria)

## Freshness policy

**Verified facts.** ClinicalTrials.gov requires recruitment-status changes to
be reported within 30 days and all other submitted information to be reviewed
and updated at least every 12 months; it recommends updating Record
Verification Date every six months for unfinished studies. It also preserves
earlier public record versions. [ClinicalTrials.gov update guidance](https://clinicaltrials.gov/submit-studies/prs-help/how-edit-record)
WHO's registry standards consider a record out of date after more than 12
months without an update and caution users to consider how current registry
information is. [WHO international registry standards](https://iris.who.int/bitstream/handle/10665/274994/9789241514743-eng.pdf)

**Recommendation.** Track four independent clocks:

- `retrieved_at`: when Polaris fetched the payload;
- `registry_dataset_timestamp`: when the registry dataset refresh completed;
- `last_update_posted_at`: when the latest source-record change became public;
- `status_verified_at`: when the responsible party last affirmed record
  currency.

Create a `source_snapshot_id` from registry, primary ID, dataset timestamp, and
a digest of the canonical retrieved payload. A Trial Candidate Assessment must
reference that snapshot ID. Trigger reassessment on any content-digest,
overall-status, site-status, or last-posted-date change. Flag unfinished
ClinicalTrials.gov records for review after six months without verification and
as stale after 12 months, but show the dates and reason rather than claiming
the trial is closed. A freshly retrieved old record is still old.

Contact reachability is a fifth, independent clock. Only a direct, auditable
reachability check may populate `contact_checked_at`; neither Record
Verification Date nor Last Update Posted should be displayed as “contact
verified.”

## Implementation decisions this research resolves

1. NCIt is the canonical oncology terminology; source codes and raw strings are
   preserved alongside it.
2. Source facts and semantic annotations are separate immutable assertions.
3. NCI CTS/CTRP enrichment is accepted when available and visibly attributed,
   but its coverage limits prohibit using absence as evidence.
4. MeSH derived fields are discovery aids, not proof of an exact disease,
   intervention, or eligibility assertion.
5. Biomarkers are structured as criterion-bound requirements; missing details
   remain unknown.
6. Intervention identity, modality, mechanism, and target are separate,
   multi-valued concepts.
7. Phase remains a source array; combined phase, `NA`, and missing are
   preserved.
8. Sites remain per-site records; source geolocation precision and site status
   are explicit.
9. Remote participation is tri-state and evidence-bound; absence of evidence
   is `unknown`.
10. Published contacts are not presented as reachable or current without an
    independent check.
11. Every assessment is bound to a content-addressed source snapshot and all
    freshness clocks remain visible.

## Source hierarchy

Use sources in this order for an individual claim:

1. the exact versioned registry payload and field path;
2. a source-supplied terminology code;
3. NCI CTRP/CTS curated enrichment for a covered trial;
4. a published, versioned terminology mapping;
5. human-curated mapping;
6. model/text extraction, always with exact evidence and review state.

No lower layer may overwrite a higher layer. Conflicts are retained as
parallel assertions and surfaced for review.
