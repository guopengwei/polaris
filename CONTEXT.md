# Polaris Clinical Decision Support

Polaris helps patients and their care teams understand clinical evidence and
identify decisions that warrant qualified human review. Its outputs support,
but do not replace, clinical judgment or enrollment verification.

## Internationalization

**Requested Language**:
The locale explicitly requested by a URL, account preference, cookie, header,
or job. It remains recorded even when that locale cannot currently be served.

**Effective Language**:
The released locale actually used to render or generate an artifact. It may
differ from the Requested Language only with an explicit fallback reason and
user-visible availability notice.

**Released Locale**:
A complete locale whose UI, communications, artifacts, legal copy, and AI
surfaces have current review evidence for the declared review method. Review
evidence must distinguish AI bilingual review from native-speaker or qualified
human medical/legal review.
Only Released Locales may be newly selected.

**Translated Derivative**:
A labeled, provenance-bearing translation of an immutable source artifact. It
records the source revision, language pair, generation time, automation status,
and translation/prompt versions while preserving access to the original.

## Clinical Trial Discovery

**Patient Snapshot**:
The time-bounded set of patient facts and preferences used for one assessment.
A later change to those facts creates a different snapshot.
_Avoid_: Patient profile, current patient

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
An authorized clinician's append-only interpretation or action after reviewing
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
