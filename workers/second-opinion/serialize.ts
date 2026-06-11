import {
  type NormaliseEnumRule,
  normaliseEnum,
  normaliseEnumInput,
} from "@workers/shared/normalise";
import { normalizeQueueLanguage } from "@workers/shared/queues";
import type { secondOpinionReports } from "~/lib/database/schema";
import type { LanguageCode } from "~/lib/i18n/types";
import { safeParseJson } from "~/lib/json";
import type {
  Confidence,
  NCCNCategory,
  Priority,
  RedFlag,
  SecondOpinionPayload,
  Urgency,
} from "./types";

type SecondOpinionRow = typeof secondOpinionReports.$inferSelect;
type DiagnosticCertaintyAssessment =
  SecondOpinionPayload["diagnosticCertainty"]["assessment"];
type RedFlagSeverity = RedFlag["severity"];

export function serializeSecondOpinion(row: SecondOpinionRow) {
  return {
    id: row.id,
    analysisRunId: row.analysisRunId,
    patientId: row.patientId,
    guidelineId: row.guidelineId,
    contextHash: row.contextHash,
    questionHash: row.questionHash,
    language: normalizeQueueLanguage(row.language),
    questions: safeParseJson<string[]>(row.questions) ?? [],
    report: safeParseJson<SecondOpinionPayload>(row.report),
    status: row.status,
    model: row.model,
    latencyMs: row.latencyMs,
    metadata: safeParseJson<Record<string, unknown>>(row.metadata),
    generatedAt: toIsoString(row.generatedAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

const CONFIDENCE_RULES = [
  { value: "high", includes: ["high"] },
  {
    value: "moderate",
    aliases: ["medium", "mid"],
    includes: ["moderate", "medium"],
  },
  { value: "low", includes: ["low"] },
] as const satisfies readonly NormaliseEnumRule<Confidence>[];

export function normaliseConfidence(
  value: unknown,
  fallback: Confidence = "moderate",
): Confidence {
  return normaliseEnum(value, CONFIDENCE_RULES, fallback);
}

export function normaliseDiagnosticCertaintyAssessment(
  value: unknown,
  fallback: DiagnosticCertaintyAssessment = "needs_verification",
): DiagnosticCertaintyAssessment {
  const normalized = normaliseEnumInput(value);
  if (normalized === "high") return "high";
  if (normalized === "moderate" || normalized === "medium") return "moderate";
  if (
    normalized === "needs_verification" ||
    normalized === "needsverify" ||
    normalized.includes("verify") ||
    normalized.includes("uncertain")
  ) {
    return "needs_verification";
  }
  return fallback;
}

const URGENCY_RULES = [
  { value: "immediate", aliases: ["urgent", "asap"], includes: ["immed"] },
  { value: "high", includes: ["high"] },
  { value: "moderate", aliases: ["medium"], includes: ["moderate", "medium"] },
  { value: "routine", aliases: ["low"], includes: ["routine", "low"] },
] as const satisfies readonly NormaliseEnumRule<Urgency>[];

export function normaliseUrgency(
  value: unknown,
  fallback: Urgency = "routine",
): Urgency {
  return normaliseEnum(value, URGENCY_RULES, fallback);
}

const PRIORITY_RULES = [
  { value: "critical", aliases: ["urgent", "asap"], includes: ["crit"] },
  {
    value: "important",
    aliases: ["high", "medium"],
    includes: ["import"],
  },
  { value: "helpful", aliases: ["low"], includes: ["help"] },
] as const satisfies readonly NormaliseEnumRule<Priority>[];

export function normalisePriority(
  value: unknown,
  fallback: Priority = "helpful",
): Priority {
  return normaliseEnum(value, PRIORITY_RULES, fallback);
}

const RED_FLAG_SEVERITY_RULES = [
  { value: "critical", includes: ["crit"] },
  { value: "high", includes: ["high", "severe"] },
  { value: "moderate", aliases: ["medium"] },
] as const satisfies readonly NormaliseEnumRule<RedFlagSeverity>[];

export function normaliseRedFlagSeverity(
  value: unknown,
  fallback: RedFlagSeverity = "moderate",
): RedFlagSeverity {
  return normaliseEnum(value, RED_FLAG_SEVERITY_RULES, fallback);
}

export function normaliseNccnCategory(
  value: unknown,
): NCCNCategory | undefined {
  if (value == null) return undefined;
  if (typeof value !== "string") return undefined;
  const normalized = value.trim().toUpperCase().replace(/\s+/g, "");
  if (
    !normalized ||
    normalized === "N/A" ||
    normalized === "NA" ||
    normalized === "NONE"
  ) {
    return undefined;
  }
  if (normalized === "1") return "1";
  if (normalized === "2A") return "2A";
  if (normalized === "2B") return "2B";
  if (normalized === "3") return "3";
  return undefined;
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
        console.warn(
          "[second-opinion] Unsupported language, defaulting to en",
          {
            language: trimmed,
          },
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
