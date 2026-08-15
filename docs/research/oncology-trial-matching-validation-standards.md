# Validation and safety evidence standards for oncology trial matching

## Decision summary

Polaris should validate trial matching as a staged clinical-support workflow:
**source discovery, patient-to-criterion assessment, prioritization, and safe
presentation**. A single aggregate “match accuracy” is not adequate because it
can hide a missed trial, an unsafe criterion interpretation, a ranking failure,
or misleading user communication.

The regulatory classification must be decided from the intended use,
jurisdiction, users, claims, and deployment—not from the label “decision
support.” In the United States, software is outside the device definition under
the health-care-professional CDS exclusion only when all statutory criteria are
met, including that the professional can independently review the basis and not
rely primarily on the recommendation. FDA's current CDS document is guidance
interpreting that statutory boundary, not a product-specific determination
([FD&C Act § 520(o)(1)(E)](https://uscode.house.gov/view.xhtml?req=granuleid%3AUSC-prelim-title21-section360j&edition=prelim),
[FDA CDS guidance](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/clinical-decision-support-software)).

No identified regulator, consensus standard, or reporting guideline supplies a
universal minimum sample, number of adjudicators, acceptable false-exclusion
rate, or ranking cutoff for this use case. Polaris must set those values before
evaluation from its intended use and risk analysis, then report point estimates,
denominators, uncertainty, and inconclusive strata. This is a **project
recommendation**, supported by IMDRF's risk-proportionate evidence model and
GMLP's call for clinically meaningful, subgroup-aware performance goals
([IMDRF N41](https://www.imdrf.org/documents/software-medical-device-samd-clinical-evaluation),
[IMDRF N88](https://www.imdrf.org/documents/good-machine-learning-practice-medical-device-development-guiding-principles)).

Polaris must never present its assessment as confirmed trial eligibility. NCI's
official workflow places prescreening and screening with the study team, with
testing used to confirm that eligibility requirements are met
([NCI, What to Expect](https://www.cancer.gov/research/participate/clinical-trials/what-to-expect),
[NCI trial-search steps](https://www.cancer.gov/research/participate/clinical-trials-search/steps)).

## Authority and applicability

“Mandatory” below means legally binding **only when the stated trigger is met**.
As a **project recommendation**, the product owner should record a signed
applicability determination for each target jurisdiction before a clinical
deployment or clinical study.

| Authority | Status | Applicability to Polaris |
| --- | --- | --- |
| U.S. FD&C Act and FDA CDS interpretation | **Conditional mandate** in the statute; FDA document is **nonbinding guidance** | Determine whether the intended use satisfies every non-device CDS criterion. Patient/caregiver-facing functions and functions whose basis cannot be independently reviewed may remain device functions ([statute](https://uscode.house.gov/view.xhtml?req=granuleid%3AUSC-prelim-title21-section360j&edition=prelim), [FDA guidance](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/clinical-decision-support-software)). |
| FDA Quality Management System Regulation (QMSR) | **Conditional mandate** for manufacturers subject to 21 CFR part 820 | From 2 February 2026, the QMSR incorporates ISO 13485:2016 by reference for manufacturers subject to the rule. It is not a universal requirement for all clinical software ([FDA QMSR](https://www.fda.gov/medical-devices/postmarket-requirements-devices/quality-management-system-regulation-qmsr)). |
| ONC certified-health-IT predictive DSI requirements | **Conditional certification mandate** | If a supplied predictive decision-support intervention is part of a Health IT Module certified to 45 CFR 170.315(b)(11), source attributes and intervention risk management apply. ONC requires risk analysis, mitigation, and governance but does not prescribe one fairness or validity metric ([ONC DSI test method](https://healthit.gov/test-method/decision-support-interventions/), [HTI-1 final rule overview](https://healthit.gov/regulations/hti-rules/hti-1-final-rule/)). |
| Human-subject and investigational-device rules | **Conditional mandates** | A prospective evaluation may require IRB oversight and informed consent when it is non-exempt human-subject research; a device investigation may also fall within FDA IDE, informed-consent, and IRB rules. Obtain institutional privacy/IRB and regulatory determinations before accessing identifiable records or starting a study—do not infer an exemption internally ([45 CFR 46](https://www.hhs.gov/ohrp/regulations-and-policy/regulations/45-cfr-46/index.html), [21 CFR 812](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-H/part-812), [21 CFR 50](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-50), [21 CFR 56](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-56)). |
| EU AI Act | **Conditional mandate** | An AI system is high-risk under Article 6 when it is a safety component of, or is itself, a covered Annex I product whose conformity assessment requires a third party. If triggered, the Act requires risk management, data governance, documentation/logging, transparency, human oversight, accuracy, robustness, and cybersecurity. Whether Polaris meets this classification needs an EU product-law determination ([Regulation (EU) 2024/1689](https://eur-lex.europa.eu/eli/reg/2024/1689/oj?locale=en)). |
| Singapore HSA software-medical-device framework | **Regulatory guidance**; obligations depend on product classification and market pathway | For Singapore deployment, determine whether the intended use is a software medical device/CDSS under HSA's risk-classification and lifecycle guidance. AIHGle 2.0 adds development, deployment, transparency, accountability, and human-oversight considerations; these pages do not themselves classify Polaris ([HSA medical-device guidance](https://www.hsa.gov.sg/medical-devices/guidance-documents/), [HSA digital health](https://www.hsa.gov.sg/medical-devices/digital-health/)). |

### Standards and guidance to adopt as the evidence framework

These sources are not independent legal mandates unless incorporated into an
applicable regulatory scheme or contract:

- **IMDRF N41 SaMD Clinical Evaluation** separates evidence into valid clinical
  association, analytical/technical validation, and clinical validation. Use
  those three headings for the evidence dossier and maintain evidence across the
  lifecycle
  ([IMDRF N41](https://www.imdrf.org/documents/software-medical-device-samd-clinical-evaluation)).
- **IMDRF N88 Good Machine Learning Practice** calls for representative data,
  independence between training and test sets, fit-for-purpose reference
  standards, clinically meaningful performance goals, subgroup and uncertainty
  reporting, evaluation of the human-AI team, and monitoring after deployment
  ([IMDRF N88](https://www.imdrf.org/documents/good-machine-learning-practice-medical-device-development-guiding-principles)).
- **ISO 14971:2019** supplies a lifecycle process to identify hazards, estimate
  and evaluate risk, control risk, and monitor control effectiveness; it does not
  set universal acceptable-risk values
  ([ISO 14971](https://www.iso.org/standard/72704.html)).
- **IEC 62366-1** and FDA human-factors guidance support a usability-engineering
  file covering use-related hazards, critical tasks, formative evaluation, and
  validation with intended users in realistic conditions
  ([IEC 62366-1](https://webstore.iec.ch/en/publication/21863),
  [FDA human-factors guidance](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/applying-human-factors-and-usability-engineering-medical-devices)).
- **IEC 62304** supplies medical-device software lifecycle processes; it does
  not by itself establish final clinical validity
  ([IEC 62304](https://webstore.iec.ch/en/publication/6792)).
- **ISO 14155:2020** is an FDA-recognized voluntary consensus standard for good
  clinical practice in clinical investigations of devices involving human
  subjects. Use it if a later Polaris evaluation is a device clinical
  investigation; it is not a mandatory template for every silent benchmark
  ([FDA recognition of ISO 14155](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfstandards/detail.cfm?standard__identification_no=41711)).
- **NIST AI RMF 1.0** is voluntary. Its Govern, Map, Measure, and Manage functions
  are useful for ownership, test/evaluation/verification/validation, uncertainty,
  independent review, and monitoring
  ([NIST AI RMF](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10)).
- FDA/Health Canada/MHRA transparency principles support disclosure of intended
  use, inputs and outputs, workflow, performance, uncertainty, known biases,
  underrepresented populations, limitations, and local monitoring needs to each
  intended audience
  ([transparency principles](https://www.fda.gov/medical-devices/software-medical-device-samd/transparency-machine-learning-enabled-medical-devices-guiding-principles)).

ClinicalTrials.gov is a source, not a ground-truth eligibility service. Its
records are submitted by sponsors and investigators, and NLM's review does not
constitute approval of safety or science. If Polaris uses the data, retain the
retrieval/processing date, attribute the source, identify modifications, and
keep the data current as required by the site terms
([ClinicalTrials.gov disclaimer](https://clinicaltrials.gov/about-site/disclaimer),
[terms](https://clinicaltrials.gov/about-site/terms-conditions),
[API information](https://clinicaltrials.gov/data-about-studies/learn-about-api)).

## Intended-use-specific validation model

Before testing, freeze a versioned evaluation contract containing:

1. intended users, patient population, jurisdictions, care setting, sources,
   geographic radius, output semantics, and prohibited uses;
2. the patient-data snapshot, registry/API snapshots and timestamps, query and
   deduplication logic, model/prompt/rule versions, and UI build;
3. a written adjudication manual, dataset inclusion/exclusion rules, primary and
   secondary endpoints, subgroup plan, sample-size/precision rationale, missing
   data rules, and acceptance/escalation thresholds; and
4. an independent locked test set separated by patient, site, and acquisition
   period where feasible. Development feedback must not change labels or logic
   after the test set is opened.

Items 1–4 are **Polaris recommendations** implementing IMDRF's intended-use,
independent-review, representative-data, test-independence, and reference-standard
principles rather than a regulator-prescribed protocol
([IMDRF N41](https://www.imdrf.org/documents/software-medical-device-samd-clinical-evaluation),
[IMDRF N88](https://www.imdrf.org/documents/good-machine-learning-practice-medical-device-development-guiding-principles)).

### Error definitions and measures

The following taxonomy is a **project standard**. It prevents downstream success
from masking an upstream safety failure.

| Stage | Error definition | Required measures |
| --- | --- | --- |
| Discovery | **Missed candidate:** a trial adjudicated relevant within the frozen source universe is absent from the retained set. **False inclusion:** an adjudicated irrelevant trial is retained. **Source-integrity failure:** a source, page, record, field, version, or duplicate is missing, stale, or mis-associated. | Candidate recall and precision; actionable/high-priority recall; false-exclusion rate; source/query completion; duplicate error rate; record age and timestamp coverage. Report counts, denominators, and uncertainty. |
| Assessment | **False met:** a criterion is shown as met when reference review says not met or unknown. **False not-met:** shown not met when reference says met or unknown. **Unknown collapse:** missing, conflicting, or temporally invalid evidence becomes met/not-met. **Unsupported exclusion:** a hard exclusion is made from ambiguous or missing evidence. **Evidence/provenance error:** the cited patient fact or trial text does not entail the label or points to the wrong snapshot. | Per-criterion confusion matrices; patient- and trial-level error; macro and micro summaries; unknown-preservation rate; conflict-detection rate; provenance entailment/traceability rate; number and rate of hard exclusions by reason. |
| Ranking | **Dangerous promotion:** a trial with an adjudicated conflict is placed above safer/actionable trials without a visible reason. **Under-prioritization:** an actionable trial falls below the declared review horizon. **Tier error:** the assigned review tier differs from the adjudicated tier. **Crowding/truncation:** false inclusions displace an actionable candidate. | Tier confusion matrix; actionable Recall@k; rank position of each actionable candidate; pairwise inversions for clinically ordered pairs; nDCG@k or an equivalently prespecified graded-relevance measure; results with and without source failures. |
| Presentation | **Eligibility overclaim:** wording implies confirmed eligibility. **State omission:** conflict, unknown, source, freshness, or limitation is absent or visually ineffective. **Misleading confidence:** a score appears calibrated or probabilistic without supporting evidence. **Action error:** contact/location/status or next-step information is wrong. **Use error:** an intended user cannot correctly identify the recommendation basis or the need for trial-team confirmation. | Critical-task success; comprehension of met/not-met/unknown/conflict; correct source/freshness identification; false-reassurance rate; time to a safe review decision; use-error count/severity; accuracy of actionable fields. |

Sensitivity and specificity should be used only when the reference can support
those meanings. When Polaris is compared with a non-reference comparator, label
the quantities as agreement (for example, positive/negative percent agreement)
rather than implying truth. FDA's diagnostic-test statistical guidance provides
this distinction and recommends counts, fractions, confidence intervals, sites,
and subgroup results; its application here is an **analogy**, not a diagnostic
claim
([FDA statistical guidance](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/statistical-guidance-reporting-results-studies-evaluating-diagnostic-tests-guidance-industry-and-fda)).

## Reference review and clinician adjudication

The reference is a transparent, constructed clinical review—not infallible
ground truth. The protocol should:

- define candidate relevance, review tiers, criterion labels, evidence
  sufficiency, temporal validity, conflicts, and the unknown state before review;
- include appropriate oncology subspecialty and trial-operations expertise,
  record qualifications and conflicts, and exclude reviewers materially involved
  in building the evaluated system where feasible;
- obtain two independent first-pass reviews, blinded to Polaris output and to
  each other's label, followed by a documented third-reviewer or panel resolution
  for disagreement;
- preserve first-pass labels, rationales, evidence spans, confidence,
  disagreement, final resolution, and inter-reviewer agreement; and
- keep clinical “likely candidate” adjudication distinct from final eligibility,
  which remains with the recruiting study team.

Independent, appropriately qualified review proportionate to risk is supported
by IMDRF N41. The two-reviewer-plus-resolution procedure and exact panel
composition are **Polaris recommendations, not external mandates**
([IMDRF N41](https://www.imdrf.org/documents/software-medical-device-samd-clinical-evaluation),
[NCI trial-search steps](https://www.cancer.gov/research/participate/clinical-trials-search/steps)).

Adjudicators must evaluate the full frozen source universe or a sampling design
that permits an unbiased estimate of missed candidates. Reviewing only trials
retrieved by Polaris cannot estimate discovery recall. This is a **methodological
inference** from the metric definition and the requirement for a fit-for-purpose
reference standard
([IMDRF N88](https://www.imdrf.org/documents/good-machine-learning-practice-medical-device-development-guiding-principles)).

## Subgroup and robustness checks

Pre-specify clinically and operationally plausible strata: cancer site and
histology, stage, biomarker/molecular subtype, line and type of prior therapy,
performance status, organ function/comorbidity, rare versus common disease,
age (including pediatric and older adults where in scope), sex, race and
ethnicity when lawfully and validly available, language, geography/travel
constraint, site/registry/source, care setting, missingness, data freshness, and
time period. Add intersectional strata when sample size and privacy protections
permit.

For every primary safety metric, report each prespecified stratum's numerator,
denominator, point estimate, confidence interval, and absolute difference from
the overall result. A small or absent subgroup is **inconclusive**, not passing.
Aggregate or suppress cells where required for privacy. Demographic attributes
collected for audit should not become ranking features without a separately
justified clinical and governance basis.

These are **project recommendations** grounded in IMDRF N88's requirement that
datasets represent the intended population and that performance be evaluated
across relevant subgroups with uncertainty. IMDRF explicitly names factors such
as age, sex/gender, race/ethnicity, geography, condition, and use environment,
but it does not prescribe Polaris's strata or minimum cell size
([IMDRF N88](https://www.imdrf.org/documents/good-machine-learning-practice-medical-device-development-guiding-principles)).

Also run challenge sets for contradictory evidence, absent dates/units, negation,
borderline laboratory values, multiple primaries, historical versus active
disease, changed trial status, unavailable source endpoints, and unseen sites or
time periods. Challenge-set success supplements but cannot replace representative
locked-set performance. This is a **project recommendation** implementing GMLP's
call for clinically relevant test conditions, relevant subgroups, confounders,
and independent test data
([IMDRF N88](https://www.imdrf.org/documents/good-machine-learning-practice-medical-device-development-guiding-principles)).

## Prospective silent/shadow evaluation

Here **shadow** means Polaris runs on temporally prospective cases in the real
data and workflow environment, but its outputs are hidden from clinical
decision-makers and cannot alter screening, referral, enrollment, or care. That
definition is a **project safety control**, not a named regulatory category.
Complete the institutional privacy, security, IRB, and device-investigation
determinations before starting.

Freeze and register the protocol, version, endpoints, analysis, subgroups,
exclusions, failure escalation, and stopping rules. Collect:

- **data/source reliability:** attempted and completed queries, record and field
  completeness, processing and source timestamps, stale status, pagination,
  deduplication, provenance, latency, and failure/retry behavior;
- **clinical matching safety:** all discovery, assessment, ranking, presentation,
  subgroup, and uncertainty measures above, with a blinded adjudicated reference;
- **operational reliability:** run availability, deterministic/repeatability
  checks, version drift, time from patient snapshot to result, and cases requiring
  manual recovery;
- **potential-harm events:** missed actionable candidate, unsupported hard
  exclusion, false reassurance, eligibility overclaim, stale/inaccurate trial or
  contact information, inadvertent disclosure, and output exposure to a care
  decision-maker; and
- **human-factors evidence in a separate simulation:** intended-user critical-task
  success, comprehension, review time, trust/overreliance, and recovery from
  intentionally seeded unknowns and conflicts. Do not call simulated behavior a
  clinical outcome.

These shadow measures are **project recommendations** that combine IMDRF's
technical/clinical evidence and monitoring framework with GMLP's human-AI-team
and realistic-test principles and FDA's use-safety approach
([IMDRF N41](https://www.imdrf.org/documents/software-medical-device-samd-clinical-evaluation),
[IMDRF N88](https://www.imdrf.org/documents/good-machine-learning-practice-medical-device-development-guiding-principles),
[FDA human-factors guidance](https://www.fda.gov/regulatory-information/search-fda-guidance-documents/applying-human-factors-and-usability-engineering-medical-devices)).

Shadow evaluation cannot establish recruitment improvement, clinician behavior
under use, patient benefit, or clinical safety under influence because the
output does not affect care. Those claims require a later, appropriately
authorized live evaluation. DECIDE-AI is a reporting guideline for early live
clinical evaluation in which AI-supported decisions have an actual effect; it
should structure that later stage, not be claimed as compliance for a
no-influence shadow study
([DECIDE-AI](https://www.nature.com/articles/s41591-022-01772-9)).

### Recommended release and stopping rules

Before the first case, clinical governance should derive quantitative acceptance
limits from the hazard analysis, clinical consequences, intended population,
and desired confidence. At minimum:

- set a primary lower confidence bound for actionable-candidate recall and
  prespecified limits for hard-exclusion, false-met, provenance, source-integrity,
  and critical-use errors;
- require every safety-relevant subgroup to meet its limit or be explicitly
  inconclusive and risk-accepted with a mitigation; an overall average cannot
  erase subgroup failure;
- treat any false exclusion categorized as catastrophic under the prespecified
  hazard-severity scheme, eligibility overclaim, privacy breach, output exposure,
  or systematic source-coverage failure as a stop-and-investigate event;
- do not infer zero population risk from zero observed events; report the sample
  and interval; and
- re-run the locked benchmark and applicable local shadow metrics after changes
  to model, prompt/rules, sources, patient mapping, ranking, or safety-relevant UI.

The exact limits are **Polaris governance decisions**, not external standards.
The risk-based lifecycle approach follows ISO 14971, IMDRF N41/N88, and NIST AI
RMF
([ISO 14971](https://www.iso.org/standard/72704.html),
[IMDRF N41](https://www.imdrf.org/documents/software-medical-device-samd-clinical-evaluation),
[IMDRF N88](https://www.imdrf.org/documents/good-machine-learning-practice-medical-device-development-guiding-principles),
[NIST AI RMF](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10)).

## Reporting package

Publish a reproducible evidence package containing the intended-use and
applicability decisions; protocol and analysis plan; participant/case flow;
versioned system, data, source, and UI descriptions; adjudication manual and
agreement; complete error and subgroup tables with denominators and intervals;
human-factors findings; incidents/deviations; negative and inconclusive results;
limitations; changes after protocol freeze; and a monitoring/revalidation plan.

Use the reporting guideline appropriate to the evaluation stage:

- **SPIRIT-AI** for a prospective interventional trial protocol, including AI
  version, input acquisition/quality, output handling, user training, human-AI
  interaction, and error handling
  ([SPIRIT-AI](https://www.nature.com/articles/s41591-020-1037-7)).
- **CONSORT-AI** for results of a randomized clinical trial of an AI
  intervention, with reproducible intervention, input/output, workflow, and
  error-analysis reporting
  ([CONSORT-AI](https://www.nature.com/articles/s41591-020-1034-x)).
- **DECIDE-AI** for the later early-stage live clinical evaluation, including
  safety, performance, and human-factors reporting—not for a silent study with
  no influence on decisions
  ([DECIDE-AI](https://www.nature.com/articles/s41591-022-01772-9)).
- **TRIPOD+AI** only when the evaluated component is a multivariable prediction
  model within that guideline's scope; do not relabel a retrieval/ranking study
  as prediction-model validation merely to use the checklist
  ([TRIPOD+AI](https://www.bmj.com/content/385/bmj-2023-078378)).

Reporting guidelines improve completeness and reproducibility; they do not by
themselves establish regulatory compliance, good study conduct, or acceptable
clinical performance.
