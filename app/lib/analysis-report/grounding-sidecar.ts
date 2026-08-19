import {
  GROUNDED_EVIDENCE_FAILURE_CODES,
  type GroundedEvidenceFailureCode,
  normalizeGroundedSourceUrl,
} from "@workers/shared/grounded-evidence";

export type AnalysisReportGroundingSidecar = {
  groundingStatus: "collecting" | "verified" | "partial" | "failed" | null;
  failureCode: GroundedEvidenceFailureCode | null;
  sourceDirectory: Array<{ id: string; title: string; url: string }>;
  claimReferences: Array<{ claimId: string; sourceRefs: string[] }>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseAnalysisReportGroundingSidecar(
  metadata: unknown,
): AnalysisReportGroundingSidecar {
  const record = isRecord(metadata) ? metadata : {};
  const groundingStatus = [
    "collecting",
    "verified",
    "partial",
    "failed",
  ].includes(String(record.groundingStatus))
    ? (record.groundingStatus as AnalysisReportGroundingSidecar["groundingStatus"])
    : null;
  const failureCode = GROUNDED_EVIDENCE_FAILURE_CODES.includes(
    record.failureCode as GroundedEvidenceFailureCode,
  )
    ? (record.failureCode as GroundedEvidenceFailureCode)
    : null;
  const sourceDirectory = Array.isArray(record.sourceDirectory)
    ? record.sourceDirectory.flatMap((entry) => {
        if (!isRecord(entry)) return [];
        if (
          typeof entry.id !== "string" ||
          !entry.id.startsWith("external:") ||
          typeof entry.title !== "string" ||
          typeof entry.url !== "string"
        ) {
          return [];
        }
        try {
          if (normalizeGroundedSourceUrl(entry.url) !== entry.url) return [];
        } catch {
          return [];
        }
        return [{ id: entry.id, title: entry.title, url: entry.url }];
      })
    : [];
  const sourceIds = new Set(sourceDirectory.map((source) => source.id));
  const claimReferences = Array.isArray(record.claimReferences)
    ? record.claimReferences.flatMap((entry) => {
        if (
          !isRecord(entry) ||
          typeof entry.claimId !== "string" ||
          !Array.isArray(entry.sourceRefs)
        ) {
          return [];
        }
        const sourceRefs = entry.sourceRefs.filter(
          (reference): reference is string =>
            typeof reference === "string" && sourceIds.has(reference),
        );
        return sourceRefs.length > 0
          ? [{ claimId: entry.claimId, sourceRefs }]
          : [];
      })
    : [];
  return { groundingStatus, failureCode, sourceDirectory, claimReferences };
}
