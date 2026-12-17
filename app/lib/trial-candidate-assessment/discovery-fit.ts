import type {
  DiscoveryCoverageCounts,
  DiscoveryDecision,
  DiscoveryFitFactor,
  DiscoveryFitFactorName,
  PatientEvidence,
  PatientSnapshot,
  RegistryVersion,
} from "./contracts";
import { classifyOncologyStudyScope } from "./study-scope";

export const DISCOVERY_FIT_POLICY_VERSION = "discovery-fit/1" as const;
export const DISCOVERY_FIT_V2_POLICY_VERSION = "discovery-fit/2" as const;
export const DISCOVERY_FIT_CUTOFF = 45;

export const DISCOVERY_FIT_WEIGHTS = {
  disease: 40,
  subtype: 30,
  biomarker: 12,
  mutation: 18,
  exactVariant: 8,
  stage: 3,
  therapyTheme: 4,
  status: 5,
} as const;

export const DISCOVERY_FIT_STATUS_SCORE = new Map<string, number>([
  ["recruiting", 25],
  ["enrolling by invitation", 18],
  ["not yet recruiting", 12],
  ["active not recruiting", 4],
  ["available", 6],
  ["suspended", -20],
  ["terminated", -30],
  ["withdrawn", -35],
  ["completed", -15],
  ["not recruiting", -10],
  ["unknown", -2],
]);

const THERAPY_THEME_TERMS = [
  "targeted therapy",
  "tyrosine kinase inhibitor",
  "tki",
  "immunotherapy",
  "checkpoint inhibitor",
  "pd 1",
  "pd l1",
  "ctla 4",
  "cell therapy",
  "car t",
  "til",
  "adoptive cell",
];

const BASKET_TRIAL_TERMS = [
  "solid tumor",
  "solid tumors",
  "solid tumour",
  "solid tumours",
  "advanced malignancy",
  "advanced malignancies",
  "advanced cancer",
  "advanced cancers",
];

const CURATED_DISEASE_ALIAS_GROUPS = [
  ["bile duct malignant neoplasm", "cholangiocarcinoma"],
  ["non small cell lung cancer", "non small cell lung carcinoma", "nsclc"],
] as const;

function normalize(value: string): string {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("en-US")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

function normalizedStatus(value: string | undefined): string {
  return normalize(value ?? "unknown");
}

function screeningEvidence(snapshot: PatientSnapshot): PatientEvidence[] {
  return snapshot.evidence.filter(
    (evidence) =>
      evidence.contradiction === "none" &&
      evidence.permittedUse === "trial-screening",
  );
}

function registryText(version: RegistryVersion): string {
  return normalize(
    [
      version.title,
      version.briefSummary,
      version.detailedDescription,
      ...version.rawDiseaseTerms,
      version.rawEligibilityText,
      ...version.diseaseAnnotations.flatMap((annotation) => [
        annotation.code,
        annotation.label,
        annotation.evidence,
      ]),
      ...version.criteria.flatMap((criterion) => [
        criterion.text,
        criterion.sourceText,
        criterion.groupSourceText,
      ]),
      ...version.interventions.flatMap((intervention) => [
        intervention.sourceName,
        intervention.type,
        ...intervention.modalities,
        ...intervention.mechanisms,
        ...intervention.targets,
      ]),
    ]
      .filter((value): value is string => typeof value === "string")
      .join("\n"),
  );
}

function evidenceOfKind(
  evidence: PatientEvidence[],
  pattern: RegExp,
): PatientEvidence[] {
  return evidence.filter((item) => pattern.test(normalize(item.kind)));
}

function overlaps(text: string, value: string): boolean {
  const term = normalize(value);
  return term.length >= 2 && text.includes(term);
}

function matchingEvidence(
  evidence: PatientEvidence[],
  text: string,
): PatientEvidence[] {
  return evidence.filter((item) => overlaps(text, item.value));
}

function matchingDiseaseEvidence(
  evidence: PatientEvidence[],
  text: string,
): PatientEvidence[] {
  return evidence.filter((item) => {
    const values = Array.from(
      new Set(
        [item.value, ...item.value.split(/[()[\]/|,;]+/u)]
          .map(normalize)
          .filter((value) => value.length >= 2),
      ),
    );
    return values.some((value) => {
      if (text.includes(value)) return true;
      const aliases = CURATED_DISEASE_ALIAS_GROUPS.find((group) =>
        group.some((alias) => alias === value),
      );
      return aliases?.some((alias) => text.includes(alias)) ?? false;
    });
  });
}

function exactVariantEvidence(
  evidence: PatientEvidence[],
  text: string,
): PatientEvidence[] {
  return evidence.filter((item) => {
    const variants = item.value
      .toUpperCase()
      .match(/\b[A-Z][0-9]{1,4}[A-Z]\b/gu);
    return (
      variants?.some((variant) => text.includes(normalize(variant))) ?? false
    );
  });
}

function factor(
  name: DiscoveryFitFactorName,
  score: number,
  evidence: PatientEvidence[] = [],
): DiscoveryFitFactor {
  return {
    factor: name,
    score,
    evidenceRefs: Array.from(new Set(evidence.map((item) => item.id)))
      .sort()
      .slice(0, 32),
  };
}

function clampScore(score: number): number {
  return Math.round(Math.max(0, Math.min(100, score)));
}

export function passesDiscoveryFitCutoff(score: number): boolean {
  return clampScore(score) >= DISCOVERY_FIT_CUTOFF;
}

export function evaluateDiscoveryFit(input: {
  snapshot: PatientSnapshot;
  registryVersion: RegistryVersion;
  laneProvenance: string[];
}): DiscoveryDecision {
  const studyType = normalize(input.registryVersion.studyType ?? "");
  const primaryPurpose = normalize(input.registryVersion.primaryPurpose ?? "");
  const scopeReasons = [
    ...(studyType && studyType !== "interventional"
      ? ["study-type-out-of-scope"]
      : []),
    ...(primaryPurpose && primaryPurpose !== "treatment"
      ? ["primary-purpose-out-of-scope"]
      : []),
  ];
  const evidence = screeningEvidence(input.snapshot);
  const verifiedEvidence = evidence.filter(
    (item) => item.verification === "verified",
  );
  const text = registryText(input.registryVersion);
  const isBasket = BASKET_TRIAL_TERMS.some((term) =>
    text.includes(normalize(term)),
  );
  const disease = matchingDiseaseEvidence(
    evidenceOfKind(evidence, /^(disease|diagnosis|cancer)$/u),
    text,
  );
  if (
    evidenceOfKind(evidence, /^(disease|diagnosis|cancer)$/u).length > 0 &&
    disease.length === 0 &&
    !isBasket
  ) {
    scopeReasons.push("condition-out-of-scope");
  }
  const subtype = matchingEvidence(evidenceOfKind(evidence, /subtype/u), text);
  const biomarkers = matchingEvidence(
    evidenceOfKind(verifiedEvidence, /biomarker/u),
    text,
  );
  const mutations = matchingEvidence(
    evidenceOfKind(verifiedEvidence, /(mutation|variant|genomic)/u),
    text,
  );
  const variants = exactVariantEvidence([...biomarkers, ...mutations], text);
  const stages = matchingEvidence(evidenceOfKind(evidence, /stage/u), text);
  const therapyTheme = THERAPY_THEME_TERMS.some((term) =>
    text.includes(normalize(term)),
  );
  const rawStatus = DISCOVERY_FIT_STATUS_SCORE.get(
    normalizedStatus(input.registryVersion.recruitmentStatus),
  );
  const status =
    DISCOVERY_FIT_WEIGHTS.status +
    (rawStatus ?? DISCOVERY_FIT_STATUS_SCORE.get("unknown") ?? 0) / 5;
  const factors = [
    factor(
      "disease",
      disease.length > 0 ? DISCOVERY_FIT_WEIGHTS.disease : 0,
      disease,
    ),
    factor(
      "subtype",
      subtype.length > 0 ? DISCOVERY_FIT_WEIGHTS.subtype : 0,
      subtype,
    ),
    factor(
      "biomarker",
      biomarkers.length > 0 ? DISCOVERY_FIT_WEIGHTS.biomarker : 0,
      biomarkers,
    ),
    factor(
      "mutation",
      mutations.length > 0 ? DISCOVERY_FIT_WEIGHTS.mutation : 0,
      mutations,
    ),
    factor(
      "exact-variant",
      variants.length > 0 ? DISCOVERY_FIT_WEIGHTS.exactVariant : 0,
      variants,
    ),
    factor(
      "stage",
      stages.length > 0 ? DISCOVERY_FIT_WEIGHTS.stage : 0,
      stages,
    ),
    factor(
      "therapy-theme",
      therapyTheme ? DISCOVERY_FIT_WEIGHTS.therapyTheme : 0,
    ),
    factor("status", status),
  ] satisfies DiscoveryFitFactor[];
  const scoredValue = clampScore(
    factors.reduce((total, item) => total + item.score, 0),
  );
  const score = scopeReasons.length > 0 ? 0 : scoredValue;
  const basketOverride =
    scopeReasons.length === 0 &&
    !passesDiscoveryFitCutoff(score) &&
    isBasket &&
    (biomarkers.length > 0 || mutations.length > 0);
  const persistedFactors =
    scopeReasons.length > 0
      ? factors.map((item) => ({ ...item, score: 0, evidenceRefs: [] }))
      : factors;
  return {
    registryVersionId: input.registryVersion.id,
    sourceRecordId: input.registryVersion.sourceRecordId,
    policyVersion: DISCOVERY_FIT_POLICY_VERSION,
    score,
    factors: persistedFactors,
    outcome:
      scopeReasons.length > 0
        ? "scope-excluded"
        : passesDiscoveryFitCutoff(score)
          ? "retained"
          : basketOverride
            ? "override-retained"
            : "deferred",
    reasons:
      scopeReasons.length > 0
        ? scopeReasons
        : [
            passesDiscoveryFitCutoff(score)
              ? "discovery-fit-cutoff-met"
              : basketOverride
                ? "verified-basket-biomarker-overlap"
                : "discovery-fit-cutoff-not-met",
          ],
    laneProvenance: Array.from(new Set(input.laneProvenance)).sort(),
    payloadDigest: input.registryVersion.payloadDigest,
    basketOverride,
  };
}

export function applyDiscoveryFitPolicy(input: {
  snapshot: PatientSnapshot;
  registryVersions: RegistryVersion[];
  laneProvenanceByRegistryVersion: Record<string, string[]>;
}): {
  registryVersions: RegistryVersion[];
  decisions: DiscoveryDecision[];
  coverage: DiscoveryCoverageCounts;
} {
  const decisions = input.registryVersions.map((registryVersion) =>
    evaluateDiscoveryFit({
      snapshot: input.snapshot,
      registryVersion,
      laneProvenance:
        input.laneProvenanceByRegistryVersion[registryVersion.id] ?? [],
    }),
  );
  const retainedIds = new Set(
    decisions.flatMap((decision) =>
      decision.outcome === "retained" ||
      decision.outcome === "override-retained"
        ? [decision.registryVersionId]
        : [],
    ),
  );
  return {
    registryVersions: input.registryVersions.filter((version) =>
      retainedIds.has(version.id),
    ),
    decisions,
    coverage: {
      discovered: decisions.length,
      scopeExcluded: decisions.filter(
        (decision) => decision.outcome === "scope-excluded",
      ).length,
      assessed: decisions.filter(
        (decision) => decision.outcome !== "scope-excluded",
      ).length,
      deferred: decisions.filter((decision) => decision.outcome === "deferred")
        .length,
      overrideRetained: decisions.filter(
        (decision) => decision.outcome === "override-retained",
      ).length,
    },
  };
}

export function evaluateDiscoveryFitV2(input: {
  snapshot: PatientSnapshot;
  registryVersion: RegistryVersion;
  laneProvenance: string[];
}): DiscoveryDecision {
  const scope = classifyOncologyStudyScope(input);
  const fit = evaluateDiscoveryFit({
    ...input,
    registryVersion: {
      ...input.registryVersion,
      studyType: "INTERVENTIONAL",
      primaryPurpose: "TREATMENT",
    },
  });
  const outcome =
    scope.classification === "supportive-or-procedural" ||
    scope.classification === "diagnostic-or-screening"
      ? "scope-excluded"
      : scope.classification === "unclear"
        ? "deferred"
        : fit.outcome;
  const inScope = scope.classification === "cancer-directed-treatment";
  return {
    ...fit,
    policyVersion: DISCOVERY_FIT_V2_POLICY_VERSION,
    score: inScope ? fit.score : 0,
    factors: inScope
      ? fit.factors
      : fit.factors.map((factor) => ({
          ...factor,
          score: 0,
          evidenceRefs: [],
        })),
    outcome,
    reasons:
      scope.classification === "cancer-directed-treatment"
        ? fit.reasons
        : scope.reasons,
    basketOverride: inScope && fit.basketOverride,
    studyScope: scope.classification,
    scopeReasons: scope.reasons,
    scopePolicyVersion: scope.policyVersion,
    registryEvidenceRefs: scope.registryEvidenceRefs,
  };
}

export function applyDiscoveryFitPolicyV2(input: {
  snapshot: PatientSnapshot;
  registryVersions: RegistryVersion[];
  laneProvenanceByRegistryVersion: Record<string, string[]>;
}): {
  registryVersions: RegistryVersion[];
  decisions: DiscoveryDecision[];
  coverage: DiscoveryCoverageCounts;
} {
  const decisions = input.registryVersions.map((registryVersion) =>
    evaluateDiscoveryFitV2({
      snapshot: input.snapshot,
      registryVersion,
      laneProvenance:
        input.laneProvenanceByRegistryVersion[registryVersion.id] ?? [],
    }),
  );
  const retainedIds = new Set(
    decisions.flatMap((decision) =>
      decision.outcome === "retained" ||
      decision.outcome === "override-retained"
        ? [decision.registryVersionId]
        : [],
    ),
  );
  return {
    registryVersions: input.registryVersions.filter((version) =>
      retainedIds.has(version.id),
    ),
    decisions,
    coverage: {
      discovered: decisions.length,
      scopeExcluded: decisions.filter(
        (decision) => decision.outcome === "scope-excluded",
      ).length,
      assessed: decisions.filter(
        (decision) => decision.outcome !== "scope-excluded",
      ).length,
      deferred: decisions.filter((decision) => decision.outcome === "deferred")
        .length,
      overrideRetained: decisions.filter(
        (decision) => decision.outcome === "override-retained",
      ).length,
    },
  };
}
