import { trialRecruitment } from "~/lib/trial-recruitment";
import type {
  ClinicalRelevanceRationale,
  CriterionFinding,
  OrderingFactor,
  PatientEvidence,
  RecruitingSiteProximity,
  RegistryCriterion,
  RegistryVersion,
  ReviewTier,
  ScreeningOutlook,
  TrialAssessmentJobInput,
  TrialCandidate,
  TrialCandidateAssessment,
  VerifiedConflict,
} from "./contracts";
import {
  TRIAL_CANDIDATE_ASSESSMENT_CONTRACT,
  TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT,
  TRIAL_CANDIDATE_ASSESSMENT_V3_CONTRACT,
  TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT,
  TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT,
} from "./contracts";
import { governedScreeningEvidence } from "./screening-evidence";

const TIER_ORDER: Record<ReviewTier, number> = {
  "review-first": 0,
  "possible-with-questions": 1,
  "lower-priority-or-conflicts": 2,
};

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase("en-US");
}

function explainCriterion(criterion: RegistryCriterion): string {
  return criterion.kind === "inclusion"
    ? `The study requires the trial site to confirm: ${criterion.text}`
    : `The study may exclude a patient when this applies: ${criterion.text}`;
}

function validateInput(input: TrialAssessmentJobInput): void {
  if (!input.assessmentId || !input.snapshot.id || !input.snapshot.patientId) {
    throw new Error("invalid-assessment-envelope");
  }
  if (!input.contractVersion.startsWith("trial-candidate-assessment/")) {
    throw new Error("unsupported-assessment-contract-version");
  }
  if (
    input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V2_CONTRACT &&
    input.policyVersions.discovery !== "discovery-fit/1"
  ) {
    throw new Error("discovery-policy-version-required");
  }
  if (
    input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V3_CONTRACT &&
    (input.policyVersions.patientEvidence !== "patient-evidence-manifest/2" ||
      input.policyVersions.studyScope !== "oncology-study-scope/1" ||
      input.policyVersions.discovery !== "discovery-fit/2" ||
      input.policyVersions.eligibilityParser !== "eligibility-parser/2" ||
      input.policyVersions.ranking !== "ranking/2")
  ) {
    throw new Error("v3-policy-bundle-required");
  }
  if (
    input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT &&
    (input.policyVersions.patientEvidence !== "patient-evidence-manifest/3" ||
      input.policyVersions.studyScope !== "oncology-study-scope/1" ||
      input.policyVersions.discovery !== "discovery-fit/2" ||
      input.policyVersions.eligibilityParser !== "eligibility-parser/2" ||
      input.policyVersions.eligibilityAssessment !==
        "eligibility-assessment/1" ||
      input.policyVersions.ranking !== "ranking/3")
  ) {
    throw new Error("v4-policy-bundle-required");
  }
  if (
    input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT &&
    input.modelAssessment &&
    (!input.modelAssessment.modelVersion.trim() ||
      !input.modelAssessment.promptVersion?.trim())
  ) {
    throw new Error("v4-model-provenance-required");
  }
  if (
    input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT &&
    (input.policyVersions.patientEvidence !== "patient-evidence-manifest/3" ||
      input.policyVersions.studyScope !== "oncology-study-scope/1" ||
      input.policyVersions.discovery !== "discovery-fit/3" ||
      input.policyVersions.eligibilityParser !== "eligibility-parser/2" ||
      !["clinical-relevance/1", "clinical-relevance/2"].includes(
        input.policyVersions.clinicalRelevance ?? "",
      ) ||
      !["screening-outlook/1", "screening-outlook/2"].includes(
        input.policyVersions.screeningOutlook ?? "",
      ) ||
      input.policyVersions.clinicalRelevance?.split("/").at(-1) !==
        input.policyVersions.screeningOutlook?.split("/").at(-1) ||
      input.policyVersions.siteProximity !== "site-proximity/1" ||
      input.policyVersions.ranking !== "ranking/4" ||
      input.policyVersions.portfolio !== "portfolio/2")
  ) {
    throw new Error("v5-policy-bundle-required");
  }
  if (
    input.snapshot.evidence.some(
      (fact) =>
        !fact.id ||
        !fact.kind ||
        !fact.value ||
        !fact.observedAt ||
        !fact.provenance ||
        fact.permittedUse === "prohibited",
    )
  ) {
    throw new Error("invalid-patient-snapshot-evidence");
  }
  if (
    input.registryVersions.some(
      (version) =>
        !version.id ||
        !version.source ||
        !version.sourceRecordId ||
        !version.payloadDigest ||
        !version.retrievedAt,
    )
  ) {
    throw new Error("invalid-registry-version");
  }
}

function matchingEvidence(
  criterion: RegistryCriterion,
  evidence: PatientEvidence[],
  assessedAt: string,
): PatientEvidence[] {
  const comparable = comparableEvidence(criterion, evidence, assessedAt);
  const rule = criterion.deterministicRule;
  if (!rule) return [];
  const target = normalize(rule.value);
  return comparable.filter((fact) => {
    const value = normalize(fact.value);
    if (rule.operator === "equals") return value === target;
    return value.includes(target);
  });
}

function comparableEvidence(
  criterion: RegistryCriterion,
  evidence: PatientEvidence[],
  assessedAt: string,
): PatientEvidence[] {
  const rule = criterion.deterministicRule;
  if (
    !rule?.approvedForVerifiedConflict ||
    criterion.logic !== "all" ||
    rule.valueType !== "coded-string" ||
    rule.requiredPrecision !== "exact" ||
    !rule.comparisonVersion ||
    !Number.isFinite(rule.maximumEvidenceAgeDays) ||
    rule.maximumEvidenceAgeDays < 0 ||
    rule.allowedProvenancePrefixes.length === 0
  ) {
    return [];
  }
  const assessedAtMs = Date.parse(assessedAt);
  return evidence.filter((fact) => {
    const observedAtMs = Date.parse(fact.observedAt);
    const ageDays = (assessedAtMs - observedAtMs) / 86_400_000;
    if (
      fact.kind !== rule.factKind ||
      fact.verification !== "verified" ||
      fact.contradiction !== "none" ||
      fact.permittedUse !== "trial-screening" ||
      fact.precision !== rule.requiredPrecision ||
      !Number.isFinite(ageDays) ||
      ageDays < 0 ||
      ageDays > rule.maximumEvidenceAgeDays ||
      !rule.allowedProvenancePrefixes.some((prefix) =>
        fact.provenance.startsWith(prefix),
      )
    ) {
      return false;
    }
    return true;
  });
}

function evaluateCriterion(
  version: RegistryVersion,
  criterion: RegistryCriterion,
  evidence: PatientEvidence[],
  conflictVersion: string,
  assessedAt: string,
): { finding: CriterionFinding; conflict?: VerifiedConflict } {
  const matching = matchingEvidence(criterion, evidence, assessedAt);
  const registryEvidenceRef = `${version.id}#${criterion.id}`;
  const comparable = comparableEvidence(criterion, evidence, assessedAt);
  if (
    criterion.kind === "inclusion" &&
    criterion.logic === "all" &&
    criterion.deterministicRule?.operator === "equals" &&
    comparable.length > 0 &&
    matching.length === 0
  ) {
    const refs = comparable.map((fact) => fact.id).sort();
    return {
      finding: {
        criterionId: criterion.id,
        registryCriterionText: criterion.sourceText ?? criterion.text,
        plainLanguageExplanation: explainCriterion(criterion),
        criterionText: criterion.text,
        criterionKind: criterion.kind,
        state: "not_met",
        patientEvidenceRefs: refs,
        registryEvidenceRef,
        missingEvidence: [],
        method: "deterministic",
        methodVersion: criterion.deterministicRule.comparisonVersion,
      },
      conflict: {
        criterionId: criterion.id,
        ruleVersion: criterion.deterministicRule.comparisonVersion,
        patientEvidenceRefs: refs,
        registryEvidenceRef,
        explanation: `Verified patient evidence does not meet material inclusion criterion: ${criterion.text}`,
      },
    };
  }
  if (!criterion.deterministicRule || matching.length === 0) {
    return {
      finding: {
        criterionId: criterion.id,
        registryCriterionText: criterion.sourceText ?? criterion.text,
        plainLanguageExplanation: explainCriterion(criterion),
        criterionText: criterion.text,
        criterionKind: criterion.kind,
        state: "unknown",
        patientEvidenceRefs: [],
        registryEvidenceRef,
        missingEvidence: [`Evidence needed for: ${criterion.text}`],
        method: criterion.deterministicRule ? "deterministic" : "manual-review",
        methodVersion:
          criterion.deterministicRule?.comparisonVersion ?? conflictVersion,
      },
    };
  }
  const refs = matching.map((fact) => fact.id).sort();
  if (criterion.kind === "exclusion") {
    return {
      finding: {
        criterionId: criterion.id,
        registryCriterionText: criterion.sourceText ?? criterion.text,
        plainLanguageExplanation: explainCriterion(criterion),
        criterionText: criterion.text,
        criterionKind: criterion.kind,
        state: "met",
        patientEvidenceRefs: refs,
        registryEvidenceRef,
        missingEvidence: [],
        method: "deterministic",
        methodVersion: criterion.deterministicRule.comparisonVersion,
      },
      conflict: {
        criterionId: criterion.id,
        ruleVersion: criterion.deterministicRule.comparisonVersion,
        patientEvidenceRefs: refs,
        registryEvidenceRef,
        explanation: `Verified patient evidence conflicts with exclusion criterion: ${criterion.text}`,
      },
    };
  }
  return {
    finding: {
      criterionId: criterion.id,
      registryCriterionText: criterion.sourceText ?? criterion.text,
      plainLanguageExplanation: explainCriterion(criterion),
      criterionText: criterion.text,
      criterionKind: criterion.kind,
      state: "met",
      patientEvidenceRefs: refs,
      registryEvidenceRef,
      missingEvidence: [],
      method: "deterministic",
      methodVersion: criterion.deterministicRule.comparisonVersion,
    },
  };
}

function buildOrderingFactors(
  version: RegistryVersion,
  input: TrialAssessmentJobInput,
  findings: CriterionFinding[],
): OrderingFactor[] {
  const rankingFindings = findings.filter(findingCanInfluenceRanking);
  const supported = rankingFindings.filter(
    (finding) =>
      finding.criterionKind === "inclusion" && finding.state === "met",
  ).length;
  const unknown = rankingFindings.filter(
    (finding) => finding.state === "unknown",
  ).length;
  const unknownRate =
    rankingFindings.length === 0 ? 1 : unknown / rankingFindings.length;
  const recruitingSites = version.sites.filter(
    (site) => normalize(site.status) === "recruiting",
  ).length;
  const preferences = input.snapshot.preferences;
  const phasePreferred =
    !preferences?.phases?.length ||
    version.phases.some((phase) => preferences.phases?.includes(phase));
  const modalityPreferred =
    !preferences?.modalities?.length ||
    version.interventions.some((intervention) =>
      intervention.modalities.some((modality) =>
        preferences.modalities?.includes(modality),
      ),
    );

  return [
    {
      factor: "supported-criteria",
      direction: "higher-first",
      value: supported,
      missingValueTreatment: "neutral",
      explanation: `${supported} criterion findings have verified supporting evidence`,
    },
    input.policyVersions.ranking === "ranking/2" ||
    input.policyVersions.ranking === "ranking/3"
      ? {
          factor: "unknown-criterion-rate",
          direction: "lower-first",
          value: unknownRate,
          missingValueTreatment: "last",
          explanation: `${unknown} of ${rankingFindings.length} ranking-eligible criteria remain unknown`,
        }
      : {
          factor: "unresolved-criteria",
          direction: "lower-first",
          value: unknown,
          missingValueTreatment: "last",
          explanation: `${unknown} criterion findings remain unknown`,
        },
    {
      factor: "local-site-actionability",
      direction: "higher-first",
      value: recruitingSites,
      missingValueTreatment: "neutral",
      explanation:
        recruitingSites > 0
          ? `${recruitingSites} registry-listed recruiting sites are available for review`
          : "No current recruiting site evidence was available",
    },
    {
      factor: "preference-alignment",
      direction: "higher-first",
      value: Number(phasePreferred) + Number(modalityPreferred),
      missingValueTreatment: "neutral",
      explanation:
        "Preference alignment affects ordering within a Review Tier and is not clinical eligibility evidence",
    },
    ...(input.policyVersions.ranking === "ranking/2" ||
    input.policyVersions.ranking === "ranking/3"
      ? [
          {
            factor: "registry-freshness",
            direction: "higher-first" as const,
            value: (
              {
                current: 4,
                aging: 3,
                stale: 2,
                unavailable: 1,
                superseded: 0,
              } as const
            )[version.freshness],
            missingValueTreatment: "last" as const,
            explanation:
              "More recently maintained registry records are reviewed first after clinical and actionability factors",
          },
        ]
      : []),
  ];
}

function distanceKm(
  left: { latitude: number; longitude: number },
  right: { latitude: number; longitude: number },
): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(right.latitude - left.latitude);
  const longitudeDelta = radians(right.longitude - left.longitude);
  const startLatitude = radians(left.latitude);
  const endLatitude = radians(right.latitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(startLatitude) *
      Math.cos(endLatitude) *
      Math.sin(longitudeDelta / 2) ** 2;
  return Math.round(6371 * 2 * Math.asin(Math.sqrt(haversine)) * 10) / 10;
}

function enrichSiteFeasibility(
  version: RegistryVersion,
  snapshot: TrialAssessmentJobInput["snapshot"],
): RegistryVersion["sites"] {
  const origin = snapshot.preferences?.travelOrigin;
  return version.sites.map((site) => ({
    ...site,
    ...(origin &&
    origin.precision !== "unknown" &&
    site.latitude !== undefined &&
    site.longitude !== undefined
      ? {
          distanceKm: distanceKm(origin, {
            latitude: site.latitude,
            longitude: site.longitude,
          }),
        }
      : {}),
  }));
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values)).sort((left, right) =>
    left.localeCompare(right),
  );
}

function registryClinicalText(version: RegistryVersion): string {
  return normalize(
    [
      version.title,
      ...version.rawDiseaseTerms,
      ...version.diseaseAnnotations.flatMap((annotation) => [
        annotation.label,
        annotation.evidence,
      ]),
      ...version.criteria.flatMap((criterion) => [
        criterion.text,
        criterion.sourceText,
      ]),
      ...version.interventions.flatMap((intervention) => [
        intervention.sourceName,
        ...intervention.targets,
      ]),
    ]
      .filter((value): value is string => Boolean(value))
      .join("\n"),
  );
}

function exactClinicalEvidence(
  version: RegistryVersion,
  evidence: PatientEvidence[],
): PatientEvidence[] {
  const exactAnnotations = version.diseaseAnnotations.filter(
    (annotation) => annotation.state === "exact",
  );
  const exactTerms = unique(
    exactAnnotations.length > 0
      ? exactAnnotations
          .flatMap((annotation) => [annotation.label, annotation.evidence])
          .filter((value): value is string => Boolean(value))
      : version.diseaseAnnotations.length === 0 ||
          version.diseaseAnnotations.every(
            (annotation) => annotation.state === "unmapped",
          )
        ? version.rawDiseaseTerms
        : [],
  ).map(normalize);
  return evidence.filter(
    (fact) =>
      /^(disease|diagnosis|cancer|subtype)$/u.test(normalize(fact.kind)) &&
      exactTerms.some((term) => {
        const value = normalize(fact.value);
        return value === term;
      }),
  );
}

function molecularBasketEvidence(
  version: RegistryVersion,
  evidence: PatientEvidence[],
): PatientEvidence[] {
  const text = registryClinicalText(version);
  const basket = [
    "solid tumor",
    "solid tumour",
    "advanced malignancy",
    "advanced cancer",
  ].some((term) => text.includes(term));
  if (!basket) return [];
  return evidence.filter((fact) => {
    if (!/(biomarker|mutation|variant|genomic)/u.test(normalize(fact.kind))) {
      return false;
    }
    const tokens = fact.value.toUpperCase().match(/\b[A-Z0-9]{2,12}\b/gu);
    return (
      tokens
        ?.filter(
          (token) =>
            !["POSITIVE", "NEGATIVE", "MUTATION", "VARIANT"].includes(token),
        )
        .some((token) => text.includes(normalize(token))) ?? false
    );
  });
}

function clinicalFactorKind(
  evidence: PatientEvidence,
): ClinicalRelevanceRationale["factors"][number]["kind"] {
  const kind = normalize(evidence.kind);
  if (kind === "subtype") return "subtype";
  if (/stage/u.test(kind)) return "stage";
  if (/treatment|therapy|medication/u.test(kind)) return "treatment-history";
  if (/mutation/u.test(kind)) return "mutation";
  if (/variant/u.test(kind)) return "exact-variant";
  if (/biomarker|genomic/u.test(kind)) return "biomarker";
  return "disease";
}

function registryReferencesForEvidence(
  version: RegistryVersion,
  evidence: PatientEvidence,
): string[] {
  const value = normalize(evidence.value);
  const molecularTokens = /(biomarker|mutation|variant|genomic)/u.test(
    normalize(evidence.kind),
  )
    ? (evidence.value.toUpperCase().match(/\b[A-Z0-9]{2,12}\b/gu) ?? [])
        .filter(
          (token) =>
            !["POSITIVE", "NEGATIVE", "MUTATION", "VARIANT"].includes(token),
        )
        .map(normalize)
    : [];
  const matches = (term: string) => {
    const normalized = normalize(term);
    return (
      normalized.includes(value) ||
      molecularTokens.some((token) => normalized.includes(token))
    );
  };
  const references = [
    ...([version.briefSummary, version.detailedDescription].some(
      (description) => description && matches(description),
    )
      ? [`${version.id}#description`]
      : []),
    ...(version.rawDiseaseTerms.some((term) => normalize(term) === value)
      ? [`${version.id}#rawDiseaseTerms`]
      : []),
    ...version.diseaseAnnotations.flatMap((annotation) =>
      [annotation.label, annotation.evidence]
        .filter((term): term is string => Boolean(term))
        .some(matches)
        ? [annotation.evidence]
        : [],
    ),
    ...version.criteria.flatMap((criterion) =>
      matches(criterion.text) ? [`${version.id}#${criterion.id}`] : [],
    ),
    ...version.interventions.flatMap((intervention) =>
      [
        intervention.sourceName,
        ...intervention.targets,
        ...intervention.mechanisms,
        ...intervention.modalities,
      ].some(matches)
        ? [intervention.provenance]
        : [],
    ),
  ];
  return unique(references.filter(Boolean));
}

function buildClinicalRelevance(input: {
  version: RegistryVersion;
  evidence: PatientEvidence[];
  assessedAt: string;
  policyVersion: "clinical-relevance/1" | "clinical-relevance/2";
}): ClinicalRelevanceRationale | null {
  const governed = governedScreeningEvidence(
    input.evidence,
    input.assessedAt,
    input.policyVersion,
  );
  const phenotype = exactClinicalEvidence(input.version, governed);
  const molecular = molecularBasketEvidence(input.version, governed);
  const selected = phenotype.length > 0 ? phenotype : molecular;
  if (selected.length === 0) return null;
  const sourceOnlyRelationship =
    phenotype.length > 0 &&
    input.version.diseaseAnnotations.every(
      (annotation) => annotation.state === "unmapped",
    );
  const strength =
    phenotype.length > 0
      ? sourceOnlyRelationship
        ? "source-exact-unmapped"
        : "exact-phenotype"
      : "verified-molecular-basket";
  const selectedIds = new Set(selected.map((fact) => fact.id));
  const selectedHasResolvedAuthority = selected.some(
    (fact) => fact.evidenceAuthority !== undefined,
  );
  const contextual = governed.filter(
    (fact) =>
      !selectedIds.has(fact.id) &&
      registryReferencesForEvidence(input.version, fact).length > 0,
  );
  const summary =
    strength === "exact-phenotype"
      ? selectedHasResolvedAuthority
        ? "The Resolved Primary Disease aligns with the study's exact cancer type or subtype and requires confirmation."
        : "Verified patient evidence aligns with the study's exact cancer type or subtype."
      : strength === "source-exact-unmapped"
        ? selectedHasResolvedAuthority
          ? "The Resolved Primary Disease exactly matches registry disease wording that has not yet been terminology-mapped and requires confirmation."
          : "Verified patient evidence exactly matches registry disease wording that has not yet been terminology-mapped."
        : selectedHasResolvedAuthority
          ? "This basket study is retained because a Resolved Molecular Finding overlaps the study target and requires confirmation."
          : "This basket study is retained because verified molecular evidence overlaps the study target.";
  return {
    policyVersion: input.policyVersion,
    strength,
    summary,
    factors: [...selected, ...contextual].map((fact) => {
      const registryEvidenceRefs = registryReferencesForEvidence(
        input.version,
        fact,
      );
      const kind = clinicalFactorKind(fact);
      return {
        kind,
        relationship:
          sourceOnlyRelationship &&
          selectedIds.has(fact.id) &&
          (kind === "disease" || kind === "subtype")
            ? "unmapped"
            : "exact",
        explanation: selectedIds.has(fact.id)
          ? summary
          : `${fact.evidenceAuthority ? "Resolved" : "Verified"} ${kind.replaceAll("-", " ")} evidence also aligns with registry content${fact.evidenceAuthority ? " and requires confirmation" : ""}.`,
        patientEvidenceRefs: [fact.id],
        registryEvidenceRefs,
        evidenceAuthority: fact.evidenceAuthority ?? "clinician-verified",
      };
    }),
    patientEvidenceRefs: unique(
      [...selected, ...contextual].map((fact) => fact.id),
    ),
    registryEvidenceRefs: unique(
      [...selected, ...contextual].flatMap((fact) =>
        registryReferencesForEvidence(input.version, fact),
      ),
    ),
  };
}

function buildScreeningOutlook(input: {
  version: RegistryVersion;
  findings: CriterionFinding[];
  conflicts: VerifiedConflict[];
  clinicalRelevance: ClinicalRelevanceRationale;
  policyVersion: "screening-outlook/1" | "screening-outlook/2";
}): ScreeningOutlook {
  const materialCriteria = input.version.criteria.filter(
    (criterion) => criterion.assessmentScope !== "audit-only",
  );
  const influential = input.findings.filter(findingCanInfluenceRanking);
  const byId = new Map(
    influential.map((finding) => [finding.criterionId, finding]),
  );
  const completeParsing =
    materialCriteria.length > 0 &&
    materialCriteria.every(
      (criterion) => criterion.logic !== "compound" && byId.has(criterion.id),
    );
  const unknown = materialCriteria.filter(
    (criterion) => byId.get(criterion.id)?.state === "unknown",
  );
  const favorable = materialCriteria.every((criterion) => {
    const finding = byId.get(criterion.id);
    return criterion.kind === "inclusion"
      ? finding?.state === "met"
      : finding?.state === "not_met";
  });
  const hasUnconfirmed = input.findings.some(
    (finding) => finding.reviewState === "automatic-unconfirmed",
  );
  const provisionalRelevanceAuthorities = Array.from(
    new Set(
      input.clinicalRelevance.factors
        .map((factor) => factor.evidenceAuthority)
        .filter((authority) => authority !== "clinician-verified"),
    ),
  );
  const state =
    input.conflicts.length > 0
      ? "known-conflict"
      : completeParsing &&
          favorable &&
          unknown.length === 0 &&
          !hasUnconfirmed &&
          provisionalRelevanceAuthorities.length === 0
        ? "strong-apparent-fit"
        : "possible-fit-confirmation-needed";
  const labels = {
    "strong-apparent-fit": "Strong apparent fit",
    "possible-fit-confirmation-needed": "Possible fit—confirmation needed",
    "known-conflict": "Known conflict",
  } as const;
  const confirmationNeeds = unique([
    ...unknown.map((criterion) => `Confirm: ${criterion.text}`),
    ...input.findings.flatMap((finding) =>
      finding.reviewState === "automatic-unconfirmed"
        ? [`Clinician confirmation needed: ${finding.criterionText}`]
        : [],
    ),
    ...(!completeParsing
      ? ["Confirm the complete material inclusion and exclusion criteria."]
      : []),
    ...provisionalRelevanceAuthorities.map((authority) =>
      authority === "resolved-primary-disease"
        ? "Confirm the resolved primary disease with the qualified care team."
        : "Confirm the resolved molecular finding with the qualified care team.",
    ),
  ]);
  const patientEvidenceRefs = unique(
    [...influential, ...input.findings].flatMap(
      (finding) => finding.patientEvidenceRefs,
    ),
  );
  const registryEvidenceRefs = unique(
    input.findings.map((finding) => finding.registryEvidenceRef),
  );
  return {
    policyVersion: input.policyVersion,
    state,
    label: labels[state],
    reasons:
      state === "known-conflict"
        ? input.conflicts.map((conflict) => conflict.explanation)
        : state === "strong-apparent-fit"
          ? [
              "All parsed material criteria have favorable verified findings; final eligibility still requires site screening.",
            ]
          : confirmationNeeds,
    confirmationNeeds,
    patientEvidenceRefs,
    registryEvidenceRefs,
    coverage: {
      materialCriteria: materialCriteria.length,
      assessedCriteria: materialCriteria.filter(
        (criterion) => byId.get(criterion.id)?.state !== "unknown",
      ).length,
      unknownCriteria: unknown.length,
      completeParsing,
    },
  };
}

function sourceFreshness(
  sourceUpdatedAt: string | undefined,
  assessedAt: string,
): RegistryVersion["freshness"] {
  if (!sourceUpdatedAt) return "unavailable";
  const ageDays =
    (Date.parse(assessedAt) - Date.parse(sourceUpdatedAt)) / 86_400_000;
  if (!Number.isFinite(ageDays)) return "unavailable";
  if (ageDays <= 7) return "current";
  if (ageDays <= 30) return "aging";
  return "stale";
}

function buildRecruitingSiteProximity(input: {
  version: RegistryVersion;
  sites: RegistryVersion["sites"];
  snapshot: TrialAssessmentJobInput["snapshot"];
  assessedAt: string;
}): RecruitingSiteProximity {
  const freshness = sourceFreshness(
    input.version.sourceUpdatedAt,
    input.assessedAt,
  );
  const origin = input.snapshot.preferences?.travelOrigin;
  const recruiting = input.sites
    .filter((site) => normalize(site.status) === "recruiting")
    .sort(
      (left, right) =>
        (left.distanceKm ?? Number.POSITIVE_INFINITY) -
          (right.distanceKm ?? Number.POSITIVE_INFINITY) ||
        left.id.localeCompare(right.id),
    );
  const nearest = recruiting.find((site) => site.distanceKm !== undefined);
  const sourceConflict = input.version.sourceConflicts?.some((conflict) =>
    /site|location|recruit/iu.test(conflict.field),
  );
  const definitive =
    Boolean(nearest) &&
    Boolean(origin && origin.precision !== "unknown") &&
    (freshness === "current" || freshness === "aging") &&
    !sourceConflict;
  const remote = recruiting.some(
    (site) => site.remoteParticipation === "yes" && site.remoteEvidence,
  )
    ? "yes"
    : recruiting.every((site) => site.remoteParticipation === "no")
      ? "no"
      : "unknown";
  const maxTravelKm = input.snapshot.preferences?.maxTravelKm;
  return {
    policyVersion: "site-proximity/1",
    status: definitive ? "definitive" : "abstained",
    ...(definitive && nearest
      ? {
          siteId: nearest.id,
          siteName: nearest.name,
          ...(nearest.city ? { city: nearest.city } : {}),
          ...(nearest.region ? { region: nearest.region } : {}),
          ...(nearest.country ? { country: nearest.country } : {}),
          distanceKm: nearest.distanceKm,
          sitePrecision: nearest.precision,
        }
      : {}),
    originPrecision: origin?.precision ?? "unknown",
    freshness,
    ...(input.version.sourceUpdatedAt
      ? { sourceUpdatedAt: input.version.sourceUpdatedAt }
      : {}),
    sourceEvidenceRefs: recruiting.map(
      (site) => `${input.version.id}#site:${site.id}`,
    ),
    remoteParticipation: remote,
    withinTravelPreference:
      definitive &&
      nearest?.distanceKm !== undefined &&
      maxTravelKm !== undefined
        ? nearest.distanceKm <= maxTravelKm
        : null,
    ...(!definitive
      ? {
          limitation: sourceConflict
            ? "Registry site recruitment records conflict."
            : freshness === "stale" || freshness === "unavailable"
              ? "Registry site status is not fresh enough for a definitive nearest-site claim."
              : !origin || origin.precision === "unknown"
                ? "A coarse travel origin is needed to calculate proximity."
                : "No registry-listed recruiting site has usable coordinates.",
        }
      : {}),
    warning:
      "Registry-listed recruiting does not confirm site capacity or an open enrollment slot.",
  };
}

function compareV5(left: TrialCandidate, right: TrialCandidate): number {
  const relevanceOrder = {
    "exact-phenotype": 0,
    "verified-molecular-basket": 1,
    "source-exact-unmapped": 2,
  } as const;
  const outlookOrder = {
    "strong-apparent-fit": 0,
    "possible-fit-confirmation-needed": 1,
    "known-conflict": 2,
  } as const;
  const conflictSegregation =
    Number(left.screeningOutlook?.state === "known-conflict") -
    Number(right.screeningOutlook?.state === "known-conflict");
  if (conflictSegregation !== 0) return conflictSegregation;
  const relevance =
    relevanceOrder[
      left.clinicalRelevance?.strength ?? "verified-molecular-basket"
    ] -
    relevanceOrder[
      right.clinicalRelevance?.strength ?? "verified-molecular-basket"
    ];
  if (relevance !== 0) return relevance;
  const outlook =
    outlookOrder[left.screeningOutlook?.state ?? "known-conflict"] -
    outlookOrder[right.screeningOutlook?.state ?? "known-conflict"];
  if (outlook !== 0) return outlook;
  const distance =
    (left.recruitingSiteProximity?.distanceKm ?? Number.POSITIVE_INFINITY) -
    (right.recruitingSiteProximity?.distanceKm ?? Number.POSITIVE_INFINITY);
  if (distance !== 0) return distance;
  const travel =
    Number(right.recruitingSiteProximity?.withinTravelPreference === true) -
    Number(left.recruitingSiteProximity?.withinTravelPreference === true);
  if (travel !== 0) return travel;
  const freshnessOrder = {
    current: 0,
    aging: 1,
    stale: 2,
    unavailable: 3,
    superseded: 4,
  } as const;
  const freshness =
    freshnessOrder[left.freshness] - freshnessOrder[right.freshness];
  if (freshness !== 0) return freshness;
  return (
    left.clusterId.localeCompare(right.clusterId) ||
    left.source.localeCompare(right.source) ||
    left.sourceRecordId.localeCompare(right.sourceRecordId) ||
    left.registryVersionId.localeCompare(right.registryVersionId)
  );
}

function selectV5Portfolio(candidates: TrialCandidate[]): TrialCandidate[] {
  const viable = candidates.filter(
    (candidate) => candidate.screeningOutlook?.state !== "known-conflict",
  );
  const selected: TrialCandidate[] = [];
  const diversity = new Set<string>();
  const keysFor = (candidate: TrialCandidate) => [
    ...candidate.phases.map((phase) => `phase:${phase}`),
    ...candidate.interventions.flatMap((intervention) => [
      ...intervention.modalities.map((value) => `modality:${value}`),
      ...intervention.mechanisms.map((value) => `mechanism:${value}`),
    ]),
    ...(candidate.recruitingSiteProximity?.country
      ? [`country:${candidate.recruitingSiteProximity.country}`]
      : []),
  ];
  for (const candidate of viable) {
    const keys = keysFor(candidate);
    if (selected.length === 0 || keys.some((key) => !diversity.has(key))) {
      selected.push(candidate);
      keys.forEach((key) => {
        diversity.add(key);
      });
    }
    if (selected.length === 6) break;
  }
  for (const candidate of viable) {
    if (selected.length === 6) break;
    if (!selected.includes(candidate)) selected.push(candidate);
  }
  const selectedIds = new Set(selected.map((candidate) => candidate.id));
  for (const candidate of candidates) {
    candidate.featured = selectedIds.has(candidate.id);
    candidate.portfolioStatus = candidate.featured
      ? "featured"
      : candidate.screeningOutlook?.state === "known-conflict"
        ? "excluded-known-conflict"
        : "deferred-similar";
    candidate.accountingState = candidate.featured
      ? "featured"
      : candidate.screeningOutlook?.state === "known-conflict"
        ? "excluded"
        : "deferred";
    candidate.accountingReason = candidate.featured
      ? "Included in the Review Portfolio as a viable, meaningfully distinct option."
      : candidate.screeningOutlook?.state === "known-conflict"
        ? "Excluded from the Review Portfolio because of a Verified Conflict; retained for audit."
        : "Retained in the complete set after the bounded Review Portfolio was filled.";
  }
  return selected;
}

function assignTier(
  findings: CriterionFinding[],
  conflicts: VerifiedConflict[],
): { tier: ReviewTier; reasons: string[] } {
  const rankingFindings = findings.filter(findingCanInfluenceRanking);
  if (conflicts.length > 0) {
    return {
      tier: "lower-priority-or-conflicts",
      reasons: ["One or more deterministic Verified Conflicts require review"],
    };
  }
  if (
    rankingFindings.some(
      (finding) =>
        finding.criterionKind === "exclusion" && finding.state === "met",
    )
  ) {
    return {
      tier: "lower-priority-or-conflicts",
      reasons: [
        "An exclusion criterion match requires deterministic or manual review and cannot promote this candidate",
      ],
    };
  }
  if (
    rankingFindings.some(
      (finding) =>
        finding.criterionKind === "inclusion" && finding.state === "met",
    )
  ) {
    const unknownCount = rankingFindings.filter(
      (finding) => finding.state === "unknown",
    ).length;
    return {
      tier: "review-first",
      reasons: [
        "Verified evidence supports clinical review",
        ...(unknownCount > 0
          ? [`${unknownCount} criteria remain unknown and require confirmation`]
          : []),
      ],
    };
  }
  return {
    tier: "possible-with-questions",
    reasons: ["Important criteria remain unknown"],
  };
}

/** Automatic and rejected model findings are presentation-only. */
export function findingCanInfluenceRanking(finding: CriterionFinding): boolean {
  return (
    finding.method === "deterministic" ||
    finding.reviewState === undefined ||
    finding.reviewState === "clinician-confirmed"
  );
}

function compareFactors(left: TrialCandidate, right: TrialCandidate): number {
  const tier = TIER_ORDER[left.reviewTier] - TIER_ORDER[right.reviewTier];
  if (tier !== 0) return tier;
  for (let index = 0; index < left.orderingFactors.length; index += 1) {
    const leftFactor = left.orderingFactors[index];
    const rightFactor = right.orderingFactors[index];
    if (!leftFactor || !rightFactor || leftFactor.value === rightFactor.value) {
      continue;
    }
    const leftValue = leftFactor.value ?? Number.NEGATIVE_INFINITY;
    const rightValue = rightFactor.value ?? Number.NEGATIVE_INFINITY;
    return leftFactor.direction === "higher-first"
      ? rightValue - leftValue
      : leftValue - rightValue;
  }
  return (
    left.clusterId.localeCompare(right.clusterId) ||
    left.sourceRecordId.localeCompare(right.sourceRecordId) ||
    left.registryVersionId.localeCompare(right.registryVersionId)
  );
}

function compareRankingV2(
  left: TrialCandidate,
  right: TrialCandidate,
  input: TrialAssessmentJobInput,
): number {
  const tier = TIER_ORDER[left.reviewTier] - TIER_ORDER[right.reviewTier];
  if (tier !== 0) return tier;
  const conflicts =
    left.verifiedConflicts.length - right.verifiedConflicts.length;
  if (conflicts !== 0) return conflicts;
  const scores = input.discoveryFitScoresByRegistryVersion ?? {};
  const discovery =
    (scores[right.registryVersionId] ?? 0) -
    (scores[left.registryVersionId] ?? 0);
  if (discovery !== 0) return discovery;
  return compareFactors(left, right);
}

function selectPortfolio(candidates: TrialCandidate[]): TrialCandidate[] {
  const selected: TrialCandidate[] = [];
  const diversity = new Set<string>();
  for (const candidate of candidates) {
    if (
      candidate.verifiedConflicts.length > 0 ||
      candidate.criterionFindings
        .filter(findingCanInfluenceRanking)
        .some(
          (finding) =>
            finding.criterionKind === "exclusion" && finding.state === "met",
        )
    ) {
      continue;
    }
    const keys = [
      ...candidate.phases.map((phase) => `phase:${phase}`),
      ...candidate.interventions.flatMap((intervention) => [
        ...intervention.modalities.map((value) => `modality:${value}`),
        ...intervention.mechanisms.map((value) => `mechanism:${value}`),
      ]),
      ...candidate.sites.map((site) => `site:${site.country ?? "unknown"}`),
    ];
    if (
      selected.length === 0 ||
      keys.length === 0 ||
      keys.some((key) => !diversity.has(key))
    ) {
      selected.push(candidate);
      for (const key of keys) diversity.add(key);
    }
    if (selected.length === 6) break;
  }
  const ids = new Set(selected.map((candidate) => candidate.id));
  for (const candidate of candidates) {
    candidate.featured = ids.has(candidate.id);
    candidate.accountingState = candidate.featured
      ? "featured"
      : candidate.verifiedConflicts.length > 0
        ? "excluded"
        : candidate.criterionFindings
              .filter(findingCanInfluenceRanking)
              .every((finding) => finding.state === "unknown")
          ? "unresolved"
          : "deferred";
    candidate.accountingReason = candidate.featured
      ? "Selected after safety tiering to preserve meaningful alternatives"
      : candidate.verifiedConflicts.length > 0
        ? "Excluded from the portfolio; retained for audit because of a Verified Conflict"
        : candidate.accountingState === "unresolved"
          ? "Retained for review because all criterion findings remain unknown"
          : "Deferred from the bounded portfolio and retained in the complete candidate view";
  }
  return selected;
}

export interface ModelFindingOutput {
  criterionId: string;
  state: "met" | "not_met" | "unknown";
  patientEvidenceRefs: string[];
  registryEvidenceRef: string;
  rationale?: string;
  reviewState?: CriterionFinding["reviewState"];
}

export function applyModelCriterionFindings(input: {
  criteria: RegistryCriterion[];
  patientEvidence: PatientEvidence[];
  registryVersionId: string;
  modelVersion: string;
  promptVersion?: string;
  requireRationale?: boolean;
  outputs: ModelFindingOutput[] | null;
}): CriterionFinding[] {
  const evidenceById = new Map(
    input.patientEvidence.map((evidence) => [evidence.id, evidence]),
  );
  const outputs = input.outputs ?? [];
  const criterionIds = new Set(input.criteria.map((criterion) => criterion.id));
  const exactCoverage =
    outputs.length === input.criteria.length &&
    outputs.every((output) => criterionIds.has(output.criterionId));
  return input.criteria.map((criterion) => {
    const matches = outputs.filter(
      (output) => output.criterionId === criterion.id,
    );
    const expectedRegistryRef = `${input.registryVersionId}#${criterion.id}`;
    const output = matches[0];
    const invalid =
      !exactCoverage ||
      matches.length !== 1 ||
      !output ||
      output.registryEvidenceRef !== expectedRegistryRef ||
      !["met", "not_met", "unknown"].includes(output.state) ||
      (input.requireRationale && !output.rationale?.trim()) ||
      new Set(output.patientEvidenceRefs).size !==
        output.patientEvidenceRefs.length ||
      (output.state !== "unknown" && output.patientEvidenceRefs.length === 0) ||
      output.patientEvidenceRefs.some((reference) => {
        const evidence = evidenceById.get(reference);
        if (evidence?.contradiction !== "none") return true;
        if (evidence.permittedUse === "trial-screening") {
          return !(
            evidence.verification === "verified" ||
            (input.requireRationale &&
              ["disease", "diagnosis", "treatment"].includes(evidence.kind) &&
              evidence.sourceId &&
              evidence.sourceDigest)
          );
        }
        return !(
          evidence.permittedUse === "eligibility-drafting" &&
          evidence.sourceId &&
          evidence.sourceDigest
        );
      });
    if (invalid) {
      return {
        criterionId: criterion.id,
        registryCriterionText: criterion.sourceText ?? criterion.text,
        plainLanguageExplanation: explainCriterion(criterion),
        criterionText: criterion.text,
        criterionKind: criterion.kind,
        state: "unknown",
        patientEvidenceRefs: [],
        registryEvidenceRef: expectedRegistryRef,
        missingEvidence: [
          matches.length === 0
            ? "Model output omitted this criterion"
            : "Model output failed evidence validation",
        ],
        method: "model-assisted",
        methodVersion: input.modelVersion,
        ...(input.requireRationale
          ? { reviewState: "automatic-unconfirmed" as const }
          : {}),
        // i18n-scan-ignore-next-line -- machine validation rationale, not UI copy
        rationale: "The automatic assessment could not be validated.",
        ...(input.promptVersion ? { promptVersion: input.promptVersion } : {}),
      };
    }
    return {
      criterionId: criterion.id,
      registryCriterionText: criterion.sourceText ?? criterion.text,
      plainLanguageExplanation: explainCriterion(criterion),
      criterionText: criterion.text,
      criterionKind: criterion.kind,
      state: output.state,
      patientEvidenceRefs: output.patientEvidenceRefs,
      registryEvidenceRef: output.registryEvidenceRef,
      missingEvidence:
        output.state === "unknown" ? ["Model assessment was inconclusive"] : [],
      method: "model-assisted",
      methodVersion: input.modelVersion,
      ...(output.reviewState || input.requireRationale
        ? {
            reviewState:
              output.reviewState ?? ("automatic-unconfirmed" as const),
          }
        : {}),
      rationale: output.rationale,
      ...(input.promptVersion ? { promptVersion: input.promptVersion } : {}),
    };
  });
}

// The same V1 referral policy must govern admission to the assessment
// budget and the final review portfolio. A search hit alone is not a site.
export function legacyReferralBlock(version: RegistryVersion) {
  if (trialRecruitment(version.recruitmentStatus) !== "open")
    return "Overall registration does not confirm open recruitment";
  if (!version.sites.some((site) => trialRecruitment(site.status) === "open"))
    return "No explicitly recruiting site was reported";
  if (
    !version.criteria.some(
      (criterion) =>
        criterion.assessmentScope !== "audit-only" && criterion.text.trim(),
    )
  )
    return "No assessable registry criteria were reported";
  return null;
}

export function runTrialCandidateAssessment(
  input: TrialAssessmentJobInput,
): TrialCandidateAssessment {
  validateInput(input);
  // Legacy ranking has no discovery policy. Retain historical records for
  // audit, but never let sparse closed records win by having fewer unknowns.
  const referralBlocked = new Set<string>();
  const candidates: TrialCandidate[] = input.registryVersions.flatMap(
    (version) => {
      const sites = enrichSiteFeasibility(version, input.snapshot);
      const assessedVersion = { ...version, sites };
      const assessedCriteria = assessedVersion.criteria.filter(
        (criterion) => criterion.assessmentScope !== "audit-only",
      );
      const referralBlock =
        input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_CONTRACT
          ? legacyReferralBlock(assessedVersion)
          : null;
      if (referralBlock) referralBlocked.add(version.id);
      const evaluated = assessedCriteria.map((criterion) =>
        evaluateCriterion(
          assessedVersion,
          criterion,
          input.snapshot.evidence,
          input.policyVersions.conflict,
          input.createdAt,
        ),
      );
      const deterministicFindings = evaluated.map((result) => result.finding);
      const modelFindings =
        input.modelAssessment ||
        input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT
          ? applyModelCriterionFindings({
              criteria: assessedCriteria,
              patientEvidence: input.snapshot.evidence,
              registryVersionId: version.id,
              modelVersion:
                input.modelAssessment?.modelVersion ?? "model-unavailable",
              promptVersion:
                input.modelAssessment?.promptVersion ?? "eligibility-prompt/1",
              requireRationale:
                input.contractVersion ===
                TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT,
              outputs:
                input.modelAssessment?.outputsByRegistryVersion[version.id] ??
                null,
            })
          : null;
      const findings = deterministicFindings.map((finding, index) =>
        finding.state !== "unknown"
          ? finding
          : (modelFindings?.[index] ?? finding),
      );
      const rankingFindings = deterministicFindings.map((finding, index) =>
        modelFindings?.[index] &&
        modelFindings[index]?.reviewState !== "automatic-unconfirmed" &&
        !modelFindings[index]?.reviewState?.endsWith("-rejected")
          ? (modelFindings[index] as CriterionFinding)
          : finding,
      );
      const conflicts = evaluated
        .map((result) => result.conflict)
        .filter((value): value is VerifiedConflict => Boolean(value));
      const clinicalRelevance =
        input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT
          ? buildClinicalRelevance({
              version: assessedVersion,
              evidence: input.snapshot.evidence,
              assessedAt: input.createdAt,
              policyVersion:
                input.policyVersions.clinicalRelevance ??
                "clinical-relevance/1",
            })
          : null;
      if (
        input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT &&
        !clinicalRelevance
      ) {
        return [];
      }
      const screeningOutlook =
        input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT
          ? buildScreeningOutlook({
              version: assessedVersion,
              findings,
              conflicts,
              clinicalRelevance:
                clinicalRelevance as ClinicalRelevanceRationale,
              policyVersion:
                input.policyVersions.screeningOutlook ?? "screening-outlook/1",
            })
          : null;
      const proximity =
        input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT
          ? buildRecruitingSiteProximity({
              version: assessedVersion,
              sites,
              snapshot: input.snapshot,
              assessedAt: input.createdAt,
            })
          : null;
      const tier = screeningOutlook
        ? screeningOutlook.state === "known-conflict"
          ? {
              tier: "lower-priority-or-conflicts" as const,
              reasons: screeningOutlook.reasons,
            }
          : screeningOutlook.state === "strong-apparent-fit"
            ? {
                tier: "review-first" as const,
                reasons: screeningOutlook.reasons,
              }
            : {
                tier: "possible-with-questions" as const,
                reasons: screeningOutlook.reasons,
              }
        : assignTier(rankingFindings, conflicts);
      return [
        {
          id: `candidate:${version.id}`,
          clusterId:
            version.clusterId ??
            `record:${version.source}:${version.sourceRecordId}`,
          registryVersionId: version.id,
          source: version.source,
          sourceRecordId: version.sourceRecordId,
          title: version.title ?? version.sourceRecordId,
          reviewTier: referralBlock
            ? ("lower-priority-or-conflicts" as const)
            : tier.tier,
          tierReasons: referralBlock
            ? [referralBlock, ...tier.reasons]
            : tier.reasons,
          orderingFactors: buildOrderingFactors(
            assessedVersion,
            input,
            rankingFindings,
          ),
          criterionFindings: findings,
          verifiedConflicts: conflicts,
          interventions: assessedVersion.interventions,
          phases: assessedVersion.phases,
          sites,
          freshness: proximity?.freshness ?? version.freshness,
          featured: false,
          accountingState: "retained" as const,
          accountingReason: "Retained for assessment",
          ...(clinicalRelevance ? { clinicalRelevance } : {}),
          ...(screeningOutlook ? { screeningOutlook } : {}),
          ...(proximity ? { recruitingSiteProximity: proximity } : {}),
        } satisfies TrialCandidate,
      ];
    },
  );
  candidates.sort(
    (left, right) =>
      Number(referralBlocked.has(left.registryVersionId)) -
        Number(referralBlocked.has(right.registryVersionId)) ||
      (input.policyVersions.ranking === "ranking/4"
        ? compareV5(left, right)
        : input.policyVersions.ranking === "ranking/2" ||
            input.policyVersions.ranking === "ranking/3"
          ? compareRankingV2(left, right, input)
          : compareFactors(left, right)),
  );
  if (input.policyVersions.ranking === "ranking/4") {
    for (const [index, candidate] of candidates.entries()) {
      candidate.canonicalRank = index + 1;
      candidate.rankingReasons = [
        `Clinical relevance: ${candidate.clinicalRelevance?.summary ?? "not recorded"}`,
        `Screening outlook: ${candidate.screeningOutlook?.label ?? "not recorded"}`,
        candidate.recruitingSiteProximity?.status === "definitive"
          ? `Nearest registry-listed recruiting site: ${candidate.recruitingSiteProximity.distanceKm} km straight-line distance.`
          : `Recruiting site proximity: ${candidate.recruitingSiteProximity?.limitation ?? "not available"}`,
        `Registry freshness: ${candidate.freshness}.`,
      ];
    }
  }
  const portfolio =
    input.policyVersions.portfolio === "portfolio/2"
      ? selectV5Portfolio(candidates)
      : selectPortfolio(
          candidates.filter(
            (candidate) => !referralBlocked.has(candidate.registryVersionId),
          ),
        );
  if (input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT) {
    const selectedForEligibility = new Set([
      ...portfolio.map((candidate) => candidate.id),
      ...candidates.slice(0, 10).map((candidate) => candidate.id),
    ]);
    const versions = new Map(
      input.registryVersions.map((version) => [version.id, version]),
    );
    for (const candidate of candidates) {
      const selected = selectedForEligibility.has(candidate.id);
      const automatic = candidate.criterionFindings.filter(
        (finding) => finding.reviewState === "automatic-unconfirmed",
      );
      const totalCriteria =
        versions
          .get(candidate.registryVersionId)
          ?.criteria.filter(
            (criterion) => criterion.assessmentScope !== "audit-only",
          ).length ?? 0;
      const validationFailed = automatic.some((finding) =>
        finding.missingEvidence.some((message) =>
          /omitted|failed evidence validation/iu.test(message),
        ),
      );
      candidate.eligibilityAssessment = {
        policyVersion: "eligibility-assessment/1",
        status: !selected
          ? "not-requested"
          : !input.modelAssessment
            ? "failed"
            : validationFailed
              ? "partial"
              : "complete",
        assessedCriteria: selected && input.modelAssessment ? totalCriteria : 0,
        totalCriteria: selected ? totalCriteria : 0,
        automaticSupportedCount: automatic.filter(
          (finding) =>
            finding.criterionKind === "inclusion" && finding.state === "met",
        ).length,
        automaticPossibleExclusionCount: automatic.filter(
          (finding) =>
            (finding.criterionKind === "exclusion" &&
              finding.state === "met") ||
            (finding.criterionKind === "inclusion" &&
              finding.state === "not_met"),
        ).length,
        automaticUnknownCount: automatic.filter(
          (finding) => finding.state === "unknown",
        ).length,
        ...(input.modelAssessment
          ? {
              modelVersion: input.modelAssessment.modelVersion,
              ...(input.modelAssessment.promptVersion
                ? { promptVersion: input.modelAssessment.promptVersion }
                : {}),
            }
          : {}),
        ...(!input.modelAssessment && selected
          ? { failureCodes: ["eligibility-assessment-not-executed"] }
          : {}),
      };
    }
  }
  const sourceWarnings = input.sources.flatMap((manifest) =>
    manifest.status === "complete"
      ? []
      : [`${manifest.source} coverage was ${manifest.status}`],
  );
  if (
    input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT &&
    input.registryVersions.some(
      (version) =>
        version.criteria.some(
          (criterion) => criterion.assessmentScope !== "audit-only",
        ) &&
        version.criteria.every((criterion) => !criterion.deterministicRule),
    )
  ) {
    sourceWarnings.push(
      "Some registry criteria have no governed deterministic comparison rule; their Screening Outlook remains Possible fit—confirmation needed.",
    );
  }
  return {
    id: input.assessmentId,
    patientId: input.snapshot.patientId,
    snapshotId: input.snapshot.id,
    createdAt: input.createdAt,
    contractVersion: input.contractVersion,
    lifecycle: "current",
    policyVersions: input.policyVersions,
    patientSnapshot: input.snapshot,
    registryVersions:
      input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT
        ? input.registryVersions.filter((version) =>
            candidates.some(
              (candidate) => candidate.registryVersionId === version.id,
            ),
          )
        : input.registryVersions,
    registryVersionIds: (input.contractVersion ===
    TRIAL_CANDIDATE_ASSESSMENT_V5_CONTRACT
      ? candidates.map((candidate) => candidate.registryVersionId)
      : input.registryVersions.map((version) => version.id)
    ).sort(),
    coverage: input.sources,
    candidates,
    portfolio,
    sourceWarnings,
    generatedBy:
      input.modelAssessment ||
      input.contractVersion === TRIAL_CANDIDATE_ASSESSMENT_V4_CONTRACT
        ? "mixed"
        : "deterministic",
  };
}
