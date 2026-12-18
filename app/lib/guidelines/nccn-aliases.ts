const DEFAULT_GUIDELINE_STOP_WORDS = new Set([
  "adult",
  "advanced",
  "and",
  "cancer",
  "cancers",
  "carcinoma",
  "cell",
  "children",
  "early",
  "guideline",
  "guidelines",
  "in",
  "locally",
  "stage",
  "the",
]);

export const LEGACY_NCCN_GUIDELINE_ALIASES: Record<string, string> = {
  "Acute Lymphoblastic Leukemia in Adult": "Acute Lymphoblastic Leukemia",
  "Acute Lymphoblastic Leukemia in Children":
    "Pediatric Acute Lymphoblastic Leukemia",
  "Adrenal Tumors": "Neuroendocrine and Adrenal Tumors",
  "Anal Cancer": "Anal Carcinoma",
  "Brain Cancer Glioma": "Central Nervous System Cancers",
  "Breast Cancer Ductal Carcinoma In Situ": "Breast Cancer",
  "Breast Cancer Inflammatory Breast Cancer": "Breast Cancer",
  "Breast Cancer Invasive Breast Cancer": "Breast Cancer",
  "Breast Cancer Metastatic Breast Cancer": "Breast Cancer",
  "Chronic Lymphocytic Leukemia":
    "Chronic Lymphocytic Leukemia and Small Lymphocytic Lymphoma",
  "Cutaneous B-Cell Lymphomas": "Cutaneous Lymphomas",
  "Cutaneous T-Cell Lymphomas": "Cutaneous Lymphomas",
  "Diffuse Large B-Cell Lymphomas": "B-Cell Lymphomas",
  "Esophageal Cancer": "Esophageal and Esophagogastric Junction Cancers",
  "Follicular Lymphoma": "B-Cell Lymphomas",
  "Gallbladder and Bile Duct Cancers": "Biliary Tract Cancers",
  "Hodgkin Lymphoma in Adults": "Hodgkin Lymphoma",
  "Hodgkin Lymphoma in Children": "Pediatric Hodgkin Lymphoma",
  "Liver Cancer": "Hepatocellular Carcinoma",
  "Mantle Cell Lymphoma": "B-Cell Lymphomas",
  "Marginal Zone Lymphomas": "B-Cell Lymphomas",
  Melanoma: "Melanoma: Cutaneous",
  "Mouth Cancer": "Head and Neck Cancers",
  "Nasopharyngeal Cancer": "Head and Neck Cancers",
  "Neuroendocrine Tumors": "Neuroendocrine and Adrenal Tumors",
  "Non-Small Cell Lung Cancer - Early and Locally Advanced":
    "Non-Small Cell Lung Cancer",
  "Non-Small Cell Lung Cancer - Metastatic": "Non-Small Cell Lung Cancer",
  "Ovarian Cancer":
    "Ovarian Cancer Including Fallopian Tube Cancer and Primary Peritoneal Cancer",
  "Pancreatic Cancer": "Pancreatic Adenocarcinoma",
  "Peripheral T-Cell Lymphoma": "T-Cell Lymphomas",
  "Pleural Mesothelioma": "Mesothelioma: Pleural",
  "Primary Central Nervous System Lymphoma": "Central Nervous System Cancers",
  "Prostate Cancer: Advanced Stage": "Prostate Cancer",
  "Prostate Cancer: Early Stage": "Prostate Cancer",
  "Stomach Cancer": "Gastric Cancer",
  "Systemic Mastocytosis":
    "Myeloid and Lymphoid Neoplasms with Eosinophilia and Tyrosine Kinase Gene Fusions",
  "Throat Cancer": "Head and Neck Cancers",
  "Thyroid Cancer": "Thyroid Carcinoma",
  "Uterine Cancer": "Uterine Neoplasms",
  "Waldenström Macroglobulinemia":
    "Waldenström Macroglobulinemia and Lymphoplasmacytic Lymphoma",
  ALL: "Acute Lymphoblastic Leukemia",
  AML: "Acute Myeloid Leukemia",
  CLL: "Chronic Lymphocytic Leukemia and Small Lymphocytic Lymphoma",
  CML: "Chronic Myeloid Leukemia",
  CUP: "Occult Primary (Cancer of Unknown Primary [CUP])",
  GIST: "Gastrointestinal Stromal Tumors",
  HCC: "Hepatocellular Carcinoma",
  MDS: "Myelodysplastic Syndromes",
  MPN: "Myeloproliferative Neoplasms",
  NSCLC: "Non-Small Cell Lung Cancer",
  PDAC: "Pancreatic Adenocarcinoma",
  RCC: "Kidney Cancer",
  SCLC: "Small Cell Lung Cancer",
};

export function normalizeGuidelineIdentifier(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\bnccn\b/gu, " ")
    .replace(/\bguidelines?\b/gu, " ")
    .replace(/&/gu, " and ")
    .replace(/[^a-z0-9]+/gu, " ")
    .trim()
    .replace(/\s+/gu, " ");
}

export function tokenizeGuidelineIdentifier(value: string): string[] {
  const normalized = normalizeGuidelineIdentifier(value);
  if (!normalized) return [];
  return normalized
    .split(" ")
    .filter(
      (token) => token.length >= 3 && !DEFAULT_GUIDELINE_STOP_WORDS.has(token),
    );
}

export function resolveCanonicalGuidelineId(
  rawGuidelineId: string,
  guidelineIds: readonly string[],
): string | null {
  const trimmed = rawGuidelineId.trim();
  if (!trimmed) return null;

  const exact = new Set(guidelineIds);
  if (exact.has(trimmed)) return trimmed;

  const lower = new Map(
    guidelineIds.map((guidelineId) => [guidelineId.toLowerCase(), guidelineId]),
  );
  const lowerMatch = lower.get(trimmed.toLowerCase());
  if (lowerMatch) return lowerMatch;

  const normalized = createNormalizedLookup(guidelineIds);
  const normalizedMatch = normalized.get(normalizeGuidelineIdentifier(trimmed));
  if (normalizedMatch) return normalizedMatch;

  const aliasTarget =
    (Object.hasOwn(LEGACY_NCCN_GUIDELINE_ALIASES, trimmed)
      ? LEGACY_NCCN_GUIDELINE_ALIASES[trimmed]
      : null) ?? findAliasTargetByNormalizedIdentifier(trimmed);
  if (!aliasTarget) return null;

  if (exact.has(aliasTarget)) return aliasTarget;
  return resolveCanonicalGuidelineId(aliasTarget, guidelineIds);
}

export function getGuidelineAliasSearchPhrases(guidelineId: string): string[] {
  const phrases = new Set<string>();
  for (const [alias, target] of Object.entries(LEGACY_NCCN_GUIDELINE_ALIASES)) {
    if (target === guidelineId) {
      phrases.add(alias);
    }
  }
  return [...phrases].sort((a, b) => a.localeCompare(b));
}

function createNormalizedLookup(
  guidelineIds: readonly string[],
): Map<string, string | null> {
  const normalized = new Map<string, string | null>();
  for (const guidelineId of guidelineIds) {
    const key = normalizeGuidelineIdentifier(guidelineId);
    const existing = normalized.get(key);
    if (existing === undefined) {
      normalized.set(key, guidelineId);
      continue;
    }
    if (existing !== guidelineId) {
      normalized.set(key, null);
    }
  }
  return normalized;
}

function findAliasTargetByNormalizedIdentifier(value: string): string | null {
  const normalized = normalizeGuidelineIdentifier(value);
  for (const [alias, target] of Object.entries(LEGACY_NCCN_GUIDELINE_ALIASES)) {
    if (normalizeGuidelineIdentifier(alias) === normalized) {
      return target;
    }
  }
  return null;
}
