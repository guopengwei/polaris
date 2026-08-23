import type { PatientSnapshot, RegistryVersion } from "./contracts";

export const ONCOLOGY_STUDY_SCOPE_POLICY_VERSION =
  "oncology-study-scope/1" as const;

export type OncologyStudyScope =
  | "cancer-directed-treatment"
  | "supportive-or-procedural"
  | "diagnostic-or-screening"
  | "unclear";

export interface OncologyStudyScopeDecision {
  classification: OncologyStudyScope;
  reasons: string[];
  policyVersion: typeof ONCOLOGY_STUDY_SCOPE_POLICY_VERSION;
  registryEvidenceRefs: string[];
}

const DIRECT_TYPES = new Set(["drug", "biological", "radiation", "genetic"]);
const TUMOR_DIRECTED = [
  "resection",
  "hepatectomy",
  "ablation",
  "embolization",
  "brachytherapy",
] as const;
const PROCEDURAL_OR_SUPPORTIVE = [
  "ercp",
  "cannulation",
  "fistulotomy",
  "drainage",
  "stenting",
  "stent",
  "rehabilitation",
  "prehabilitation",
  "symptom management",
  "symptom-management",
  "quality of life",
  "quality-of-life",
  "supportive care",
  "palliative care",
] as const;
const DIAGNOSTIC = [
  "diagnostic",
  "diagnosis",
  "screening",
  "early detection",
  "detect cancer",
  "surveillance imaging",
  "biopsy",
  "imaging",
] as const;
const CANCER_WORDS = [
  "cancer",
  "carcinoma",
  "neoplasm",
  "tumor",
  "tumour",
  "malignan",
  "leukemia",
  "lymphoma",
  "sarcoma",
] as const;

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/gu, " ").trim();
}

function registryText(version: RegistryVersion): string {
  return normalize(
    [
      version.title,
      version.briefSummary,
      version.detailedDescription,
      ...version.rawDiseaseTerms,
      ...version.interventions.flatMap((intervention) => [
        intervention.sourceName,
        intervention.type,
        ...intervention.modalities,
        ...intervention.mechanisms,
        ...intervention.targets,
      ]),
    ]
      .filter(Boolean)
      .join(" "),
  );
}

function includesAny(text: string, terms: readonly string[]): boolean {
  return terms.some((term) => text.includes(term));
}

function cancerConditionMatches(
  snapshot: PatientSnapshot,
  version: RegistryVersion,
): boolean {
  const selectedDiseases = snapshot.evidence
    .filter(
      (fact) =>
        fact.permittedUse === "trial-screening" &&
        fact.contradiction === "none" &&
        /^(disease|diagnosis|cancer)$/iu.test(fact.kind),
    )
    .map((fact) => normalize(fact.value));
  const conditions = version.rawDiseaseTerms.map(normalize);
  return conditions.some(
    (condition) =>
      includesAny(condition, CANCER_WORDS) ||
      selectedDiseases.some(
        (disease) => disease.includes(condition) || condition.includes(disease),
      ),
  );
}

export function classifyOncologyStudyScope(input: {
  snapshot: PatientSnapshot;
  registryVersion: RegistryVersion;
}): OncologyStudyScopeDecision {
  const version = input.registryVersion;
  const text = registryText(version);
  const interventionTypes = version.interventions.map((intervention) =>
    normalize(intervention.type),
  );
  const evidenceRefs = [
    `${version.sourceRecordId}#protocolSection.identificationModule`,
    `${version.sourceRecordId}#protocolSection.conditionsModule.conditions`,
    ...version.interventions.map((intervention) => intervention.provenance),
  ];
  const result = (
    classification: OncologyStudyScope,
    ...reasons: string[]
  ): OncologyStudyScopeDecision => ({
    classification,
    reasons,
    policyVersion: ONCOLOGY_STUDY_SCOPE_POLICY_VERSION,
    registryEvidenceRefs: Array.from(new Set(evidenceRefs)).sort(),
  });

  if (
    normalize(version.studyType ?? "") &&
    normalize(version.studyType ?? "") !== "interventional"
  ) {
    return result("diagnostic-or-screening", "non-interventional-study");
  }
  if (includesAny(text, PROCEDURAL_OR_SUPPORTIVE)) {
    return result(
      "supportive-or-procedural",
      "explicit-supportive-or-non-tumor-procedural-intent",
    );
  }
  if (
    normalize(version.primaryPurpose ?? "") === "diagnostic" ||
    normalize(version.primaryPurpose ?? "") === "screening" ||
    includesAny(text, DIAGNOSTIC)
  ) {
    return result("diagnostic-or-screening", "diagnostic-or-screening-intent");
  }
  if (
    includesAny(text, TUMOR_DIRECTED) &&
    interventionTypes.some((type) => type === "procedure" || type === "device")
  ) {
    return result(
      "cancer-directed-treatment",
      "explicit-tumor-directed-procedure",
    );
  }
  if (
    cancerConditionMatches(input.snapshot, version) &&
    interventionTypes.some((type) => DIRECT_TYPES.has(type))
  ) {
    return result(
      "cancer-directed-treatment",
      "cancer-condition-with-presumptive-treatment-intervention",
    );
  }
  return result("unclear", "insufficient-cancer-directed-treatment-evidence");
}
