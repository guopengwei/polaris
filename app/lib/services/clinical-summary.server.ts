import { normalizeQueueLanguage } from "@workers/shared/queues";
import {
  parsePatientSnapshotMetadata,
  serializePatientSnapshotMetadata,
} from "~/lib/documents/metadata-contracts";
import { hasExpectedSummaryLanguage } from "~/lib/i18n/summary-language";

export const CLINICAL_SUMMARY_TASK_TYPE = "admin_clinical_summary" as const;
export const CLINICAL_SUMMARY_PROMPT_VERSION = 3;

export type ClinicalSummaryMetadata = {
  text: string;
  contextHash: string;
  promptVersion: number;
  generatedAt: string;
  model?: string;
  generationKey?: string;
  language: string;
};

export function extractClinicalSummaryFromSnapshotMetadata(input: {
  snapshotMetadata: string | null;
  snapshotHash: string;
  promptVersion: number;
  generationKey?: string;
  language?: string;
}): ClinicalSummaryMetadata | null {
  const metadata = parsePatientSnapshotMetadata(input.snapshotMetadata);
  const language = normalizeQueueLanguage(input.language);
  const variants = metadata?.clinicalSummaries as
    | Record<string, unknown>
    | undefined;
  const summary = parseClinicalSummaryMetadata(
    variants?.[language] ?? metadata?.clinicalSummary,
  );
  if (summary?.language !== language) return null;
  if (!summary) return null;
  if (summary.contextHash !== input.snapshotHash) return null;
  if (summary.promptVersion !== input.promptVersion) return null;
  if (
    input.generationKey !== undefined &&
    (summary.generationKey !== input.generationKey ||
      !hasExpectedSummaryLanguage(summary.text, language))
  )
    return null;
  return summary;
}

export function removeClinicalSummaryFromMetadata(
  snapshotMetadata: string | null,
): string | null {
  if (!snapshotMetadata) return null;
  const metadata = parsePatientSnapshotMetadata(snapshotMetadata);
  if (!metadata) return null;
  if (!("clinicalSummary" in metadata)) return snapshotMetadata;
  const nextMetadata = { ...metadata };
  delete nextMetadata.clinicalSummary;
  return Object.keys(nextMetadata).length > 0
    ? serializePatientSnapshotMetadata(nextMetadata)
    : null;
}

export function buildClinicalSummaryIdempotencyKey(input: {
  patientId: string;
  snapshotHash: string;
  promptVersion: number;
  generationKey?: string;
  language?: string;
}): string {
  return [
    CLINICAL_SUMMARY_TASK_TYPE,
    input.patientId,
    input.snapshotHash,
    `v${input.promptVersion}`,
    normalizeQueueLanguage(input.language),
    ...(input.generationKey === undefined ? [] : [input.generationKey]),
  ].join(":");
}

function parseClinicalSummaryMetadata(
  value: unknown,
): ClinicalSummaryMetadata | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const text = typeof record.text === "string" ? record.text : null;
  const contextHash =
    typeof record.contextHash === "string" ? record.contextHash : null;
  const promptVersion =
    typeof record.promptVersion === "number" ? record.promptVersion : null;
  const generatedAt =
    typeof record.generatedAt === "string" ? record.generatedAt : null;
  const model = typeof record.model === "string" ? record.model : null;

  if (!text || !contextHash || !promptVersion || !generatedAt) {
    return null;
  }

  return {
    text,
    language: typeof record.language === "string" ? record.language : "unknown",
    contextHash,
    promptVersion,
    generatedAt,
    ...(model ? { model } : {}),
    ...(typeof record.generationKey === "string"
      ? { generationKey: record.generationKey }
      : {}),
  };
}
