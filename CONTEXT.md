# Polaris Clinical Decision Support

Polaris helps patients and their care teams understand clinical evidence and
identify decisions that warrant qualified human review. Its outputs support,
but do not replace, clinical judgment or enrollment verification.

## Care collaboration

**Patient Workspace**:
The patient-scoped record and collaboration area available to the patient and
to explicitly authorized care-team members.

**Manage Confirmation**:
The patient's explicit activation of a caregiver's Manage grant. A Manage
grant without Manage Confirmation remains effectively View.

**Effective Access**:
The access actually available after relationship status, Manage Confirmation,
professional standing, proxy ownership, and release controls are considered.
_Avoid_: Stored role, nominal permission

**Billing Owner**:
The person whose credit wallet pays for initiated work. Patient-initiated work
uses the patient's wallet; caregiver-initiated work uses the caregiver's
wallet.

## Analysis lifecycle

**Case Refresh**:
A release- and Patient Snapshot-bound reassessment of the analysis families
that are applicable to one patient. It preserves prior artifacts while their
replacements are planned, reviewed, or generated.
_Avoid_: Run all, reprocess case, rerun everything

**Analysis Currentness**:
The clinical usability relationship between an analysis artifact, the newest
Patient Snapshot, and the release contract accepted for that result. A
future-runs-only activation retains the prior contract for selected results.
A readable historical
artifact may be stale without being invalid or deleted.
_Avoid_: Job status, report freshness flag

**Clinical Review Task**:
A durable request to resolve a patient-scoped evidence, condition, document,
assessment, or historical-provenance ambiguity. Patients, proxy owners,
confirmed managing caregivers, and administrators can supply a guided decision.
Resolution applies the underlying evidence or selection before closing the
request and preserves machine-generated artifacts and historical records.
_Avoid_: Admin task, manual override


**Patient Confirmation**:
An explicit source-linked or personal-knowledge decision by a patient or an
actor with confirmed Manage or proxy-owner authority. Its provenance is
patient-confirmed or caregiver-confirmed; it is not clinician verification or
Enrollment Verification.

**Needs attention**:
The patient-scoped collection of root evidence blockers and service problems,
derived from owning records and durable command phases. Its guided actions
apply evidence, preserve history and resume affected already-authorized work.
Ordinary messages and todos retain their own workflows.

## Internationalization

**Requested Language**:
The locale explicitly requested by a URL, account preference, cookie, header,
or job. It remains recorded even when that locale cannot currently be served.

**Effective Language**:
The supported language actually used by a rendered view or artifact, which may
differ from the Requested Language under an explicit fallback. The fallback
identifies its reason and preserves the requested language; interface-language
availability alone does not establish clinical-artifact translation.

**Translated Derivative**:
A labeled, provenance-bearing translation of an immutable source artifact. It
records the source revision, language pair, generation time, automation status,
and translation/prompt versions while preserving access to the original.

## Clinical Trial Discovery

**Patient Snapshot**:
The time-bounded set of patient facts and preferences used for one assessment.
A later change to those facts creates a different snapshot.
_Avoid_: Patient profile, current patient

**Resolved Primary Disease**:
The disease label selected from Patient Snapshot diagnosis evidence for
guideline and trial discovery, either deterministically or through an explicit
tie resolution. It may establish preliminary Clinical Relevance, but it is not
clinician-verified evidence and cannot establish Strong apparent fit or a
Verified Conflict.
_Avoid_: Verified diagnosis, confirmed cancer type

**Resolved Molecular Finding**:
A biomarker, mutation, or exact variant extracted from governed patient data
but not yet clinician-verified. It may establish preliminary molecular Clinical
Relevance, but it cannot establish Strong apparent fit or a Verified Conflict.
_Avoid_: Verified biomarker, confirmed mutation

**Trial Candidate**:
A clinical trial retained as worthy of clinician-assisted screening for a
Patient Snapshot. It is neither confirmed eligible nor necessarily the best
option for the patient.
_Avoid_: Match, best trial, eligible trial

**Trial Candidate Assessment**:
A snapshot-bound, evidence-linked screening result for one Trial Candidate. It
expresses support, conflicts, and uncertainty without confirming eligibility.
_Avoid_: Trial match, eligibility determination

**Criterion Finding**:
The relationship between one trial criterion and known patient evidence,
recorded as met, not met, or unknown. Unknown evidence is never positive
evidence.
_Avoid_: Eligibility verdict, inferred eligibility

**Verified Conflict**:
A deterministic incompatibility supported by current patient evidence and the
applicable trial protocol or registry state. Ambiguity and missing evidence are
not Verified Conflicts.
_Avoid_: Likely exclusion, assumed ineligibility

**Clinical Relevance Rationale**:
An evidence-linked explanation of why a trial's disease, subtype, biomarker,
or intervention scope may relate to a Patient Snapshot.
_Avoid_: Why this match, proof of suitability

**Screening Outlook**:
A categorical summary of how known Patient Snapshot evidence aligns with a
trial's inclusion and exclusion criteria. It preserves material unknowns and
is neither an eligibility nor enrollment probability.
_Avoid_: Enrollment likelihood, eligibility likelihood, chance of enrollment

**Recruiting Site Proximity**:
The measured distance from a patient's coarse location to the nearest
registry-listed recruiting site, qualified by source freshness. It does not
confirm that the site has an open enrollment slot.
_Avoid_: Nearest available site, guaranteed local availability

**Review Tier**:
A clinically governed priority band that indicates when a Trial Candidate
should receive human review. It is categorical and is not an eligibility
probability.
_Avoid_: Confidence band, score range

**Candidate Ranking**:
A safety-constrained ordering of Trial Candidates for review, balancing
clinical relevance, eligibility evidence, recruitment actionability, patient
burden and preferences, and geographic feasibility.
_Avoid_: Match score, suitability score, best-trial ranking

**Relevance Score**:
A heuristic display value that explains the relative ordering of Trial
Candidates from the available evidence. It is not an eligibility probability
or an Enrollment Verification.
_Avoid_: Matching score, eligibility score, chance of eligibility

**Review Portfolio**:
A shortlist of clinically appropriate Trial Candidates that preserves
meaningful alternatives across intervention, phase, mechanism, and feasible
location without overriding Verified Conflicts.
_Avoid_: Top matches, highest-scoring trials

**Registry Version**:
The source-registry state, including protocol and recruitment freshness, to
which a Trial Candidate Assessment is bound.
_Avoid_: Current trial, live trial record

**Review Disposition**:
An authorized reviewer's append-only interpretation or action after reviewing
a Trial Candidate Assessment. It does not rewrite the machine assessment or
constitute Enrollment Verification.
_Avoid_: Corrected match, final eligibility

**Legacy Assessment**:
An immutable historical trial-screening result produced under a superseded
assessment or ranking method. Its original meaning remains bound to that
method's version.
_Avoid_: Comparable current result, migrated score

**Enrollment Verification**:
Confirmation by the responsible trial site and qualified care team that the
patient meets the protocol and can pursue enrollment. Polaris does not perform
Enrollment Verification.
_Avoid_: Polaris eligibility confirmation, guaranteed enrollment
