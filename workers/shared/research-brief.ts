import { GroundedEvidenceError } from "./grounded-evidence-error";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const RESEARCH_BRIEF_CLINICAL_FIELDS = new Set([
  "ageRange",
  "alteration",
  "assayType",
  "biomarker",
  "biomarkers",
  "cancerType",
  "classification",
  "clinicalStage",
  "diagnosis",
  "disease",
  "expression",
  "fusion",
  "gene",
  "histology",
  "hormoneReceptorStatus",
  "lineOfTherapy",
  "mechanism",
  "microsatelliteStatus",
  "msi",
  "mutation",
  "oneLineSummary",
  "pathogenicity",
  "pathName",
  "pdl1",
  "platform",
  "primarySite",
  "priorTherapy",
  "proteinChange",
  "protocol",
  "result",
  "stage",
  "stageOrGrade",
  "tmb",
  "tumorMutationalBurden",
  "tumorType",
  "variant",
]);

export type DeidentifiedResearchFact = {
  path: string;
  field: string;
  value: string | number;
};
export type DeidentifiedResearchBrief = {
  version: 2;
  facts: DeidentifiedResearchFact[];
};

function containsDirectIdentifier(value: string): boolean {
  return /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|https?:\/\/|\b[0-9a-f]{8}-[0-9a-f-]{27,}\b|\b(?:MRN|DOB|date of birth|patient name|address|email|phone)\b|\b\d{4}-\d{2}-\d{2}\b|(?:\+?\d[\d ().-]{7,}\d)|\b\d{1,5}\s+[A-Za-z][A-Za-z .'-]{1,40}\s+(?:street|st|road|rd|avenue|ave|lane|ln|drive|dr)\b/iu.test(
    value,
  );
}

export function buildDeidentifiedResearchBrief(value: unknown): string {
  const facts: DeidentifiedResearchFact[] = [];
  const fields = new Set([
    ...RESEARCH_BRIEF_CLINICAL_FIELDS,
    "clinicalText",
    "researchQuestion",
    "polarity",
    "status",
    "timing",
    "unit",
    "value",
    "er",
    "pr",
    "her2",
    "notReportedOrNotFound",
    "sourceGaps",
  ]);
  const visit = (
    input: unknown,
    path: string,
    key?: string,
    depth = 0,
  ): void => {
    if (depth > 12 || facts.length > 200)
      throw new GroundedEvidenceError("grounded_output_invalid");
    if (typeof input === "string") {
      try {
        const parsed: unknown = JSON.parse(input);
        if (typeof parsed === "object" && parsed !== null) {
          visit(parsed, path, key, depth + 1);
          return;
        }
      } catch {
        /* A clinical string is not necessarily JSON. */
      }
    }
    if (
      key &&
      fields.has(key) &&
      (typeof input === "string" || typeof input === "number")
    ) {
      const text = String(input).trim();
      // Never reconstruct clinical meaning from tokens. Unsafe or oversized
      // free text fails closed so it cannot silently change the research case.
      if (containsDirectIdentifier(text) || text.length > 24000)
        throw new GroundedEvidenceError("grounded_output_invalid");
      if (text) facts.push({ path, field: key, value: input });
      return;
    }
    if (Array.isArray(input)) {
      input.forEach((item, index) => {
        visit(item, `${path}[${index}]`, key, depth + 1);
      });
      return;
    }
    if (isRecord(input)) {
      for (const [index, [childKey, child]] of Object.entries(
        input,
      ).entries()) {
        if (
          /^(?:name|patientName|fullName|patientId|documentId|sourceJobId|address|email|phone|dateOfBirth|collectionDate|locator|sourceRef)$/i.test(
            childKey,
          )
        )
          continue;
        const safeKey =
          fields.has(childKey) ||
          [
            "tumorContext",
            "specimen",
            "assay",
            "alterations",
            "snvIndel",
            "cnv",
            "fusionRearrangement",
            "signatures",
            "comprehensiveDiagnosis",
            "molecularProfile",
            "guideline",
          ].includes(childKey)
            ? childKey
            : `group${index}`;
        visit(child, `${path}.${safeKey}`, childKey, depth + 1);
      }
    }
  };
  visit(value, "$");
  if (!facts.length) throw new GroundedEvidenceError("grounded_output_invalid");
  const brief: DeidentifiedResearchBrief = { version: 2, facts };
  const result = JSON.stringify(brief);
  if (result.length > 48000)
    throw new GroundedEvidenceError("grounded_output_invalid");
  return result;
}
