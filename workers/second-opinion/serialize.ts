import { normalizeQueueLanguage } from "@workers/shared/queues";
import { resolveAnalysisReportCompatibility } from "~/lib/analysis-report/versioning";
import type { secondOpinionReports } from "~/lib/database/schema";
import type { LanguageCode } from "~/lib/i18n/types";
import { safeParseJson } from "~/lib/json";
import { createLogger } from "~/lib/observability/logger";
import { normalizeSecondOpinionPayload } from "~/lib/second-opinion/contract";

const diagnostics = createLogger("second-opinion-worker");

type SecondOpinionRow = typeof secondOpinionReports.$inferSelect;
export function serializeSecondOpinion(row: SecondOpinionRow) {
  const parsedReport = safeParseJson<unknown>(row.report);
  const report = normalizeSecondOpinionPayload(
    parsedReport,
    normalizeQueueLanguage(row.language),
  );
  const invalidCompletedReport = row.status === "completed" && !report;
  return {
    id: row.id,
    analysisRunId: row.analysisRunId,
    patientId: row.patientId,
    guidelineId: row.guidelineId,
    contextHash: row.contextHash,
    questionHash: row.questionHash,
    language: normalizeQueueLanguage(row.language),
    questions: safeParseJson<string[]>(row.questions) ?? [],
    report,
    status: invalidCompletedReport ? "failed" : row.status,
    latencyMs: row.latencyMs,
    metadata: safeParseJson<Record<string, unknown>>(row.metadata),
    generatedAt: toIsoString(row.generatedAt),
    updatedAt: toIsoString(row.updatedAt),
    ...resolveAnalysisReportCompatibility("second_opinion", row),
    reportManifest: safeParseJson<Record<string, unknown>>(row.reportManifest),
  };
}

export function normaliseSecondOpinionLanguage(
  language?: string | null,
): LanguageCode {
  const resolved = normalizeQueueLanguage(language);

  if (typeof language === "string") {
    const trimmed = language.trim();
    if (trimmed) {
      const normalizedInput = trimmed.replace(/_/g, "-").toLowerCase();
      const englishish =
        normalizedInput === "en" || normalizedInput.startsWith("en-");

      if (resolved === "en" && !englishish) {
        diagnostics.warn(
          "[second-opinion] Unsupported language, defaulting to en",
        );
      }
    }
  }

  return resolved;
}

export function buildSecondOpinionLanguageCandidates(
  language: LanguageCode,
): string[] {
  const candidates = new Set<string>();
  candidates.add(language);
  candidates.add(language.toLowerCase());
  return [...candidates];
}

function toIsoString(value: Date | null): string | null {
  if (!value) return null;
  return value.toISOString();
}
