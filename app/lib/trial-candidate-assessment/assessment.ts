import type {
  CriterionFinding,
  OrderingFactor,
  PatientEvidence,
  RegistryCriterion,
  RegistryVersion,
  ReviewTier,
  TrialAssessmentJobInput,
  TrialCandidate,
  TrialCandidateAssessment,
  VerifiedConflict,
} from "./contracts";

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
  const target = normalize(rule.value);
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
    const value = normalize(fact.value);
    if (rule.operator === "equals") return value === target;
    return value.includes(target);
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
  const supported = findings.filter(
    (finding) => finding.state === "met",
  ).length;
  const unknown = findings.filter(
    (finding) => finding.state === "unknown",
  ).length;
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
    {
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

function assignTier(
  findings: CriterionFinding[],
  conflicts: VerifiedConflict[],
): { tier: ReviewTier; reasons: string[] } {
  if (conflicts.length > 0) {
    return {
      tier: "lower-priority-or-conflicts",
      reasons: ["One or more deterministic Verified Conflicts require review"],
    };
  }
  if (
    findings.some(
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
    findings.some(
      (finding) =>
        finding.criterionKind === "inclusion" && finding.state === "met",
    )
  ) {
    const unknownCount = findings.filter(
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

function selectPortfolio(candidates: TrialCandidate[]): TrialCandidate[] {
  const selected: TrialCandidate[] = [];
  const diversity = new Set<string>();
  for (const candidate of candidates) {
    if (
      candidate.verifiedConflicts.length > 0 ||
      candidate.criterionFindings.some(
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
        : candidate.criterionFindings.every(
              (finding) => finding.state === "unknown",
            )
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
}

export function applyModelCriterionFindings(input: {
  criteria: RegistryCriterion[];
  patientEvidence: PatientEvidence[];
  registryVersionId: string;
  modelVersion: string;
  outputs: ModelFindingOutput[] | null;
}): CriterionFinding[] {
  const evidenceById = new Map(
    input.patientEvidence.map((evidence) => [evidence.id, evidence]),
  );
  const outputs = input.outputs ?? [];
  return input.criteria.map((criterion) => {
    const matches = outputs.filter(
      (output) => output.criterionId === criterion.id,
    );
    const expectedRegistryRef = `${input.registryVersionId}#${criterion.id}`;
    const output = matches[0];
    const invalid =
      matches.length !== 1 ||
      !output ||
      output.registryEvidenceRef !== expectedRegistryRef ||
      (output.state !== "unknown" && output.patientEvidenceRefs.length === 0) ||
      output.patientEvidenceRefs.some((reference) => {
        const evidence = evidenceById.get(reference);
        return (
          evidence?.verification !== "verified" ||
          evidence.contradiction !== "none" ||
          evidence.permittedUse !== "trial-screening"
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
    };
  });
}

export function runTrialCandidateAssessment(
  input: TrialAssessmentJobInput,
): TrialCandidateAssessment {
  validateInput(input);
  const candidates = input.registryVersions.map((version) => {
    const sites = enrichSiteFeasibility(version, input.snapshot);
    const assessedVersion = { ...version, sites };
    const evaluated = assessedVersion.criteria.map((criterion) =>
      evaluateCriterion(
        assessedVersion,
        criterion,
        input.snapshot.evidence,
        input.policyVersions.conflict,
        input.createdAt,
      ),
    );
    const deterministicFindings = evaluated.map((result) => result.finding);
    const modelFindings = input.modelAssessment
      ? applyModelCriterionFindings({
          criteria: assessedVersion.criteria,
          patientEvidence: input.snapshot.evidence,
          registryVersionId: version.id,
          modelVersion: input.modelAssessment.modelVersion,
          outputs:
            input.modelAssessment.outputsByRegistryVersion[version.id] ?? null,
        })
      : null;
    const findings = deterministicFindings.map((finding, index) =>
      finding.state !== "unknown"
        ? finding
        : (modelFindings?.[index] ?? finding),
    );
    const conflicts = evaluated
      .map((result) => result.conflict)
      .filter((value): value is VerifiedConflict => Boolean(value));
    const tier = assignTier(findings, conflicts);
    return {
      id: `candidate:${version.id}`,
      clusterId:
        version.clusterId ??
        `record:${version.source}:${version.sourceRecordId}`,
      registryVersionId: version.id,
      source: version.source,
      sourceRecordId: version.sourceRecordId,
      title: version.title ?? version.sourceRecordId,
      reviewTier: tier.tier,
      tierReasons: tier.reasons,
      orderingFactors: buildOrderingFactors(assessedVersion, input, findings),
      criterionFindings: findings,
      verifiedConflicts: conflicts,
      interventions: assessedVersion.interventions,
      phases: assessedVersion.phases,
      sites,
      freshness: version.freshness,
      featured: false,
      accountingState: "retained" as const,
      accountingReason: "Retained for assessment",
    } satisfies TrialCandidate;
  });
  candidates.sort(compareFactors);
  const portfolio = selectPortfolio(candidates);
  const sourceWarnings = input.sources.flatMap((manifest) =>
    manifest.status === "complete"
      ? []
      : [`${manifest.source} coverage was ${manifest.status}`],
  );
  return {
    id: input.assessmentId,
    patientId: input.snapshot.patientId,
    snapshotId: input.snapshot.id,
    createdAt: input.createdAt,
    contractVersion: input.contractVersion,
    lifecycle: "current",
    policyVersions: input.policyVersions,
    patientSnapshot: input.snapshot,
    registryVersions: input.registryVersions,
    registryVersionIds: input.registryVersions
      .map((version) => version.id)
      .sort(),
    coverage: input.sources,
    candidates,
    portfolio,
    sourceWarnings,
    generatedBy: input.modelAssessment ? "mixed" : "deterministic",
  };
}
